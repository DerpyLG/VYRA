import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiInstallerService } from '../src/services/aiInstallerService';

describe('AI Installer & Daemon Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('detects hardware architecture and selects appropriate profile', async () => {
    const hw = await aiInstallerService.detectHardware();

    expect(hw).toBeDefined();
    expect(hw.cpuCores).toBeGreaterThan(0);
    expect(hw.ramMb).toBe((Number((navigator as any).deviceMemory) || 0) * 1024);
    expect(['nvidia', 'amd', 'intel', 'cpu']).toContain(hw.gpuVendor);
    expect(['light', 'creator', 'ultra']).toContain(hw.recommendedProfile);
  });

  it('does not invent RAM capacity when browser information is unavailable', async () => {
    vi.spyOn(aiInstallerService, 'isTauri').mockReturnValue(false);
    const hw = await aiInstallerService.detectHardware();
    expect(hw.recommendedProfile).toBe('light');
    expect(hw.availableRamMb).toBe(0);
  });

  it('checks service health status for Ollama and ComfyUI', async () => {
    const services = await aiInstallerService.checkServices();

    expect(services).toHaveProperty('ollama');
    expect(services).toHaveProperty('comfyui');
    expect(services.ollama.port).toBe(11434);
    expect(services.comfyui.port).toBe(8188);
    expect(typeof services.ollama.healthOk).toBe('boolean');
    expect(typeof services.comfyui.healthOk).toBe('boolean');
  });

  it('rejects offline language and image inference', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    expect(await aiInstallerService.testLanguageModel('llama3.2:1b')).toMatchObject({ success: false, isLive: false });
    expect(await aiInstallerService.testComfyUIInference()).toMatchObject({ success: false, isLive: false });
  });

  it('accepts a completed nonempty Ollama response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ response: 'Create', done: true })));
    expect(await aiInstallerService.testLanguageModel('llama3.2:1b')).toMatchObject({ success: true, isLive: true, response: 'Create' });
  });

  it('rejects an empty Ollama response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ response: '', done: true })));
    expect(await aiInstallerService.testLanguageModel('llama3.2:1b')).toMatchObject({ success: false });
  });
});
