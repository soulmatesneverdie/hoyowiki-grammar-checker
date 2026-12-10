$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

$version = (Get-Content extension/manifest.json -Raw -Encoding UTF8 | ConvertFrom-Json).version
$dist = Join-Path (Get-Location) "dist"
$stageRoot = Join-Path $dist "_source"
$name = "hoyowiki-grammar-checker-$version-source"
$stage = Join-Path $stageRoot $name
if (Test-Path $stageRoot) { Remove-Item $stageRoot -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

Copy-Item extension, tools, docs $stage -Recurse
Copy-Item README.md, LICENSE, package.json, package-lock.json, _build_store.ps1, _build_variants.ps1, _build_source.ps1 $stage
New-Item -ItemType Directory -Path (Join-Path $stage "variants") | Out-Null
Copy-Item variants/firefox-shim.js (Join-Path $stage "variants")

foreach ($junk in "extension/node_modules", "tools/__pycache__", "tools/.pytest_cache") {
  $path = Join-Path $stage $junk
  if (Test-Path $path) { Remove-Item $path -Recurse -Force }
}

$vendorWork = Join-Path $env:TEMP "hwgc-source-$version"
if (Test-Path $vendorWork) { Remove-Item $vendorWork -Recurse -Force }
New-Item -ItemType Directory -Path $vendorWork | Out-Null
npm pack nspell@2.1.5 is-buffer@2.0.5 xlsx@0.18.5 --pack-destination $vendorWork --loglevel=error | Out-Null

$vendorSrc = Join-Path $stage "vendor-src"
New-Item -ItemType Directory -Path $vendorSrc | Out-Null
foreach ($package in "nspell", "is-buffer") {
  $target = Join-Path $vendorWork $package
  New-Item -ItemType Directory -Path $target | Out-Null
  $archive = (Get-ChildItem -LiteralPath $vendorWork -Filter "$package-*.tgz").FullName
  tar -xzf $archive -C $target --strip-components=1
  if ($LASTEXITCODE -ne 0) { throw "cannot unpack $package" }
  Copy-Item $target (Join-Path $vendorSrc $package) -Recurse
}

$sheet = Join-Path $vendorSrc "sheetjs"
$unpacked = Join-Path $vendorWork "xlsx-unpacked"
New-Item -ItemType Directory -Path $sheet, $unpacked | Out-Null
$archive = (Get-ChildItem -LiteralPath $vendorWork -Filter "xlsx-*.tgz").FullName
tar -xzf $archive -C $unpacked --strip-components=1
if ($LASTEXITCODE -ne 0) { throw "cannot unpack xlsx" }
Copy-Item (Join-Path $unpacked "LICENSE"), (Join-Path $unpacked "package.json"), (Join-Path $unpacked "xlsx.js"), (Join-Path $unpacked "xlsx.mjs") $sheet

$sourceReadme = @"
# Source code - HoYoWiki Reward Check $version

This archive contains the human-readable source code for the Firefox package
``hoyowiki-grammar-checker-$version-firefox.zip``.

## What is in the package

- ``extension/`` - the complete extension source: manifest, background service
  worker, content scripts, HTML/CSS, options, side panel and data files. All of
  the extension's own JavaScript, HTML and CSS is written by hand and is not
  minified, obfuscated or transpiled.
- ``tools/`` - offline Python scripts that build the glossary and normalise the
  public Rewards 2.2 spreadsheet into JSON data. They do not generate
  executable code.
- ``_build_store.ps1``, ``_build_variants.ps1``, ``_build_source.ps1`` -
  packaging scripts. They only copy files into a ZIP, rewrite browser-specific
  manifests and rename Hunspell dictionaries for Opera/Yandex; they do not
  minify or combine code.
- ``variants/firefox-shim.js`` - the small compatibility shim that is prepended
  to the Firefox background scripts.
- ``vendor-src/`` - readable upstream sources for the two third-party libraries
  that are shipped as prebuilt files.

## Third-party vendor files

1. ``extension/vendor/xlsx.full.min.js``
   SheetJS Community Edition 0.18.5, used to read the public Rewards
   spreadsheet. The minified file is the unmodified upstream distribution.
   The readable source is ``vendor-src/sheetjs/xlsx.js``.

2. ``extension/vendor/nspell.bundle.js``
   nspell 2.1.5 with its dependency is-buffer 2.0.5, bundled with esbuild for
   use in the extension. The entry point is
   ``extension/src/vendor/nspell-entry.js``; the original packages are in
   ``vendor-src/nspell/`` and ``vendor-src/is-buffer/``.

To rebuild the nspell bundle:

``````text
cd extension
npm install
npm run build:vendor
``````

To rebuild the Firefox package:

``````powershell
.\_build_variants.ps1
``````

The package is written to
``dist/hoyowiki-grammar-checker-$version-firefox.zip``.

## Links

- Repository: https://github.com/soulmatesneverdie/hoyowiki-grammar-checker
- SheetJS: https://github.com/SheetJS/sheetjs
- nspell: https://github.com/wooorm/nspell
- is-buffer: https://github.com/feross/is-buffer

No remote code is loaded at runtime. Every script is bundled in the package.
"@
[System.IO.File]::WriteAllText((Join-Path $stage "SOURCE-README.md"), $sourceReadme, (New-Object System.Text.UTF8Encoding($false)))

Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

function New-ZipFromDirectory {
  param([string]$Source, [string]$Destination)
  if (Test-Path $Destination) { Remove-Item $Destination -Force }
  $root = (Resolve-Path -LiteralPath $Source).Path
  $archive = [System.IO.Compression.ZipFile]::Open(
    $Destination,
    [System.IO.Compression.ZipArchiveMode]::Create
  )
  try {
    Get-ChildItem -LiteralPath $Source -Recurse -File | ForEach-Object {
      $relative = $_.FullName.Substring($root.Length + 1).Replace("\", "/")
      $entry = $archive.CreateEntry(
        $relative,
        [System.IO.Compression.CompressionLevel]::Optimal
      )
      $entryStream = $entry.Open()
      try {
        $fileStream = [System.IO.File]::OpenRead($_.FullName)
        try { $fileStream.CopyTo($entryStream) } finally { $fileStream.Dispose() }
      } finally {
        $entryStream.Dispose()
      }
    }
  } finally {
    $archive.Dispose()
  }
}

$zip = Join-Path $dist "$name.zip"
New-ZipFromDirectory $stageRoot $zip
Get-Item $zip | ForEach-Object { "{0} {1:N2} MB" -f $_.FullName, ($_.Length / 1MB) }
