import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { aiInstallerService } from '../src/services/aiInstallerService';
import { useAIStore } from '../src/stores/aiStore';
import { useAISetupStore } from '../src/stores/aiSetupStore';

describe('AI Setup Store & Pipeline Orchestrator', () => {
  afterEach(() => vi.restoreAllMocks());
  beforeEach(() => {
    localStorage.clear();
    useAISetupStore.setState({
      isOpen: false,
      currentStep: 'hardware',
      selectedProfile: 'creator',
      hardware: null,
      services: null,
      isFirstRunDismissed: false,
      overallProgress: 0,
      currentActiveStepId: null,
    });
  });

  it('initializes wizard and executes hardware detection', async () => {
    const store = useAISetupStore.getState();
    store.openWizard();

    expect(useAISetupStore.getState().isOpen).toBe(true);
    expect(useAISetupStore.getState().currentStep).toBe('hardware');

    await useAISetupStore.getState().initHardwareCheck();
    expect(useAISetupStore.getState().hardware).toBeDefined();
    expect(useAISetupStore.getState().services).toBeDefined();
  });

  it('selects profiles and maintains recommended setting', () => {
    const store = useAISetupStore.getState();
    store.selectProfile('ultra');
    expect(useAISetupStore.getState().selectedProfile).toBe('ultra');

    store.selectProfile('creator');
    expect(useAISetupStore.getState().selectedProfile).toBe('creator');
  });

  it('transitions through installation pipeline to completion', async () => {
    vi.spyOn(aiInstallerService, 'installOllama').mockResolvedValue(true);
    vi.spyOn(aiInstallerService, 'installComfyUI').mockResolvedValue(true);
    vi.spyOn(aiInstallerService, 'pullLanguageModel').mockResolvedValue(true);
    vi.spyOn(aiInstallerService, 'pullVisualModel').mockResolvedValue(true);
    vi.spyOn(aiInstallerService, 'startService').mockResolvedValue(undefined);
    vi.spyOn(aiInstallerService, 'testLanguageModel').mockResolvedValue({ success: true, isLive: true, response: 'Test', latencyMs: 1 });
    vi.spyOn(aiInstallerService, 'testComfyUIInference').mockResolvedValue({ success: true, isLive: true, message: 'Test image', latencyMs: 1 });
    const health = (name: 'ollama' | 'comfyui', port: number) => ({ name, port, installed: true, installPath: null, running: true, pid: null, healthOk: true, statusMessage: 'Test', models: [], lastChecked: 0 });
    vi.spyOn(aiInstallerService, 'checkServices').mockResolvedValue({ ollama: health('ollama', 11434), comfyui: health('comfyui', 8188) });
    vi.spyOn(useAIStore.getState(), 'checkAllConnections').mockResolvedValue(undefined);
    const store = useAISetupStore.getState();
    await store.startInstallation();

    const state = useAISetupStore.getState();
    expect(state.currentStep).toBe('complete');
    expect(state.overallProgress).toBe(100);
    expect(state.steps.install_ollama.status).toBe('success');
    expect(state.steps.install_comfyui.status).toBe('success');
    expect(state.steps.verify_ollama.status).toBe('success');
    expect(state.steps.verify_comfyui.status).toBe('success');
  }, 15000);

  it('does not complete when Ollama installation fails', async () => {
    vi.spyOn(aiInstallerService, 'installOllama').mockRejectedValue(new Error('offline'));
    const comfy = vi.spyOn(aiInstallerService, 'installComfyUI');
    await useAISetupStore.getState().startInstallation();
    const state = useAISetupStore.getState();
    expect(state.currentStep).not.toBe('complete');
    expect(state.steps.install_ollama.status).toBe('error');
    expect(comfy).not.toHaveBeenCalled();
  });

  it('completes setup and persists dismissal state to localStorage', () => {
    const store = useAISetupStore.getState();
    store.completeSetup();

    expect(useAISetupStore.getState().isFirstRunDismissed).toBe(true);
    expect(useAISetupStore.getState().isOpen).toBe(false);
    expect(localStorage.getItem('vyra_first_run_complete')).toBe('true');
  });
});
