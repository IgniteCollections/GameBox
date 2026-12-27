param([string]$Packages = "$HOME/Downloads")
$ErrorActionPreference = 'Stop'
$packs = @{
    'kenney' = 'kenney_ui-pack-pixel-adventure.zip'
    'lite' = 'UI_Lite_Free_Pixel_UI.zip'
    'fantasy' = 'Classic Dark Fantasy RPG UI Kit.zip'
    'exe' = 'EXE - Mini Scifi UI Pack.zip'
    'knight' = 'pixel knight.zip'
    'renpy' = 'simple gui kit.7z'
}
foreach ($name in $packs.Keys) {
    $file = Join-Path $Packages $packs[$name]
    if (!(Test-Path -LiteralPath $file)) { throw "Missing $file" }
    $folder = Join-Path $PSScriptRoot "vendor/$name"
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    tar -xf $file -C $folder
    if ($LASTEXITCODE) { throw "Cannot extract $file" }
}
