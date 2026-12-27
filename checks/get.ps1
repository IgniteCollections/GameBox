$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot 'local'
New-Item -ItemType Directory -Force -Path $project | Out-Null
Push-Location $project
try {
    $files = @{
        'settings.svg' = 'https://raw.githubusercontent.com/tabler/tabler-icons/main/icons/outline/settings.svg'
        'heart.svg' = 'https://game-icons.net/icons/ffffff/transparent/1x1/lorc/heart-bottle.svg'
        'pixel-license.txt' = 'https://pixelfx.io/LICENSE.txt'
    }
    foreach ($effect in 'impacts/hit-spark','melee/sword-slash','fire/fireball','explosions/small-explosion') {
        $name = $effect.Split('/')[-1]
        foreach ($ext in 'png','json') {
            $files["$name.$ext"] = "https://pixelfx.io/assets/effects/$effect/sheet.$ext"
        }
    }
    $source = 'https://raw.githubusercontent.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/505d947928f051c420a5e7edd495e7649c21855c'
    $files['body.png'] = "$source/spritesheets/body/bodies/male/walk.png"
    $files['armor.png'] = "$source/spritesheets/arms/armour/plate/male/walk.png"
    $files['head.png'] = "$source/spritesheets/head/heads/human/male/walk.png"
    $files['helmet.png'] = "$source/spritesheets/hat/helmet/greathelm/male/walk.png"
    foreach ($item in 'legs','feet','torso') {
        $files["$item.png"] = "$source/spritesheets/$item/armour/plate/male/walk.png"
    }
    $files['CREDITS.csv'] = "$source/CREDITS.csv"
    New-Item -ItemType Directory -Force -Path player | Out-Null
    $base = 'https://raw.githubusercontent.com/godotengine/godot-demo-projects/4.2-31d1c0c/2d/skeleton/player'
    foreach ($item in 'player.tscn','gBot.png','player.gd') { $files["player/$item"] = "$base/$item" }
    $files['theme.zip'] = 'https://github.com/wadlo/Themey/archive/678c5574b3a9274437c0c1e0ac15395056b5fc5f.zip'
    foreach ($entry in $files.GetEnumerator()) {
        if (!(Test-Path -LiteralPath $entry.Key)) {
            Write-Host $entry.Key
            Invoke-WebRequest -Uri $entry.Value -OutFile ($entry.Key + '.part') -TimeoutSec 45 -MaximumRetryCount 2
            Rename-Item -LiteralPath ($entry.Key + '.part') -NewName (Split-Path $entry.Key -Leaf)
        }
    }
    # Keep the original import UID when running outside the demo repository.
    Invoke-WebRequest "$base/gBot.png.import" -OutFile player/gBot.png.import
    Expand-Archive -LiteralPath theme.zip -DestinationPath ../vendor -Force
    Copy-Item -LiteralPath '../vendor/Themey-678c5574b3a9274437c0c1e0ac15395056b5fc5f/src/addons' -Destination . -Recurse -Force
} finally { Pop-Location }
