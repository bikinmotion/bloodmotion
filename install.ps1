# Installs bloodmotion on Windows 10 and 11 (x86-64), for this user:
#   irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex
# $env:BLOODMOTION_VERSION = '0.5.0' takes that version, $env:BLOODMOTION_HOME names another folder. Running it again updates.
& {
  $ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
  $repo = 'https://github.com/bikinmotion/bloodmotion'
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'bloodmotion needs a 64 bit Windows.' }
  $v = "$($env:BLOODMOTION_VERSION)".TrimStart('v')
  if (-not $v) { $v = (Invoke-RestMethod 'https://api.github.com/repos/bikinmotion/bloodmotion/releases/latest').tag_name.TrimStart('v') }
  $from = if ($env:BLOODMOTION_FROM) { $env:BLOODMOTION_FROM } else { "$repo/releases/download/v$v" }
  $dir = if ($env:BLOODMOTION_HOME) { $env:BLOODMOTION_HOME } else { Join-Path $env:LOCALAPPDATA 'bloodmotion' }
  $file = "bloodmotion-$v-windows-x86_64.zip"; $new = Join-Path $dir ".new-$PID"
  New-Item -ItemType Directory -Force $new | Out-Null
  try {
    Write-Host "bloodmotion $v for Windows"
    foreach ($f in $file, 'SHA256SUMS') { if (Test-Path -LiteralPath $from) { Copy-Item (Join-Path $from $f) $new } else { Invoke-WebRequest -UseBasicParsing "$from/$f" -OutFile (Join-Path $new $f) } }
    $want = Get-Content (Join-Path $new 'SHA256SUMS') | ForEach-Object { $w = $_ -split '\s+\*?'; if ($w[1] -eq $file) { $w[0] } }
    if (-not $want -or (Get-FileHash (Join-Path $new $file) -Algorithm SHA256).Hash -ne $want) { throw "The checksum of $file is wrong, nothing was installed." }
    Expand-Archive (Join-Path $new $file) $new
    & (Join-Path $new 'bloodmotion\bloodmotion.exe') --version | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'The program does not start on this machine, nothing was installed.' }
    $to = Join-Path $dir $v; if (Test-Path $to) { Remove-Item -Recurse -Force $to }
    Move-Item (Join-Path $new 'bloodmotion') $to
  } finally { Remove-Item -Recurse -Force $new -ErrorAction SilentlyContinue }
  # One command for every version. Earlier versions kept one here that went through WSL2.
  $bin = Join-Path $dir 'bin'; New-Item -ItemType Directory -Force $bin | Out-Null
  Remove-Item (Join-Path $dir 'bloodmotion.cmd') -ErrorAction SilentlyContinue
  Set-Content -Encoding ascii (Join-Path $bin 'bloodmotion.cmd') "@`"%~dp0..\$v\bloodmotion.exe`" %*"
  $path = @([Environment]::GetEnvironmentVariable('Path', 'User') -split ';' | Where-Object { $_ -and $_ -ne $dir -and $_ -ne $bin })
  [Environment]::SetEnvironmentVariable('Path', (($path + $bin) -join ';'), 'User')
  if (($env:Path -split ';') -notcontains $bin) { $env:Path += ";$bin" }
  Write-Host "installed: $bin\bloodmotion.cmd"
  if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { Write-Host 'ffmpeg is missing: winget install Gyan.FFmpeg, then open a new window' }
  Write-Host 'Try: bloodmotion doctor'
}
