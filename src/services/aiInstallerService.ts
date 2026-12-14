/**
 * aiInstallerService.ts
 * 100% automated installation, dependency management, daemon control,
 * and live HTTP streaming verification for local Ollama and ComfyUI.
 */

import { comfyService } from './comfyui';
import { DetectedHardware, AIServiceHealth, InstallationStepState } from '../types/ai';

export const aiInstallerService = {
  isTauri(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  },

  async invokeTauri<T>(cmd: string, args?: Record<string, any>): Promise<T> {
    if (this.isTauri()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<T>(cmd, args);
    }
    throw new Error('Not running inside Tauri native runtime');
  },

  // --------------------------------------------------------------------------
  // 1. Hardware Detection
  // --------------------------------------------------------------------------
  async detectHardware(): Promise<DetectedHardware> {
    if (this.isTauri()) {
      try {
        const res = await this.invokeTauri<any>('detect_hardware');
        return {
          gpuVendor: res.gpuVendor || 'cpu',
          gpuModel: res.gpuModel || 'System GPU',
          vramMb: res.vramMb || 0,
          ramMb: res.ramMb ?? 0,
          availableRamMb: res.availableRamMb ?? 0,
          cpuCores: res.cpuCores || 8,
          os: res.os || 'Windows',
          arch: res.arch || 'x64',
          freeDiskGb: res.freeDiskGb ?? 0,
          cudaSupported: Boolean(res.cudaSupported),
          recommendedProfile: res.recommendedProfile || 'light',
          recommendedSummary: res.recommendedSummary || 'Balanced hardware profile.',
        };
      } catch (e) {
        console.warn('Tauri detect_hardware failed, using browser estimation:', e);
      }
    }

    // Fallback: WebGL + System Navigator heuristics
    let gpuModel = 'DirectX / WebGL GPU';
    let gpuVendor: 'nvidia' | 'amd' | 'intel' | 'cpu' = 'cpu';
    let cudaSupported = false;

    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          const renderer = (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
          if (renderer) {
            gpuModel = renderer;
            if (/nvidia|geforce|rtx|gtx/i.test(renderer)) {
              gpuVendor = 'nvidia';
              cudaSupported = false;
            } else if (/amd|radeon/i.test(renderer)) {
              gpuVendor = 'amd';
            } else if (/intel/i.test(renderer)) {
              gpuVendor = 'intel';
            }
          }
        }
      }
    } catch {}

    const cpuCores = navigator.hardwareConcurrency || 8;
    const deviceMemoryGb = (navigator as any).deviceMemory || 0;
    const totalRamMb = deviceMemoryGb * 1024;
    const vramEstimateMb = 0;

    return {
      gpuVendor,
      gpuModel,
      vramMb: vramEstimateMb,
      ramMb: totalRamMb,
      availableRamMb: 0,
      cpuCores,
      os: navigator.userAgent.includes('Windows') ? 'Windows' : 'Desktop OS',
      arch: 'x64',
      freeDiskGb: 0,
      cudaSupported,
      recommendedProfile: 'light',
      recommendedSummary: cudaSupported
        ? `NVIDIA renderer detected (${gpuModel}); CUDA not verified.`
        : 'Browser estimate only; native hardware and disk capacity not verified.',
    };
  },

  // --------------------------------------------------------------------------
  // 2. Service Status Check
  // --------------------------------------------------------------------------
  async checkServices(): Promise<{ ollama: AIServiceHealth; comfyui: AIServiceHealth }> {
    if (this.isTauri()) {
      try {
        const res = await this.invokeTauri<any>('check_ai_services');
        return {
          ollama: res.ollama,
          comfyui: res.comfyui,
        };
      } catch (e) {
        console.warn('Tauri check_ai_services error, probing HTTP endpoints directly:', e);
      }
    }

    // Direct HTTP probe fallback
    const [ollamaOk, comfyOk] = await Promise.all([
      this.probeEndpoint('http://127.0.0.1:11434/api/tags'),
      this.probeEndpoint('http://127.0.0.1:8188/system_stats'),
    ]);

    let ollamaModels: string[] = [];
    if (ollamaOk) {
      try {
        const res = await fetch('http://127.0.0.1:11434/api/tags');
        if (res.ok) {
          const data = await res.json();
          ollamaModels = (data.models || []).map((m: any) => m.name);
        }
      } catch {}
    }

    return {
      ollama: {
        name: 'ollama',
        installed: ollamaOk || ollamaModels.length > 0,
        installPath: null,
        running: ollamaOk,
        pid: null,
        port: 11434,
        healthOk: ollamaOk,
        statusMessage: ollamaOk ? 'Connected & Healthy' : 'Offline / Waiting to start',
        models: ollamaModels,
        lastChecked: Date.now(),
      },
      comfyui: {
        name: 'comfyui',
        installed: comfyOk,
        installPath: null,
        running: comfyOk,
        pid: null,
        port: 8188,
        healthOk: comfyOk,
        statusMessage: comfyOk ? 'Connected & Healthy' : 'Offline / Waiting to start',
        models: [],
        lastChecked: Date.now(),
      },
    };
  },

  async probeEndpoint(url: string, timeoutMs: number = 1500): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(url, { signal: controller.signal, mode: 'no-cors' });
      clearTimeout(timer);
      return true;
    } catch {
      return false;
    }
  },

  // --------------------------------------------------------------------------
  // 3. Automated Ollama Setup
  // --------------------------------------------------------------------------
  async installOllama(
    onProgress?: (percent: number, message: string, bytesDone?: number, bytesTotal?: number) => void
  ): Promise<boolean> {
    onProgress?.(10, 'Checking existing Ollama installation...');

    // 1. Check if already running or installed
    const services = await this.checkServices();
    if (services.ollama.healthOk) {
      onProgress?.(100, 'Ollama is already running and ready.');
      return true;
    }

    // 2. If running inside Tauri, use native silent installer orchestrator
    if (this.isTauri()) {
      onProgress?.(25, 'Downloading official Ollama installer from ollama.com...');
      try {
        await this.invokeTauri('install_ollama');
        onProgress?.(80, 'Starting Ollama background daemon...');
        await this.startService('ollama');

        // Poll for health check
        for (let i = 0; i < 15; i++) {
          await new Promise((r) => setTimeout(r, 1000));
          const check = await this.checkServices();
          if (check.ollama.healthOk) {
            onProgress?.(100, 'Ollama installed and verified successfully!');
            return true;
          }
        }
      } catch (err: any) {
        console.error('Tauri install_ollama failed:', err);
        throw new Error(`Ollama installation failed: ${err}`);
      }
    }

    // 3. If running in browser mode, try starting existing daemon or wait for local launch
    onProgress?.(50, 'Probing local Ollama service at 127.0.0.1:11434...');
    for (let i = 0; i < 5; i++) {
      const check = await this.checkServices();
      if (check.ollama.healthOk) {
        onProgress?.(100, 'Ollama connected!');
        return true;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }

    throw new Error('Ollama did not respond after setup. Retry from AI Setup.');
  },

  // --------------------------------------------------------------------------
  // 4. Live Model Pull with Real Streaming Progress
  // --------------------------------------------------------------------------
  async pullLanguageModel(
    modelName: string,
    onProgress?: (percent: number, status: string, completedBytes: number, totalBytes: number) => void
  ): Promise<boolean> {
    try {
      const res = await fetch('http://127.0.0.1:11434/api/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName, stream: true }),
      });

      if (!res.ok) {
        throw new Error(`Ollama pull returned status ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('Ollama returned no download stream');

      const decoder = new TextDecoder();
      let buffer = '';
      let succeeded = false;
      const processLine = (line: string) => {
        if (!line.trim()) return;
        const data = JSON.parse(line);
        if (data.error) throw new Error(String(data.error));
        if (data.status === 'success') succeeded = true;
        const completed = Number(data.completed) || 0;
        const total = Number(data.total) || 0;
        onProgress?.(total > 0 ? Math.min(99, Math.round(completed / total * 100)) : 0,
          data.status || 'Downloading...', completed, total);
      };
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) processLine(line);
      }
      processLine(buffer + decoder.decode());
      if (!succeeded) throw new Error('Ollama download ended without confirmation');
      onProgress?.(100, 'Model downloaded successfully', 0, 0);
      return true;
    } catch (e: any) {
      throw new Error(`Ollama model download failed: ${e?.message || e}`);
    }
  },

  // --------------------------------------------------------------------------
  // 5. Test Real Inference with Ollama
  // --------------------------------------------------------------------------
  async testLanguageModel(modelName: string): Promise<{ success: boolean; isLive?: boolean; response: string; latencyMs: number }> {
    const start = Date.now();
    try {
      const res = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          prompt: 'Generate 1 high CTR creative word for a YouTube title:',
          stream: false,
          options: { num_predict: 16 },
          keep_alive: 0,
        }),
        signal: AbortSignal.timeout(120000),
      });

      if (res.ok) {
        const data = await res.json();
        if (typeof data.response !== 'string' || !data.response.trim() || data.error || data.done !== true) throw new Error('Invalid inference response');
        return {
          success: true,
          isLive: true,
          response: data.response.trim(),
          latencyMs: Date.now() - start,
        };
      }
    } catch (e) {
      console.warn('Live inference test error:', e);
    }

    return {
      success: false,
      isLive: false,
      response: 'Ollama offline (install or start daemon to run live inference)',
      latencyMs: Date.now() - start,
    };
  },

  // --------------------------------------------------------------------------
  // 6. Automated ComfyUI Setup (Isolated Python + PyTorch + Hardware Backend)
  // --------------------------------------------------------------------------
  async installComfyUI(
    hardware: DetectedHardware,
    onProgress?: (percent: number, message: string) => void
  ): Promise<boolean> {
    onProgress?.(10, 'Checking ComfyUI isolated runtime environment...');

    const services = await this.checkServices();
    if (services.comfyui.healthOk) {
      onProgress?.(100, 'ComfyUI is already running and ready.');
      return true;
    }

    const isNvidia = hardware.gpuVendor === 'nvidia' && hardware.cudaSupported;
    const accelName = isNvidia
      ? 'NVIDIA CUDA (cu124)'
      : hardware.gpuVendor === 'amd' || hardware.gpuVendor === 'intel'
      ? 'DirectML Acceleration'
      : 'CPU Portable Engine';
    onProgress?.(25, `Preparing isolated Python + ComfyUI (${accelName})...`);

    if (this.isTauri()) {
      try {
        onProgress?.(45, `Installing ComfyUI and ${accelName} dependencies...`);
        await this.invokeTauri('install_comfyui', { gpuVendor: hardware.gpuVendor === 'nvidia' && !hardware.cudaSupported ? 'cpu' : hardware.gpuVendor });
        onProgress?.(75, 'Starting local ComfyUI daemon on 127.0.0.1:8188...');
        await this.startService('comfyui');

        for (let i = 0; i < 15; i++) {
          await new Promise((r) => setTimeout(r, 1000));
          const check = await this.checkServices();
          if (check.comfyui.healthOk) {
            onProgress?.(100, 'ComfyUI runtime started and verified!');
            return true;
          }
        }
      } catch (e: any) {
        console.warn('Tauri install_comfyui notice:', e);
        throw new Error(`ComfyUI setup failed: ${e?.message || e}`);
      }
    }

    throw new Error('ComfyUI installation could not be verified in the native runtime.');
  },

  async pullVisualModel(
    modelName: string = 'v1-5-pruned-emaonly-fp16.safetensors',
    onProgress?: (percent: number, message: string) => void
  ): Promise<boolean> {
    onProgress?.(15, `Checking visual model ${modelName}...`);
    if (this.isTauri()) {
      try {
        onProgress?.(35, `Downloading ${modelName} into isolated ComfyUI checkpoints...`);
        await this.invokeTauri('pull_ai_model', {
          serviceName: 'comfyui',
          modelName,
        });
        onProgress?.(100, `${modelName} ready.`);
        return true;
      } catch (e: any) {
        throw new Error(`Visual model download failed: ${e?.message || e}`);
      }
    }
    throw new Error('Visual model installation requires the native runtime.');
  },

  // --------------------------------------------------------------------------
  // 7. Test Real Image Inference / Health with ComfyUI
  // --------------------------------------------------------------------------
  async testComfyUIInference(modelName: string = 'v1-5-pruned-emaonly-fp16.safetensors'): Promise<{ success: boolean; isLive?: boolean; message: string; latencyMs: number }> {
    const start = Date.now();
    const baseUrl = 'http://127.0.0.1:8188';
    try {
      const connection = await comfyService.checkConnection(baseUrl);
      if (!connection.ok) throw new Error(connection.message);
      if (!connection.models?.includes(modelName)) throw new Error(`Checkpoint unavailable: ${modelName}`);
      const result = await comfyService.generateImage({
        prompt: 'A red circle on a plain white background', negativePrompt: '',
        width: 256, height: 256, steps: 2, cfgScale: 1, seed: 42, model: modelName,
      }, baseUrl, undefined, AbortSignal.timeout(180000));
      const output = await fetch(result.imageUrl, { signal: AbortSignal.timeout(15000) });
      if (!output.ok) throw new Error(`Generated image unavailable (${output.status})`);
      const blob = await output.blob();
      const bitmap = await createImageBitmap(blob);
      try {
        if (bitmap.width !== 256 || bitmap.height !== 256) throw new Error('Unexpected image dimensions');
      } finally { bitmap.close(); }
      return { success: true, isLive: true, message: 'ComfyUI generated and decoded a 256 × 256 test image.', latencyMs: Date.now() - start };
    } catch (error) {
      return { success: false, isLive: false, message: `ComfyUI inference failed: ${error instanceof Error ? error.message : String(error)}`, latencyMs: Date.now() - start };
    }
  },

  // --------------------------------------------------------------------------
  // 8. Background Service Control
  // --------------------------------------------------------------------------
  async startService(name: 'ollama' | 'comfyui'): Promise<void> {
    if (this.isTauri()) {
      await this.invokeTauri('start_ai_service', { serviceName: name });
    }
  },

  async stopService(name: 'ollama' | 'comfyui'): Promise<void> {
    if (this.isTauri()) {
      await this.invokeTauri('stop_ai_service', { serviceName: name });
    }
  },
};

