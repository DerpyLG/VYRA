export interface SystemHardwareSpecs {
  cpuCores: number;
  totalMemoryMb: number;
  availableMemoryMb: number;
  os: string;
  arch: string;
  gpuEstimate: string;
  isDesktopNative: boolean;
}

export const desktopService = {
  // Check if running inside Tauri native window
  isTauri(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  },

  // Get hardware capabilities (Native or Web API)
  async getSystemSpecs(): Promise<SystemHardwareSpecs> {
    if (this.isTauri()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const res: any = await invoke('get_system_specs');
        return {
          cpuCores: res.cpu_cores,
          totalMemoryMb: res.total_memory_mb,
          availableMemoryMb: res.available_memory_mb,
          os: res.os,
          arch: res.arch,
          gpuEstimate: res.gpu_estimate,
          isDesktopNative: true,
        };
      } catch (e) {
        console.warn('Tauri invoke error, using browser fallback:', e);
      }
    }

    // Browser Web API fallback
    const cpuCores = navigator.hardwareConcurrency || 8;
    const deviceMemoryGb = (navigator as any).deviceMemory || 16;
    const totalMemoryMb = deviceMemoryGb * 1024;

    let gpuEstimate = 'Hardware Acceleration Active';
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          const renderer = (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
          if (renderer) gpuEstimate = renderer;
        }
      }
    } catch {
      // ignore
    }

    return {
      cpuCores,
      totalMemoryMb,
      availableMemoryMb: Math.round(totalMemoryMb * 0.6),
      os: navigator.userAgent.includes('Windows') ? 'Windows' : 'Desktop OS',
      arch: 'x64',
      gpuEstimate: `${gpuEstimate} (Recommended: SD 1.5, SDXL, Llama 3 8B)`,
      isDesktopNative: false,
    };
  },

  // Check if an AI daemon process is running
  async isDaemonActive(processName: string, port: number): Promise<boolean> {
    if (this.isTauri()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        return await invoke<boolean>('is_process_running', { processName });
      } catch {
        // fallback to port probe
      }
    }

    // Port probe fallback
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1000);
      const res = await fetch(`http://127.0.0.1:${port}`, { signal: controller.signal, mode: 'no-cors' });
      clearTimeout(timeoutId);
      return true;
    } catch {
      return false;
    }
  },
};

