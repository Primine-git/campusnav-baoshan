$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $root 'dist'
$assets = Join-Path $dist 'assets'
$distData = Join-Path $dist 'data'
New-Item -ItemType Directory -Force -Path $assets,$distData | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'data/places.csv') -Destination $distData
Copy-Item -LiteralPath (Join-Path $root 'data/roads.csv') -Destination $distData
$reference = 'C:\Users\wen\Desktop\b2f2480dbfa65a42d5146ee00ebf05e8.jpg'
if (Test-Path -LiteralPath $reference) {
    Copy-Item -LiteralPath $reference -Destination (Join-Path $assets 'campus-map.jpg')
}
gcc -std=c99 -Wall -Wextra -pedantic (Join-Path $root 'src/campusnav.c') -o (Join-Path $root 'campusnav.exe')
if ($LASTEXITCODE -ne 0) { throw 'C compilation failed' }
$docs = Join-Path $root 'docs'
New-Item -ItemType Directory -Force -Path $docs | Out-Null
Copy-Item -Path (Join-Path $dist '*') -Destination $docs -Recurse -Force
Write-Host 'Built C program and prepared static site plus GitHub Pages files.'
