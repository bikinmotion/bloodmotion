# Installs bloodmotion on Windows, through WSL2:
#   irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex
# The program runs in the Linux that WSL brings. A command `bloodmotion` for PowerShell and cmd passes everything on to it.
# $env:BLOODMOTION_DISTRO names another Linux than the usual one, $env:BLOODMOTION_VERSION another version.
& {
  $ErrorActionPreference = 'Stop'
  $env:WSL_UTF8 = '1'
  $pick = if ($env:BLOODMOTION_DISTRO) { @('-d', $env:BLOODMOTION_DISTRO) } else { @() }
  $there = $false
  if (Get-Command wsl.exe -ErrorAction SilentlyContinue) { wsl.exe @pick -- true 2>$null | Out-Null; $there = $LASTEXITCODE -eq 0 }
  if (-not $there) {
    Write-Host 'bloodmotion needs WSL2 with Ubuntu 24.04. In a PowerShell opened as administrator run:'
    Write-Host '  wsl --install -d Ubuntu-24.04'
    Write-Host 'Restart if it asks for that, open Ubuntu once to make a user, then run this script again.'
    return
  }
  $from = if ($env:BLOODMOTION_FROM) { $env:BLOODMOTION_FROM } else { 'https://github.com/bikinmotion/bloodmotion/releases/latest/download' }
  $set = "BLOODMOTION_VERSION='$($env:BLOODMOTION_VERSION)' BLOODMOTION_FROM='$($env:BLOODMOTION_FROM)'"
  wsl.exe @pick -- sh -c "curl -fsSL '$from/install.sh' -o /tmp/bloodmotion-install.sh && $set sh /tmp/bloodmotion-install.sh; r=`$?; rm -f /tmp/bloodmotion-install.sh; exit `$r"
  if ($LASTEXITCODE -ne 0) { Write-Host 'bloodmotion was not installed.'; return }
  $bin = Join-Path $env:LOCALAPPDATA 'bloodmotion'
  New-Item -ItemType Directory -Force $bin | Out-Null
  $words = if ($pick) { "-d $($env:BLOODMOTION_DISTRO) " } else { '' }
  Set-Content -Encoding ascii (Join-Path $bin 'bloodmotion.cmd') "@wsl.exe $words-- ~/.local/bin/bloodmotion %*"
  $path = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (($path -split ';') -notcontains $bin) { [Environment]::SetEnvironmentVariable('Path', "$path;$bin".TrimStart(';'), 'User') }
  if (($env:Path -split ';') -notcontains $bin) { $env:Path += ";$bin" }
  Write-Host 'Try: bloodmotion doctor'
  Write-Host 'Give files as relative paths, or as /mnt/c/... for C:\...'
}
