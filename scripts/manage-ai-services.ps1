# ==============================================================================
# VYRA AI Engine Manager (Windows Native Orchestrator)
# Manages 100% local, automated installation, isolated Python/ComfyUI setup,
# Ollama setup, background daemon control, and real health/inference probes.
# ==============================================================================

param (
    [Parameter(Mandatory=$true)]
    [ValidateSet(
        "detect-hardware",
        "check-services",
        "install-ollama",
        "install-comfyui",
        "start-service",
        "stop-service",
        "test-ollama",
        "test-comfyui",
        "download-model",
        "repair-all"
    )]
    [string]$Action,

    [string]$ServiceName = "",
    [string]$ModelName = "",
    [string]$TargetDir = "",
    [string]$GpuVendor = "auto"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$VyraDir     = Join-Path $env:LOCALAPPDATA "Vyra"
$RuntimesDir = Join-Path $VyraDir "runtimes"
$ModelsDir   = Join-Path $VyraDir "models"
$LogsDir     = Join-Path $VyraDir "logs"
$TempDir     = Join-Path $VyraDir "tmp"

foreach ($dir in @($VyraDir, $RuntimesDir, $ModelsDir, $LogsDir, $TempDir)) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}

# ------------------------------------------------------------------------------
# Helper: Resolve Ollama Executable
# ------------------------------------------------------------------------------
function Resolve-Ollama-Path {
    $cmdPath = $null
    try {
        $cmd = Get-Command "ollama.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($cmd) { $cmdPath = $cmd.Source }
    } catch {}

    $possible = @(
        (Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"),
        (Join-Path $env:ProgramFiles "Ollama\ollama.exe"),
        $cmdPath
    )
    foreach ($p in $possible) {
        if ($p -and (Test-Path $p)) { return $p }
    }
    return $null
}

# ------------------------------------------------------------------------------
# Helper: Resolve ComfyUI Installation
# ------------------------------------------------------------------------------
function Resolve-ComfyUI-Info {
    $candidates = @(
        (Join-Path $RuntimesDir "comfyui"),
        (Join-Path $RuntimesDir "ComfyUI_windows_portable\ComfyUI"),
        (Join-Path $env:USERPROFILE "ComfyUI")
    )
    if ($TargetDir -and (Test-Path $TargetDir)) {
        $candidates = @($TargetDir) + $candidates
    }

    foreach ($dir in $candidates) {
        $mainPy = Join-Path $dir "main.py"
        if (Test-Path $mainPy) {
            $embedPy = Join-Path $dir "python_embeded\python.exe"
            $venvPy  = Join-Path $dir ".venv\Scripts\python.exe"
            $parentPy = Join-Path (Split-Path $dir -Parent) "python_embeded\python.exe"
            $py = if (Test-Path $embedPy) { $embedPy }
                  elseif (Test-Path $venvPy) { $venvPy }
                  elseif (Test-Path $parentPy) { $parentPy }
                  else { $null }
            return @{
                Installed = $true
                Dir       = $dir
                MainPy    = $mainPy
                PythonExe = $py
            }
        }
    }

    return @{
        Installed = $false
        Dir       = (Join-Path $RuntimesDir "comfyui")
        MainPy    = $null
        PythonExe = $null
    }
}

# ------------------------------------------------------------------------------
# 1. Hardware Detection
# ------------------------------------------------------------------------------
function Detect-Hardware {
    $gpuName = "Generic GPU / CPU Fallback"
    $gpuVendor = "cpu"
    $vramMb = 0
    $cudaSupported = $false

    try {
        $gpus = Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue
        foreach ($gpu in $gpus) {
            $name = $gpu.Name
            if ($name -match "NVIDIA") {
                $gpuName = $name
                $gpuVendor = "nvidia"
                $cudaSupported = $false
                try {
                    $smiOut = nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits 2>$null
                    if ($smiOut -and [int]::TryParse($smiOut.Trim().Split("`n")[0], [ref]$vramMb)) {
                        $cudaSupported = ($LASTEXITCODE -eq 0 -and $vramMb -gt 0)
                    } else {
                        $vramMb = [math]::Round($gpu.AdapterRAM / 1MB)
                    }
                } catch {
                    $vramMb = [math]::Round($gpu.AdapterRAM / 1MB)
                }
                break
            } elseif ($name -match "AMD|Radeon") {
                $gpuName = $name
                $gpuVendor = "amd"
                $vramMb = [math]::Round($gpu.AdapterRAM / 1MB)
            } elseif ($name -match "Intel") {
                if ($gpuVendor -eq "cpu") {
                    $gpuName = $name
                    $gpuVendor = "intel"
                    $vramMb = [math]::Round($gpu.AdapterRAM / 1MB)
                }
            }
        }
    } catch {}

    $compSys = Get-CimInstance Win32_ComputerSystem -ErrorAction SilentlyContinue
    $totalRamMb = if ($compSys) { [math]::Round($compSys.TotalPhysicalMemory / 1MB) } else { 0 }

    $osInfo = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
    $availRamMb = if ($osInfo) { [math]::Round($osInfo.FreePhysicalMemory / 1024) } else { 0 }

    $drive = Get-PSDrive -Name ($VyraDir.Substring(0,1)) -ErrorAction SilentlyContinue
    $freeDiskGb = if ($drive) { [math]::Round($drive.Free / 1GB, 1) } else { 0 }

    $cores = [System.Environment]::ProcessorCount

    $recommendedProfile = "light"
    $recommendedSummary = "CPU / Low-VRAM profile (Qwen 2.5 1.5B + SD 1.5 / SD-Turbo)."
    if ($cudaSupported -and $vramMb -ge 16000 -and $totalRamMb -ge 32000 -and $freeDiskGb -ge 25) {
        $recommendedProfile = "ultra"
        $recommendedSummary = "High-VRAM NVIDIA CUDA ($vramMb MB VRAM). Starter SD 1.5 and Llama 3.2; advanced models require separate validation."
    } elseif ($cudaSupported -and $vramMb -ge 6000 -and $totalRamMb -ge 16000 -and $freeDiskGb -ge 20) {
        $recommendedProfile = "creator"
        $recommendedSummary = "NVIDIA CUDA acceleration ($vramMb MB VRAM). Starter SD 1.5 and Llama 3.2 recommended."
    } elseif ($totalRamMb -ge 16000 -and $freeDiskGb -ge 20) {
        $recommendedProfile = "creator"
        $recommendedSummary = "Balanced local acceleration profile (SD 1.5 & Llama 3.2)."
    }

    $result = [PSCustomObject]@{
        gpuVendor          = $gpuVendor
        gpuModel           = $gpuName
        vramMb             = $vramMb
        ramMb              = $totalRamMb
        availableRamMb     = $availRamMb
        cpuCores           = $cores
        os                 = "Windows"
        arch               = "x64"
        freeDiskGb         = $freeDiskGb
        cudaSupported      = $cudaSupported
        recommendedProfile = $recommendedProfile
        recommendedSummary = $recommendedSummary
    }

    $result | ConvertTo-Json -Compress
}

# ------------------------------------------------------------------------------
# 2. Check Services
# ------------------------------------------------------------------------------
function Check-Services {
    # Ollama
    $ollamaExe = Resolve-Ollama-Path
    $ollamaInstalled = [bool]($ollamaExe -and (Test-Path $ollamaExe))
    $ollamaProc = Get-Process -Name "ollama" -ErrorAction SilentlyContinue | Select-Object -First 1
    $ollamaRunning = [bool]$ollamaProc
    $ollamaPid = if ($ollamaProc) { $ollamaProc.Id } else { $null }

    $ollamaHttpOk = $false
    $ollamaModels = @()
    try {
        $resp = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -Method Get -TimeoutSec 2 -ErrorAction Stop
        $ollamaHttpOk = $true
        $ollamaRunning = $true
        $ollamaInstalled = $true
        if ($resp.models) {
            $ollamaModels = @($resp.models | ForEach-Object { $_.name })
        }
    } catch {
        $ollamaHttpOk = $false
    }

    # ComfyUI
    $comfyInfo = Resolve-ComfyUI-Info
    $comfyInstalled = $comfyInfo.Installed
    $comfyDir = $comfyInfo.Dir

    $comfyProc = $null
    try {
        $comfyProc = Get-CimInstance Win32_Process -Filter "Name like '%python%'" -ErrorAction SilentlyContinue |
            Where-Object { $_.CommandLine -match "ComfyUI|main\.py|8188" } |
            Select-Object -First 1
    } catch {}
    $comfyRunning = [bool]$comfyProc
    $comfyPid = if ($comfyProc) { $comfyProc.ProcessId } else { $null }

    $comfyHttpOk = $false
    $comfyModels = @()
    try {
        $null = Invoke-RestMethod -Uri "http://127.0.0.1:8188/system_stats" -Method Get -TimeoutSec 2 -ErrorAction Stop
        $comfyHttpOk = $true
        $comfyRunning = $true
        $comfyInstalled = $true
        try {
            $objInfo = Invoke-RestMethod -Uri "http://127.0.0.1:8188/object_info/CheckpointLoaderSimple" -Method Get -TimeoutSec 2 -ErrorAction Stop
            $ckpts = $objInfo.CheckpointLoaderSimple.input.required.ckpt_name[0]
            if ($ckpts) { $comfyModels = @($ckpts) }
        } catch {}
    } catch {
        $comfyHttpOk = $false
    }

    # Also list local checkpoint files if ComfyUI is stopped
    if ($comfyModels.Count -eq 0 -and $comfyDir) {
        $ckptDir = Join-Path $comfyDir "models\checkpoints"
        if (Test-Path $ckptDir) {
            $comfyModels = @(Get-ChildItem $ckptDir -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in @(".safetensors", ".ckpt") } | Select-Object -ExpandProperty Name)
        }
    }

    $result = [PSCustomObject]@{
        ollama = [PSCustomObject]@{
            name          = "ollama"
            installed     = $ollamaInstalled
            installPath   = $ollamaExe
            running       = $ollamaRunning
            pid           = $ollamaPid
            port          = 11434
            healthOk      = $ollamaHttpOk
            statusMessage = if ($ollamaHttpOk) { "Running (API healthy)" } elseif ($ollamaRunning) { "Process active, waiting for port 11434" } elseif ($ollamaInstalled) { "Installed (Stopped)" } else { "Not installed" }
            models        = $ollamaModels
        }
        comfyui = [PSCustomObject]@{
            name          = "comfyui"
            installed     = $comfyInstalled
            installPath   = $comfyDir
            running       = $comfyRunning
            pid           = $comfyPid
            port          = 8188
            healthOk      = $comfyHttpOk
            statusMessage = if ($comfyHttpOk) { "Running (API healthy)" } elseif ($comfyRunning) { "Process active, waiting for port 8188" } elseif ($comfyInstalled) { "Installed (Stopped)" } else { "Not installed" }
            models        = $comfyModels
        }
    }

    $result | ConvertTo-Json -Depth 4 -Compress
}

# ------------------------------------------------------------------------------
# 3. Install Ollama (Official Binary, Silent, Verified)
# ------------------------------------------------------------------------------
function Install-Ollama {
    $existing = Resolve-Ollama-Path
    if ($existing) {
        Start-Service-Internal "ollama"
        Check-Services
        return
    }

    $installerUrl = "https://ollama.com/download/OllamaSetup.exe"
    $installerPath = Join-Path $TempDir "OllamaSetup.exe"

    # Support resuming partial download if present
    & curl.exe --fail -L -C - --retry 3 --connect-timeout 15 -sS -o $installerPath $installerUrl
    if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
    if (-not (Test-Path $installerPath) -or (Get-Item $installerPath).Length -lt 1000000) {
        throw "Failed to download valid OllamaSetup.exe from official source."
    }

    # Reject invalid or untrusted signatures before execution.
    $sig = Get-AuthenticodeSignature -FilePath $installerPath -ErrorAction SilentlyContinue
        if (-not $sig -or $sig.Status -ne "Valid") {
            Remove-Item $installerPath -Force -ErrorAction SilentlyContinue
            throw "OllamaSetup.exe signature check failed."
        }

    # Silent install without restart
    $proc = Start-Process -FilePath $installerPath -ArgumentList "/SILENT /NORESTART /SUPPRESSMSGBOXES" -PassThru -Wait
    if ($proc.ExitCode -ne 0) { throw "Ollama installer failed: $($proc.ExitCode)" }
    Start-Sleep -Seconds 3
    Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

    $installedPath = Resolve-Ollama-Path
    if (-not $installedPath) {
        throw "Ollama installation finished but ollama.exe could not be located."
    }

    Start-Service-Internal "ollama"

    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Seconds 1
        try {
            $null = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2 -ErrorAction Stop
            break
        } catch {}
    }

    Check-Services
}

# ------------------------------------------------------------------------------
# 4. Install ComfyUI (Isolated Embedded Python + Official ComfyUI Source)
# Does NOT touch any global Python installation on the system.
# ------------------------------------------------------------------------------
function Install-ComfyUI {
    $info = Resolve-ComfyUI-Info
    $comfyDir = $info.Dir

    if ($info.Installed -and $info.PythonExe -and (Test-Path $info.PythonExe)) {
        Start-Service-Internal "comfyui"
        Check-Services
        return
    }

    if (-not (Test-Path $comfyDir)) {
        New-Item -ItemType Directory -Path $comfyDir -Force | Out-Null
    }

    # Detect GPU vendor if auto
    $vendor = $GpuVendor
    if (-not $vendor -or $vendor -eq "auto") {
        $hw = (Detect-Hardware | ConvertFrom-Json)
        $vendor = if ($hw.gpuVendor -eq "nvidia" -and -not $hw.cudaSupported) { "cpu" } else { $hw.gpuVendor }
    }

    # Step A: Download & extract isolated Python 3.11.9 Embeddable (Windows x64)
    $pyDir = Join-Path $comfyDir "python_embeded"
    $pyExe = Join-Path $pyDir "python.exe"
    if (-not (Test-Path $pyExe)) {
        New-Item -ItemType Directory -Path $pyDir -Force | Out-Null
        $pyZip = Join-Path $TempDir "python-3.11.9-embed-amd64.zip"
        $pyUrl = "https://www.python.org/ftp/python/3.11.9/python-3.11.9-embed-amd64.zip"
        & curl.exe --fail -L -C - --retry 3 -sS -o $pyZip $pyUrl
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        if (-not (Test-Path $pyZip) -or (Get-Item $pyZip).Length -lt 5000000) {
            throw "Failed to download Python 3.11 embeddable runtime."
        }
        & tar.exe -xf $pyZip -C $pyDir
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        Remove-Item $pyZip -Force -ErrorAction SilentlyContinue

        # Enable site-packages in python311._pth so pip & installed packages work
        $pthFile = Join-Path $pyDir "python311._pth"
        if (Test-Path $pthFile) {
            $pthContent = Get-Content $pthFile -Raw
            $pthContent = $pthContent -replace "#import site", "import site"
            if ($pthContent -notmatch "\.\.") {
                $pthContent = "..`r`n" + $pthContent
            }
            Set-Content -Path $pthFile -Value $pthContent -Encoding ASCII
        }

        # Install pip into isolated python_embeded
        $getPip = Join-Path $TempDir "get-pip.py"
        & curl.exe --fail -L --retry 3 -sS -o $getPip "https://bootstrap.pypa.io/get-pip.py"
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        & $pyExe $getPip --no-warn-script-location | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        Remove-Item $getPip -Force -ErrorAction SilentlyContinue
    }

    # Step B: Download official ComfyUI archive if main.py not present
    $mainPy = Join-Path $comfyDir "main.py"
    if (-not (Test-Path $mainPy)) {
        $comfyZip = Join-Path $TempDir "comfyui-master.zip"
        $comfyUrl = "https://github.com/comfyanonymous/ComfyUI/archive/refs/heads/master.zip"
        & curl.exe --fail -L -C - --retry 3 -sS -o $comfyZip $comfyUrl
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        if (-not (Test-Path $comfyZip) -or (Get-Item $comfyZip).Length -lt 1000000) {
            throw "Failed to download ComfyUI official repository archive."
        }
        $extractTmp = Join-Path $TempDir "comfyui-extract"
        if (Test-Path $extractTmp) { Remove-Item $extractTmp -Recurse -Force }
        New-Item -ItemType Directory -Path $extractTmp -Force | Out-Null
        & tar.exe -xf $comfyZip -C $extractTmp
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        $innerDir = Get-ChildItem $extractTmp -Directory | Select-Object -First 1
        if ($innerDir) {
            Copy-Item -Path (Join-Path $innerDir.FullName "*") -Destination $comfyDir -Recurse -Force
        }
        Remove-Item $comfyZip, $extractTmp -Recurse -Force -ErrorAction SilentlyContinue
    }

    # Step C: Install hardware-specific PyTorch + ComfyUI requirements inside isolated Python
    $reqFile = Join-Path $comfyDir "requirements.txt"
    $torchCheck = & $pyExe -c "import torch; print(torch.__version__)" 2>$null
    if (-not $torchCheck) {
        if ($vendor -eq "nvidia") {
            & $pyExe -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124 --no-warn-script-location | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        } elseif ($vendor -eq "amd" -or $vendor -eq "intel") {
            & $pyExe -m pip install torch torchvision torchaudio torch-directml --no-warn-script-location | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        } else {
            & $pyExe -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu --no-warn-script-location | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
        }
    }

    if (Test-Path $reqFile) {
        & $pyExe -m pip install -r $reqFile --no-warn-script-location | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
    }

    # Ensure model directories exist
    foreach ($sub in @("models\checkpoints", "models\loras", "models\vae", "models\upscale_models", "input", "output")) {
        $p = Join-Path $comfyDir $sub
        if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p -Force | Out-Null }
    }

    Start-Service-Internal "comfyui"
    Check-Services
}

# ------------------------------------------------------------------------------
# 5. Start / Stop Background Services
# ------------------------------------------------------------------------------
function Start-Service-Internal ([string]$service) {
    if ($service -eq "ollama") {
        try {
            $null = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 1 -ErrorAction Stop
            return
        } catch {}

        $proc = Get-Process -Name "ollama" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($proc) { return }

        $ollamaExe = Resolve-Ollama-Path
        if (-not $ollamaExe) {
            throw "Ollama executable not found. Please install Ollama first."
        }

        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $ollamaExe
        $psi.Arguments = "serve"
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $psi.EnvironmentVariables["OLLAMA_HOST"] = "127.0.0.1:11434"
        $owned = [System.Diagnostics.Process]::Start($psi)
        @{ pid = $owned.Id; started = $owned.StartTime.ToUniversalTime().Ticks.ToString() } | ConvertTo-Json | Set-Content (Join-Path $VyraDir "$service-process.json")
        Start-Sleep -Milliseconds 1200
    } elseif ($service -eq "comfyui") {
        try {
            $null = Invoke-RestMethod -Uri "http://127.0.0.1:8188/system_stats" -TimeoutSec 1 -ErrorAction Stop
            return
        } catch {}

        $info = Resolve-ComfyUI-Info
        if (-not $info.Installed) {
            throw "ComfyUI is not installed yet. Run install-comfyui first."
        }

        $hw = (Detect-Hardware | ConvertFrom-Json)
        $argsList = "`"$($info.MainPy)`" --listen 127.0.0.1 --port 8188 --preview-method auto"
        if (-not $hw.cudaSupported) {
            if ($hw.gpuVendor -eq "amd" -or $hw.gpuVendor -eq "intel") {
                $argsList += " --directml"
            } else {
                $argsList += " --cpu"
            }
        }

        $pyExe = $info.PythonExe
        if (-not $pyExe) {
            throw "Isolated Python runtime for ComfyUI was not found."
        }

        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $pyExe
        $psi.Arguments = $argsList
        $psi.WorkingDirectory = $info.Dir
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $owned = [System.Diagnostics.Process]::Start($psi)
        @{ pid = $owned.Id; started = $owned.StartTime.ToUniversalTime().Ticks.ToString() } | ConvertTo-Json | Set-Content (Join-Path $VyraDir "$service-process.json")
        Start-Sleep -Milliseconds 1500
    }
}

function Stop-Service-Internal ([string]$service) {
    if ($service -notin @("ollama", "comfyui")) { throw "Unknown service" }
    $record = Join-Path $VyraDir "$service-process.json"
    if (-not (Test-Path $record)) { return }
    $owned = Get-Content $record -Raw | ConvertFrom-Json
    $proc = Get-Process -Id $owned.pid -ErrorAction SilentlyContinue
    if ($proc -and $proc.StartTime.ToUniversalTime().Ticks.ToString() -eq $owned.started) {
        Stop-Process -InputObject $proc -Force -ErrorAction Stop
    }
    Remove-Item $record -Force
}

# ------------------------------------------------------------------------------
# 6. Download Starter Models (Ollama LLM or ComfyUI Checkpoint)
# ------------------------------------------------------------------------------
function Download-Model-Internal {
    if ($ServiceName -eq "ollama") {
        $target = if ($ModelName) { $ModelName } else { "llama3.2:1b" }
        $ollamaExe = Resolve-Ollama-Path
        if (-not $ollamaExe) { throw "Ollama is not installed." }
        Start-Service-Internal "ollama"
        & $ollamaExe pull $target | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Ollama model download failed: $target" }
        Check-Services
    } elseif ($ServiceName -eq "comfyui") {
        $info = Resolve-ComfyUI-Info
        if (-not $info.Installed) { throw "ComfyUI is not installed." }
        $ckptDir = Join-Path $info.Dir "models\checkpoints"
        if (-not (Test-Path $ckptDir)) { New-Item -ItemType Directory -Path $ckptDir -Force | Out-Null }

        # Lightweight fast checkpoint: SD-Turbo (fp16 ~2.1GB) or SD 1.5 pruned (~4.2GB)
        $targetModel = if ($ModelName) { $ModelName } else { "v1-5-pruned-emaonly-fp16.safetensors" }
        if ($targetModel -notin @("v1-5-pruned-emaonly-fp16.safetensors", "sd_turbo.safetensors")) { throw "Unsupported starter checkpoint: $targetModel" }
        $destPath = Join-Path $ckptDir $targetModel
        if (-not (Test-Path $destPath)) {
            $url = if ($targetModel -match "turbo") {
                "https://huggingface.co/stabilityai/sd-turbo/resolve/main/sd_turbo.safetensors"
            } else {
                "https://huggingface.co/Comfy-Org/stable-diffusion-v1-5-archive/resolve/main/v1-5-pruned-emaonly-fp16.safetensors"
            }
            & curl.exe --fail -L -C - --retry 3 -sS -o "$destPath.part" $url
            if ($LASTEXITCODE -ne 0) { throw "Dependency command failed (exit $LASTEXITCODE)." }
            if ((Test-Path "$destPath.part") -and (Get-Item "$destPath.part").Length -gt 50000000) {
                Move-Item -Path "$destPath.part" -Destination $destPath -Force
            } else {
                Remove-Item "$destPath.part" -Force -ErrorAction SilentlyContinue
                throw "Failed to download checkpoint $targetModel"
            }
        }
        Check-Services
    } else {
        throw "Specify -ServiceName ollama or comfyui"
    }
}

# ------------------------------------------------------------------------------
# 7. Real Inference / Health Tests
# ------------------------------------------------------------------------------
function Test-Ollama-Internal {
    $model = if ($ModelName) { $ModelName } else { "llama3.2:1b" }
    $body = @{
        model  = $model
        prompt = "Respond with one single word: READY"
        stream = $false
    } | ConvertTo-Json -Compress

    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/generate" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 30
    if (-not $resp.done -or -not $resp.response -or $resp.error) { throw "Ollama inference did not complete" }
    [PSCustomObject]@{
        ok       = $true
        model    = $model
        response = $resp.response
    } | ConvertTo-Json -Compress
}

function Test-ComfyUI-Internal {
    $stats = Invoke-RestMethod -Uri "http://127.0.0.1:8188/system_stats" -Method Get -TimeoutSec 5
    [PSCustomObject]@{
        ok      = $true
        devices = $stats.devices
        system  = $stats.system
    } | ConvertTo-Json -Depth 4 -Compress
}

# ------------------------------------------------------------------------------
# Dispatcher
# ------------------------------------------------------------------------------
switch ($Action) {
    "detect-hardware" { Detect-Hardware }
    "check-services"  { Check-Services }
    "install-ollama"  { Install-Ollama }
    "install-comfyui" { Install-ComfyUI }
    "start-service"   { Start-Service-Internal $ServiceName; Check-Services }
    "stop-service"    { Stop-Service-Internal $ServiceName; Check-Services }
    "download-model"  { Download-Model-Internal }
    "test-ollama"     { Test-Ollama-Internal }
    "test-comfyui"    { Test-ComfyUI-Internal }
    "repair-all"      { Install-Ollama; Install-ComfyUI }
    default           { Write-Error "Unknown action: $Action" }
}
