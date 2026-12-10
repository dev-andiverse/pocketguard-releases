# Renders the share image and icons to PNG, and cuts the Strive logo out of its black square.
# Needs Microsoft Edge and ffmpeg. Run from anywhere: powershell -File tools\export-images.ps1 [-StriveSource <png>]
param([string]$StriveSource = "")
$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "Microsoft Edge not found" }
$tmp = Join-Path $env:TEMP ("pg-export-" + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null

function Export-Shot([string]$page, [string]$out, [int]$w, [int]$h) {
  $url = ([Uri](Resolve-Path $page).Path).AbsoluteUri
  & $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$tmp\profile" "--screenshot=$out" "--window-size=$w,$h" $url 2>&1 | Out-Null
  $deadline = (Get-Date).AddSeconds(20)
  while (-not (Test-Path $out) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 200 }
  if (-not (Test-Path $out)) { throw "Edge did not write $out" }
}

function Export-Icon([int]$size, [string]$out) {
  $page = Join-Path $tmp "icon-$size.html"
  $svg = ([Uri](Join-Path $root "assets\app-icon.svg")).AbsoluteUri
  "<!DOCTYPE html><html><body style='margin:0;background:transparent'><img src='$svg' width='$size' height='$size' style='display:block'></body></html>" | Set-Content -Encoding utf8 $page
  Export-Shot $page (Join-Path $tmp "icon-$size-raw.png") $size $size
  ffmpeg -v error -y -i (Join-Path $tmp "icon-$size-raw.png") -vf "crop=${size}:${size}:0:0" $out
}

Export-Shot (Join-Path $root "tools\og.html") (Join-Path $root "assets\og-image.png") 1200 630
Export-Icon 32 (Join-Path $root "favicon-32.png")
Export-Icon 180 (Join-Path $root "apple-touch-icon.png")

if ($StriveSource) {
  # The source is the 500x500 black square with the logo in the middle
  ffmpeg -v error -y -i $StriveSource -vf "crop=330:130:85:182,colorkey=0x000000:0.25:0.1,format=rgba" (Join-Path $root "assets\strive-logo.png")
}
Remove-Item -Recurse -Force $tmp
Write-Output "Done"
