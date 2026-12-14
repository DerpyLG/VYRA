$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
Start-Transcript -Path (Join-Path $root 'build-windows.log') -Force | Out-Null
function Run([string]$Command, [string[]]$Arguments) {
    Write-Host "> $Command $($Arguments -join ' ')"
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed: $LASTEXITCODE" }
}
try {
    $env:Path = "$env:USERPROFILE\.cargo\bin;$env:ProgramFiles\nodejs;$env:Path"
    foreach ($cmd in @('node.exe','npm.cmd','cargo.exe','rustup.exe')) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Missing $cmd. Install Node.js 22 and Rust using rustup, then reopen this script." }
    }
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
    if (-not (Test-Path $vswhere)) { throw 'Install Visual Studio Build Tools with Desktop development with C++ and Windows SDK.' }
    $vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if (-not $vs) { throw 'Visual Studio C++ x64 build tools not found.' }
    Run 'rustup.exe' @('target','add','x86_64-pc-windows-msvc')
    Run 'npm.cmd' @('ci','--no-audit','--no-fund')
    Run 'npm.cmd' @('test')
    $env:CARGO_TARGET_DIR = Join-Path $root 'src-tauri\target'
    Run 'npm.cmd' @('run','tauri:build','--','--target','x86_64-pc-windows-msvc','--bundles','nsis')
    $bundle = Join-Path $env:CARGO_TARGET_DIR 'x86_64-pc-windows-msvc\release\bundle\nsis'
    $exe = Get-ChildItem $bundle -Filter '*-setup.exe' -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $exe) { throw 'NSIS did not produce a setup executable.' }
    $output = Join-Path $root 'Vyra-Setup.exe'
    Copy-Item $exe.FullName $output -Force
    Write-Host "Installer ready: $output" -ForegroundColor Green
    Get-FileHash $output -Algorithm SHA256
} catch { Write-Host $_ -ForegroundColor Red; exit 1 } finally { Stop-Transcript | Out-Null }
exit 0
