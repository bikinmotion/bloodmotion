# install.ps1: what a new user on Windows does: ffmpeg, the installer, doctor, a film through the command it leaves. No WSL.
param([string]$Files)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$ff = Join-Path $env:RUNNER_TEMP 'ff'; Invoke-WebRequest 'https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip' -OutFile "$ff.zip"
if ((Get-FileHash "$ff.zip").Hash -ne 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd') { throw 'ffmpeg has another checksum' }
New-Item -ItemType Directory $ff | Out-Null; & "$env:SystemRoot\System32\tar.exe" -xf "$ff.zip" -C $ff; $env:Path += ";$ff\ffmpeg-9.1-essentials_build\bin"
if ($Files) {
  $env:BLOODMOTION_FROM = $Files
  $env:BLOODMOTION_VERSION = [regex]::Match((Get-Content -Raw "$PSScriptRoot/../app/doctor.blood"), 'VERSION: str = "(.*?)"').Groups[1].Value
  # In the Windows PowerShell that every Windows brings, which is older than the one of this script.
  powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Get-Content -Raw '$Files/install.ps1' | Invoke-Expression"
} else { powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex" }
if ($LASTEXITCODE) { throw 'the installer failed' }
# As a new window sees it.
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + $env:Path
# A folder with a space and letters outside of ASCII, and paths with backslashes.
$t = New-Item -ItemType Directory -Force (Join-Path $env:RUNNER_TEMP 'a film é 映画'); Copy-Item -Recurse "$PSScriptRoot/export/page" $t; Set-Location $t
bloodmotion doctor; if ($LASTEXITCODE) { throw 'doctor found something' }
bloodmotion render .\page\ -o .\film.mp4 --quality draft; if ($LASTEXITCODE) { throw 'the render failed' }
if ((Get-Item film.mp4).Length -lt 1000) { throw 'no film' }
# A page brings its own ffmpeg.exe: nobody may start it. whoami.exe stands for it, which would make no film.
Copy-Item "$env:SystemRoot\System32\whoami.exe" .\page\ffmpeg.exe; Copy-Item .\page\ffmpeg.exe .\page\ffprobe.exe; Push-Location page
bloodmotion render . -o ..\second.mp4 --quality high; if ($LASTEXITCODE) { throw 'a program in the folder of the page was started' }
Pop-Location; Remove-Item .\page\ff*.exe
# Whoever stops the program stops its copies too.
Copy-Item -Recurse page long; (Get-Content -Raw long\index.html).Replace('data-duration="0.8"', 'data-duration="600"').Replace('duration: 0.8', 'duration: 600') | Set-Content long\index.html
$p = Start-Process -PassThru -NoNewWindow (Get-ChildItem "$env:LOCALAPPDATA\bloodmotion\*\bloodmotion.exe").FullName 'render long -o long.mp4 --quality high'
Start-Sleep 3; $n = @(Get-Process bloodmotion).Count; if ($n -lt 2) { throw 'the long film did not run' }; $p.Kill(); Start-Sleep 1; if (Get-Process bloodmotion -ErrorAction SilentlyContinue) { throw 'copies went on without the program' }; Write-Host "$n processes ended together"
bloodmotion check .\page\ ; bloodmotion snapshot .\page\ --at 1; if ($LASTEXITCODE) { throw 'the snapshot failed' }
Get-ChildItem -Name; Write-Host 'installed and rendered on Windows'
