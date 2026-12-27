param([Parameter(Mandatory)][string]$Sdk)
$ErrorActionPreference = 'Stop'
$game = Join-Path $PSScriptRoot 'vendor/gui-test/game'
New-Item -ItemType Directory -Force -Path $game | Out-Null
foreach ($part in 'gui','images','audio','*.rpy','*.ttf','*.otf') {
    Copy-Item -Path "$PSScriptRoot/vendor/renpy/game/$part" -Destination $game -Recurse -Force
}
$python = Join-Path $Sdk 'lib/py3-windows-x86_64/python.exe'
& $python "$Sdk/renpy.py" (Split-Path $game) lint
if ($LASTEXITCODE) { throw "RenPy lint failed" }
Copy-Item "$PSScriptRoot/branches.rpy" -Destination $game -Force
& $python "$Sdk/renpy.py" (Split-Path $game) test gamebox
if ($LASTEXITCODE) { throw "RenPy GUI test failed" }
