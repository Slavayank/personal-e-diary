[CmdletBinding()]
param([Parameter(Mandatory)][string]$WixTools)
$ErrorActionPreference='Stop'
$wix=(Resolve-Path -LiteralPath $WixTools).Path
Push-Location $PSScriptRoot
try {
 $target="x86_64-pc-windows-msvc"
 $env:CARGO_ENCODED_RUSTFLAGS=@("--remap-path-prefix=$HOME=/build/home","--remap-path-prefix=$PSScriptRoot=/build/widget","-C","target-feature=+crt-static") -join [char]31
 $env:CARGO_PROFILE_RELEASE_LTO='false'
 $env:CARGO_PROFILE_RELEASE_OPT_LEVEL='1'
 $env:CARGO_PROFILE_RELEASE_CODEGEN_UNITS='16'
 cargo test --release --locked --target $target
 if ($LASTEXITCODE) {throw 'Rust tests failed'}
 cargo build --release --locked --target $target
 if ($LASTEXITCODE) {throw 'Rust build failed'}
 New-Item -ItemType Directory -Force -Path ../windows | Out-Null
 & "$wix\candle.exe" -nologo "-dWidgetExe=target\$target\release\diary-widget.exe" -out target\Diary.wixobj installer\Diary.wxs
 if ($LASTEXITCODE) {throw 'candle failed'}
 & "$wix\light.exe" -nologo -ext "$wix\WixUIExtension.dll" -cultures:en-us -spdb -sval -out ..\windows\DiaryWidgetSetup.msi target\Diary.wixobj
 if ($LASTEXITCODE) {throw 'light failed'}
 $sha=(Get-FileHash -Algorithm SHA256 ..\windows\DiaryWidgetSetup.msi).Hash.ToLowerInvariant()
 ($sha+'  DiaryWidgetSetup.msi') | Set-Content -LiteralPath ..\windows\SHA256SUMS.txt -Encoding ascii
 Write-Output $sha
} finally { Pop-Location }
