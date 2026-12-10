# Takes the hero screenshot of the real PocketGuard app, using the sample data in screenshot-data.
# The app runs with APPDATA (and the home folder) pointed at a throwaway folder, so the real
# %APPDATA%\PocketGuard is never touched. Shot.java draws the app window itself into the image,
# so nothing else on the screen can end up in it.
# Usage: powershell -File tools\take-screenshot.ps1 -Source <PocketGuard.java> -Jdk <JDK 17+ folder> [-Scale 1.5]
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [Parameter(Mandatory = $true)][string]$Jdk,
  [double]$Scale = 1.5
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$outPng = Join-Path $root "assets\app-screenshot.png"
$outWebp = Join-Path $root "assets\app-screenshot.webp"

$tmp = Join-Path $env:TEMP ("pg-shot-" + [guid]::NewGuid())
$data = Join-Path $tmp "PocketGuard"
$classes = Join-Path $tmp "classes"
New-Item -ItemType Directory $data, $classes -Force | Out-Null
Copy-Item (Join-Path $PSScriptRoot "screenshot-data\*") $data
try {
  & (Join-Path $Jdk "bin\javac.exe") -nowarn -d $classes $Source (Join-Path $PSScriptRoot "Shot.java")
  if ($LASTEXITCODE -ne 0) { throw "javac failed" }
  $oldAppData = $env:APPDATA; $oldProfile = $env:USERPROFILE
  $env:APPDATA = $tmp; $env:USERPROFILE = $tmp
  try {
    & (Join-Path $Jdk "bin\java.exe") "-Duser.home=$tmp" "-Dsun.java2d.uiScale=1" "-Dawt.useSystemAAFontSettings=on" -cp $classes Shot $outPng $Scale "Budgets=$(Join-Path $root "assets/app-budgets.png")" "Summary=$(Join-Path $root "assets/app-summary.png")"
    if ($LASTEXITCODE -ne 0) { throw "Shot failed with exit code $LASTEXITCODE" }
  } finally { $env:APPDATA = $oldAppData; $env:USERPROFILE = $oldProfile }
  foreach ($name in "app-screenshot", "app-budgets", "app-summary") {
    ffmpeg -v error -y -i (Join-Path $root "assets/$name.png") -quality 90 (Join-Path $root "assets/$name.webp")
  }
} finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
