$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $root
try {
    & (Join-Path $root 'build.ps1')
    $list = & .\campusnav.exe --list
    if ($LASTEXITCODE -ne 0 -or $list.Count -ne 20) { throw 'Place list test failed' }
    $same = & .\campusnav.exe 2 2
    if ($LASTEXITCODE -ne 0 -or $same[0] -ne 'Estimated distance: 0 m') { throw 'Same-place test failed' }
    $route = & .\campusnav.exe 0 2
    if ($LASTEXITCODE -ne 0 -or $route[0] -ne 'Estimated distance: 930 m' -or $route[1] -notmatch '正大门.*厚生楼.*明诚楼东.*清风广场.*树慧楼.*图书馆') { throw "Shortest route test failed: $route" }
    & .\campusnav.exe 0 99 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { throw 'Invalid ID test failed' }
    Write-Host 'All CampusNav C tests passed.'
} finally { Pop-Location }
