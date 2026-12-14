param([ValidateSet('Ollama','ComfyUI','Both')][string]$Mode = 'Both')
$ErrorActionPreference = 'Stop'
$manager = Join-Path $PSScriptRoot 'manage-ai-services.ps1'
$logDir = Join-Path $env:LOCALAPPDATA 'Vyra\logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ('setup-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
function Step([string[]]$Arguments) {
    Write-Host ('Vyra: ' + ($Arguments -join ' '))
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $manager @Arguments
    if ($LASTEXITCODE -ne 0) { throw "AI step failed: $($Arguments -join ' ') ($LASTEXITCODE)" }
}
$failed = @()
Start-Transcript -Path $log | Out-Null
try {
    $hw = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $manager -Action detect-hardware | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0) { throw 'Hardware detection failed' }
    $required = if ($Mode -eq 'Ollama') { 5 } else { 20 }
    if ($hw.freeDiskGb -lt $required) { throw "At least $required GB free disk space recommended for this setup." }
    if ($Mode -in @('Ollama','Both')) {
        try {
            Step @('-Action','install-ollama')
            Step @('-Action','download-model','-ServiceName','ollama','-ModelName','llama3.2:1b')
            Step @('-Action','test-ollama','-ModelName','llama3.2:1b')
        } catch { $failed += 'Ollama'; Write-Host $_ }
    }
    if ($Mode -in @('ComfyUI','Both')) {
        try {
            Step @('-Action','install-comfyui')
            Step @('-Action','download-model','-ServiceName','comfyui')
            Step @('-Action','test-comfyui')
        } catch { $failed += 'ComfyUI'; Write-Host $_ }
    }
    if ($failed.Count) { throw ('Incomplete setup: ' + ($failed -join ', ')) }
    Write-Host 'Selected engines installed; ComfyUI image inference must be tested in Vyra.'
} catch { Write-Host $_; exit 1 } finally { Stop-Transcript | Out-Null }
exit 0
