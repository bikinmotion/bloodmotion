# install.ps1: what a new user on Windows does: WSL with Ubuntu, the installer, doctor, a film through the command it leaves.
param([string]$Files)
$ErrorActionPreference = 'Stop'; $env:WSL_UTF8 = '1'
wsl.exe --install -d Ubuntu-24.04 --no-launch; if ($LASTEXITCODE) { throw 'WSL could not install Ubuntu' }
wsl.exe --set-default Ubuntu-24.04
wsl.exe -- sh -c 'apt-get update -q > /dev/null && apt-get install -qy --no-install-recommends ffmpeg curl ca-certificates > /dev/null'; if ($LASTEXITCODE) { throw 'no ffmpeg in WSL' }
if ($Files) {
  $env:BLOODMOTION_FROM = 'file://' + (wsl.exe -- wslpath -a ($Files -replace '\\', '/')).Trim()
  $env:BLOODMOTION_VERSION = [regex]::Match((Get-Content -Raw "$PSScriptRoot/../app/doctor.blood"), 'VERSION: str = "(.*?)"').Groups[1].Value
  Get-Content -Raw "$Files/install.ps1" | Invoke-Expression
} else { Invoke-RestMethod 'https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1' | Invoke-Expression }
$t = New-Item -ItemType Directory -Force (Join-Path $env:RUNNER_TEMP 'film'); Copy-Item -Recurse "$PSScriptRoot/export/page" $t; Set-Location $t
bloodmotion doctor; bloodmotion render page/ -o film.mp4 --quality draft; if ($LASTEXITCODE) { throw 'the render failed' }
if ((Get-Item film.mp4).Length -lt 1000) { throw 'no film' }; Write-Host 'installed and rendered on Windows'
