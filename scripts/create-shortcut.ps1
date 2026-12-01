# Creates a "StickerPrint" shortcut on the current user's Desktop.
#
# Usage (from the project folder):
#   powershell -ExecutionPolicy Bypass -File scripts\create-shortcut.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\create-shortcut.ps1 -Target "C:\Path\StickerPrint.exe"
#
# Without -Target the script looks for, in order:
#   1. dist\win-unpacked\StickerPrint.exe   (npm run dist output)
#   2. the installed copy in %LOCALAPPDATA%\Programs\StickerPrint
#   3. the portable exe in dist\
# It falls back to `npm start` (electron .) when nothing is built.

param(
  [string]$Target,
  [string]$Name = "StickerPrint"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath("Desktop")
$linkPath = Join-Path $desktop "$Name.lnk"

function Resolve-Target {
  param([string]$Explicit)
  if ($Explicit) {
    if (Test-Path $Explicit) { return (Resolve-Path $Explicit).Path }
    throw "Target not found: $Explicit"
  }

  $candidates = @(
    (Join-Path $root "dist\win-unpacked\StickerPrint.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\StickerPrint\StickerPrint.exe"),
    (Join-Path $root "dist\StickerPrint-Portable-0.2.5.exe")
  )
  foreach ($candidate in $candidates) {
    if (Test-Path $candidate) { return (Resolve-Path $candidate).Path }
  }

  $portable = Get-ChildItem (Join-Path $root "dist") -Filter "StickerPrint-Portable-*.exe" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($portable) { return $portable.FullName }

  return $null
}

$iconCandidates = @(
  (Join-Path $root "build\icon.ico"),
  (Join-Path $root "dist\win-unpacked\resources\icon.ico")
)
$icon = $iconCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

$exe = Resolve-Target -Explicit $Target
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($linkPath)

if ($exe) {
  $shortcut.TargetPath = $exe
  $shortcut.WorkingDirectory = Split-Path -Parent $exe
  $shortcut.Arguments = ""
  $shortcut.IconLocation = if ($icon) { "$icon,0" } else { "$exe,0" }
  Write-Host "Shortcut created: $linkPath"
  Write-Host "  -> $exe"
} else {
  # Nothing built yet: point the shortcut at `npm start`.
  $shortcut.TargetPath = "cmd.exe"
  $shortcut.Arguments = '/c cd /d "' + $root + '" && npm start'
  $shortcut.WorkingDirectory = $root
  $shortcut.IconLocation = if ($icon) { "$icon,0" } else { "%SystemRoot%\System32\shell32.dll,3" }
  Write-Host "Shortcut created (dev mode, runs npm start): $linkPath"
  Write-Host "  Build installers first with: npm run dist"
}

$shortcut.Description = "StickerPrint - label and sticker designer"
$shortcut.Save()
