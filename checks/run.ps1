param([switch]$Show)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $project = 'local'
    $assets = @{
        'vendor/kenney/Tiles/Large tiles/Thick outline/tile_0000.png' = 'pixel.png'
        'vendor/lite/UI_Lite_Free_Pixel_UI/dialogue-parchment/textbox_parchment_9slice.png' = 'dialogue.png'
        'vendor/exe/EXE - Mini Scifi UI Pack/Normal Assets/buttons/Color=Blue.png' = 'blue.png'
    }
    foreach ($entry in $assets.GetEnumerator()) {
        Copy-Item -LiteralPath $entry.Key -Destination "local/$($entry.Value)" -Force
    }
    Copy-Item -LiteralPath 'vendor/fantasy/Classic Dark Fantasy RPG UI Kit' -Destination local -Recurse -Force
    Copy-Item -LiteralPath vendor/knight -Destination local -Recurse -Force
    Copy-Item -LiteralPath check.gd,project.godot -Destination local -Force
    godot --headless --path $project --import *> vendor/import.log
    if ($LASTEXITCODE -or (Select-String -Path vendor/import.log -Pattern 'ERROR:' -Quiet)) { throw 'Godot import failed, see vendor/import.log' }
    $options = @('--path', $project, '--fixed-fps', '60', '--script', 'res://check.gd', '--quit-after', '600')
    if ($Show) { $options += @('--', '--show') } else { $options += '--headless' }
    godot @options 2>&1 | Tee-Object -FilePath vendor/check.log
    if ($LASTEXITCODE -or (Select-String -Path vendor/check.log -Pattern 'ERROR:' -Quiet) -or
        !(Select-String -Path vendor/check.log -SimpleMatch 'GameBox failures: 0' -Quiet)) {
        throw 'Godot verification failed, see vendor/check.log'
    }
} finally { Pop-Location }
