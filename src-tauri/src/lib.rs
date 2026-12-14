use serde::{Deserialize, Serialize};
use sysinfo::System;
use std::process::Command;
use std::path::PathBuf;
use tauri::Manager;
#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[derive(Serialize, Deserialize)]
pub struct SystemSpecs {
    pub cpu_cores: usize,
    pub total_memory_mb: u64,
    pub available_memory_mb: u64,
    pub os: String,
    pub arch: String,
    pub gpu_estimate: String,
}

#[tauri::command]
fn get_system_specs() -> SystemSpecs {
    let mut sys = System::new_all();
    sys.refresh_all();

    let total_memory_mb = sys.total_memory() / 1024 / 1024;
    let available_memory_mb = sys.available_memory() / 1024 / 1024;
    let cpu_cores = sys.cpus().len();

    let gpu_estimate = if total_memory_mb >= 16384 {
        "High-performance host (Recommended for SDXL, Flux, Llama 3 8B)".to_string()
    } else if total_memory_mb >= 8192 {
        "Medium-performance host (Recommended for SD 1.5, Mistral 7B)".to_string()
    } else {
        "Entry-level host (Recommended for Basic profile or CPU-optimized quantized models)".to_string()
    };

    SystemSpecs {
        cpu_cores,
        total_memory_mb,
        available_memory_mb,
        os: "Windows".to_string(),
        arch: std::env::consts::ARCH.to_string(),
        gpu_estimate,
    }
}

#[tauri::command]
fn is_process_running(process_name: String) -> bool {
    let mut sys = System::new_all();
    sys.refresh_all();
    let query = process_name.to_lowercase();
    for process in sys.processes().values() {
        if process.name().to_string_lossy().to_lowercase().contains(&query) {
            return true;
        }
    }
    false
}

fn run_powershell_script(args: &[&str]) -> Result<String, String> {
    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-ExecutionPolicy", "Bypass"]);

    #[cfg(windows)]
    cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW

    for arg in args {
        cmd.arg(arg);
    }

    let output = cmd.output().map_err(|e| format!("Failed to execute powershell: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();

    if !output.status.success() {
        return Err(if !stderr.is_empty() {
            stderr
        } else {
            format!("Process exited with code {:?}", output.status.code())
        });
    }

    Ok(stdout)
}

fn get_script_path(app: &tauri::AppHandle) -> String {
    let mut candidates: Vec<PathBuf> = Vec::new();

    if let Ok(res_dir) = app.path().resource_dir() {
        candidates.push(res_dir.join("scripts/manage-ai-services.ps1"));
        candidates.push(res_dir.join("manage-ai-services.ps1"));
    }

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidates.push(exe_dir.join("scripts/manage-ai-services.ps1"));
        }
    }

    candidates.push(PathBuf::from("scripts/manage-ai-services.ps1"));
    candidates.push(PathBuf::from("../scripts/manage-ai-services.ps1"));
    for path in candidates {
        if path.exists() {
            return path.to_string_lossy().to_string();
        }
    }

    "scripts/manage-ai-services.ps1".to_string()
}

#[tauri::command]
fn detect_hardware(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&["-File", &script, "-Action", "detect-hardware"])?;
    serde_json::from_str(&out)
        .map_err(|e| format!("Failed to parse hardware JSON: {} (raw: {})", e, out))
}

#[tauri::command]
fn check_ai_services(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&["-File", &script, "-Action", "check-services"])?;
    serde_json::from_str(&out)
        .map_err(|e| format!("Failed to parse services JSON: {} (raw: {})", e, out))
}

#[tauri::command]
fn install_ollama(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&["-File", &script, "-Action", "install-ollama"])?;
    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&out) {
        return Ok(val);
    }
    check_ai_services(app)
}

#[tauri::command]
fn install_comfyui(app: tauri::AppHandle, gpu_vendor: Option<String>) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let vendor = gpu_vendor.unwrap_or_else(|| "auto".to_string());
    let out = run_powershell_script(&[
        "-File", &script,
        "-Action", "install-comfyui",
        "-GpuVendor", &vendor,
    ])?;
    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&out) {
        return Ok(val);
    }
    check_ai_services(app)
}

#[tauri::command]
fn pull_ai_model(app: tauri::AppHandle, service_name: String, model_name: String) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&[
        "-File", &script,
        "-Action", "download-model",
        "-ServiceName", &service_name,
        "-ModelName", &model_name,
    ])?;
    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&out) {
        return Ok(val);
    }
    check_ai_services(app)
}

#[tauri::command]
fn test_ai_engine(app: tauri::AppHandle, engine: String, model_name: Option<String>) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let action = if engine == "ollama" { "test-ollama" } else { "test-comfyui" };
    let model = model_name.unwrap_or_else(|| "llama3.2:1b".to_string());
    let out = run_powershell_script(&[
        "-File", &script,
        "-Action", action,
        "-ModelName", &model,
    ])?;
    serde_json::from_str(&out)
        .map_err(|e| format!("Failed to parse test output: {} (raw: {})", e, out))
}

#[tauri::command]
fn start_ai_service(app: tauri::AppHandle, service_name: String) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&["-File", &script, "-Action", "start-service", "-ServiceName", &service_name])?;
    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&out) {
        return Ok(val);
    }
    check_ai_services(app)
}

#[tauri::command]
fn stop_ai_service(app: tauri::AppHandle, service_name: String) -> Result<serde_json::Value, String> {
    let script = get_script_path(&app);
    let out = run_powershell_script(&["-File", &script, "-Action", "stop-service", "-ServiceName", &service_name])?;
    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&out) {
        return Ok(val);
    }
    check_ai_services(app)
}

#[tauri::command]
fn toggle_fullscreen(window: tauri::Window) -> Result<bool, String> {
    let is_fs = window.is_fullscreen().map_err(|e| e.to_string())?;
    window.set_fullscreen(!is_fs).map_err(|e| e.to_string())?;
    Ok(!is_fs)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_system_specs,
            is_process_running,
            detect_hardware,
            check_ai_services,
            install_ollama,
            install_comfyui,
            pull_ai_model,
            test_ai_engine,
            start_ai_service,
            stop_ai_service,
            toggle_fullscreen
        ])
        .run(tauri::generate_context!())
        .expect("error while running vyra application");
}
