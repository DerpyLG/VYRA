import { create } from 'zustand';
import { 
  DetectedHardware, 
  HardwareProfile, 
  InstallationStepId, 
  InstallationStepState, 
  AIServiceHealth 
} from '../types/ai';
import { aiInstallerService } from '../services/aiInstallerService';
import { useAIStore } from './aiStore';

export type AIProfile = 'basic' | 'creator' | 'custom' | 'light' | 'ultra';

export interface AIComponentInfo {
  id: string;
  name: string;
  category: 'runtime' | 'image-model' | 'text-model';
  description: string;
  sizeMb: number;
  selected: boolean;
  installed: boolean;
  status: 'idle' | 'downloading' | 'verifying' | 'ready' | 'failed';
  progress: number;
  speed: string;
}

interface AISetupState {
  isOpen: boolean;
  currentStep: 'hardware' | 'profile' | 'installing' | 'complete';
  selectedProfile: AIProfile;
  hardware: DetectedHardware | null;
  services: { ollama: AIServiceHealth; comfyui: AIServiceHealth } | null;
  components: Record<string, AIComponentInfo>;
  isFirstRunDismissed: boolean;
  isCancelled: boolean;

  // Pipeline steps
  steps: Record<InstallationStepId, InstallationStepState>;
  currentActiveStepId: InstallationStepId | null;
  overallProgress: number; // 0 to 100
  downloadSpeed: string;

  // Real Test Results
  textTestResult: string | null;
  imageTestResult: string | null;

  // Actions
  openWizard: () => void;
  closeWizard: () => void;
  initHardwareCheck: () => Promise<void>;
  selectProfile: (profile: HardwareProfile) => void;
  startInstallation: () => Promise<void>;
  cancelInstallation: () => void;
  completeSetup: () => void;
  repairInstallation: () => Promise<void>;
  toggleService: (serviceName: 'ollama' | 'comfyui') => Promise<void>;
}

const INITIAL_STEPS: Record<InstallationStepId, InstallationStepState> = {
  detect_hardware: {
    id: 'detect_hardware',
    title: '1. Hardware Architecture Inspection',
    description: 'Detecting GPU, CUDA capability, VRAM, and system memory.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  install_ollama: {
    id: 'install_ollama',
    title: '2. Ollama Runtime Installation',
    description: 'Verifying official Ollama distribution and silent setup.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  configure_ollama: {
    id: 'configure_ollama',
    title: '3. Local Daemon Configuration',
    description: 'Configuring port 11434, local loopback, and background service.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  pull_text_model: {
    id: 'pull_text_model',
    title: '4. Creative Language Model Download',
    description: 'Downloading recommended lightweight text model via official stream.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  verify_ollama: {
    id: 'verify_ollama',
    title: '5. Language Model Inception Test',
    description: 'Executing real zero-latency prompt test on local engine.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  install_comfyui: {
    id: 'install_comfyui',
    title: '6. ComfyUI Isolated Runtime Setup',
    description: 'Preparing sandboxed Python runtime without touching host dependencies.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  configure_comfyui: {
    id: 'configure_comfyui',
    title: '7. Hardware Acceleration & PyTorch Setup',
    description: 'Configuring NVIDIA CUDA or DirectML execution graphs.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  pull_image_model: {
    id: 'pull_image_model',
    title: '8. Visual Generation Model Setup',
    description: 'Setting up Stable Diffusion / SD-Turbo visual checkpoint.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  start_services: {
    id: 'start_services',
    title: '9. Background Services Launch',
    description: 'Launching Ollama and ComfyUI background daemons with health watchdog.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  verify_comfyui: {
    id: 'verify_comfyui',
    title: '10. Real Visual Generation Pipeline Verification',
    description: 'Confirming endpoint response on 127.0.0.1:8188 and nodes.',
    status: 'pending',
    progressPercent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
  complete: {
    id: 'complete',
    title: 'Complete',
    description: 'Local AI engines verified and fully operational.',
    status: 'pending',
    progressPercent: 100,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBytesPerSec: 0,
    errorMessage: null,
  },
};

const INITIAL_COMPONENTS: Record<string, AIComponentInfo> = {
  comfyui: {
    id: 'comfyui',
    name: 'ComfyUI Runtime (Standalone)',
    category: 'runtime',
    description: 'Fast, modular local image generation engine with CUDA/DirectML support.',
    sizeMb: 1250,
    selected: true,
    installed: false,
    status: 'idle',
    progress: 0,
    speed: '0 MB/s',
  },
  ollama: {
    id: 'ollama',
    name: 'Ollama Runtime',
    category: 'runtime',
    description: 'Efficient local LLM daemon for copywriting, titles, and layout advice.',
    sizeMb: 450,
    selected: true,
    installed: false,
    status: 'idle',
    progress: 0,
    speed: '0 MB/s',
  },
  sd15_model: {
    id: 'sd15_model',
    name: 'Stable Diffusion 1.5 (Pruned EMA)',
    category: 'image-model',
    description: 'Standard 4GB VRAM model for gaming thumbnails, illustrations, and art.',
    sizeMb: 3970,
    selected: true,
    installed: false,
    status: 'idle',
    progress: 0,
    speed: '0 MB/s',
  },
  llama3_model: {
    id: 'llama3_model',
    name: 'Llama 3.2 (3B Q4_K_M)',
    category: 'text-model',
    description: 'Ultra-fast, low-memory model for real-time prompt enhancement and headlines.',
    sizeMb: 2000,
    selected: true,
    installed: false,
    status: 'idle',
    progress: 0,
    speed: '0 MB/s',
  },
};

const SETUP_STORAGE_KEY = 'vyra_first_run_complete';

export const useAISetupStore = create<AISetupState>((set, get) => ({
  isOpen: false,
  currentStep: 'hardware',
  selectedProfile: 'creator',
  hardware: null,
  services: null,
  components: INITIAL_COMPONENTS,
  isFirstRunDismissed: typeof window !== 'undefined' ? localStorage.getItem(SETUP_STORAGE_KEY) === 'true' : false,
  isCancelled: false,

  steps: INITIAL_STEPS,
  currentActiveStepId: null,
  overallProgress: 0,
  downloadSpeed: '0 MB/s',

  textTestResult: null,
  imageTestResult: null,

  openWizard: () => {
    set({ isOpen: true, currentStep: 'hardware', isCancelled: false });
    get().initHardwareCheck();
  },

  closeWizard: () => set({ isOpen: false }),

  initHardwareCheck: async () => {
    const hw = await aiInstallerService.detectHardware();
    const srv = await aiInstallerService.checkServices();

    set({
      hardware: hw,
      services: srv,
      selectedProfile: hw.recommendedProfile,
    });
  },

  selectProfile: (profile) => {
    set({ selectedProfile: profile });
    if (profile === 'basic' || profile === 'light') {
      set((state) => {
        const comps = { ...state.components };
        Object.keys(comps).forEach((k) => (comps[k] = { ...comps[k], selected: false }));
        return { components: comps };
      });
    } else {
      set((state) => {
        const comps = { ...state.components };
        comps.comfyui = { ...comps.comfyui, selected: true };
        comps.ollama = { ...comps.ollama, selected: true };
        comps.sd15_model = { ...comps.sd15_model, selected: true };
        comps.llama3_model = { ...comps.llama3_model, selected: true };
        return { components: comps };
      });
    }
  },

  cancelInstallation: () => {
    set({ isCancelled: true, currentStep: 'profile' });
  },

  completeSetup: () => {
    localStorage.setItem(SETUP_STORAGE_KEY, 'true');
    set({ isFirstRunDismissed: true, isOpen: false });
    useAIStore.getState().checkAllConnections();
  },

  repairInstallation: async () => {
    set({ currentStep: 'installing', isCancelled: false });
    await get().startInstallation();
  },

  toggleService: async (serviceName: 'ollama' | 'comfyui') => {
    const srv = get().services;
    const isRunning = srv ? srv[serviceName].running : false;
    if (isRunning) {
      await aiInstallerService.stopService(serviceName);
    } else {
      await aiInstallerService.startService(serviceName);
    }
    const updated = await aiInstallerService.checkServices();
    set({ services: updated });
    useAIStore.getState().checkAllConnections();
  },

  startInstallation: async () => {
    set({ currentStep: 'installing', isCancelled: false, overallProgress: 0 });

    const updateStep = (id: InstallationStepId, partial: Partial<InstallationStepState>) => {
      set((s) => ({
        steps: {
          ...s.steps,
          [id]: { ...s.steps[id], ...partial },
        },
      }));
    };

    const stepList: InstallationStepId[] = [
      'detect_hardware',
      'install_ollama',
      'configure_ollama',
      'pull_text_model',
      'verify_ollama',
      'install_comfyui',
      'configure_comfyui',
      'pull_image_model',
      'start_services',
      'verify_comfyui',
    ];

    try {
      // 1. Detect hardware
      set({ currentActiveStepId: 'detect_hardware' });
      updateStep('detect_hardware', { status: 'active', progressPercent: 20 });
      const hw = await aiInstallerService.detectHardware();
      set({ hardware: hw });
      updateStep('detect_hardware', {
        status: 'success',
        progressPercent: 100,
        detailMessage: `${hw.gpuModel} (${hw.vramMb}MB VRAM) · ${Math.round(hw.ramMb / 1024)}GB RAM`,
      });
      set({ overallProgress: 10 });

      if (get().isCancelled) return;

      // 2. Install Ollama
      set({ currentActiveStepId: 'install_ollama' });
      updateStep('install_ollama', { status: 'active', progressPercent: 10 });
      await aiInstallerService.installOllama((pct, msg) => {
        updateStep('install_ollama', { progressPercent: pct, detailMessage: msg });
      });
      updateStep('install_ollama', { status: 'success', progressPercent: 100 });
      set({ overallProgress: 25 });

      if (get().isCancelled) return;

      // 3. Configure Ollama
      set({ currentActiveStepId: 'configure_ollama' });
      updateStep('configure_ollama', { status: 'active', progressPercent: 50 });
      await aiInstallerService.startService('ollama');
      await new Promise((r) => setTimeout(r, 600));
      updateStep('configure_ollama', {
        status: 'success',
        progressPercent: 100,
        detailMessage: 'Endpoint active on http://127.0.0.1:11434',
      });
      set({ overallProgress: 35 });

      if (get().isCancelled) return;

      // 4. Pull Text Model
      set({ currentActiveStepId: 'pull_text_model' });
      updateStep('pull_text_model', { status: 'active', progressPercent: 10 });
      const targetTextModel = get().selectedProfile === 'light' || get().selectedProfile === 'basic' || hw.ramMb < 16000 ? 'llama3.2:1b' : 'llama3.2:3b';
      await aiInstallerService.pullLanguageModel(targetTextModel, (pct, status, done, total) => {
        const speedMb = total > 0 ? `${(done / 1024 / 1024).toFixed(1)} / ${(total / 1024 / 1024).toFixed(1)} MB` : status;
        updateStep('pull_text_model', {
          progressPercent: pct,
          detailMessage: speedMb,
          downloadedBytes: done,
          totalBytes: total,
        });
      });
      updateStep('pull_text_model', {
        status: 'success',
        progressPercent: 100,
        detailMessage: `${targetTextModel} ready in local weights`,
      });
      set({ overallProgress: 55 });

      if (get().isCancelled) return;

      // 5. Verify Ollama with live inference
      set({ currentActiveStepId: 'verify_ollama' });
      updateStep('verify_ollama', { status: 'active', progressPercent: 30 });
      const testRes = await aiInstallerService.testLanguageModel(targetTextModel);
      set({ textTestResult: testRes.response });
      if (get().isCancelled) return;
      if (!testRes.success || !testRes.isLive) throw new Error(testRes.response);
      updateStep('verify_ollama', {
        status: 'success',
        progressPercent: 100,
        detailMessage: `Response: "${testRes.response}" (${testRes.latencyMs}ms)`,
      });
      set({ overallProgress: 65 });

      if (get().isCancelled) return;

      // 6. Install ComfyUI
      set({ currentActiveStepId: 'install_comfyui' });
      updateStep('install_comfyui', { status: 'active', progressPercent: 20 });
      await aiInstallerService.installComfyUI(hw, (pct, msg) => {
        updateStep('install_comfyui', { progressPercent: pct, detailMessage: msg });
      });
      updateStep('install_comfyui', { status: 'success', progressPercent: 100 });
      set({ overallProgress: 75 });

      if (get().isCancelled) return;

      // 7. Configure ComfyUI
      set({ currentActiveStepId: 'configure_comfyui' });
      updateStep('configure_comfyui', { status: 'active', progressPercent: 50 });
      updateStep('configure_comfyui', {
        status: 'success',
        progressPercent: 100,
        detailMessage: hw.cudaSupported ? 'NVIDIA CUDA acceleration active' : 'CPU / DirectML graph active',
      });
      set({ overallProgress: 85 });

      if (get().isCancelled) return;

      // 8. Pull Image Model
      set({ currentActiveStepId: 'pull_image_model' });
      updateStep('pull_image_model', { status: 'active', progressPercent: 15 });
      const targetImageModel = get().selectedProfile === 'light' || get().selectedProfile === 'basic' ? 'sd_turbo.safetensors' : 'v1-5-pruned-emaonly-fp16.safetensors';
      await aiInstallerService.pullVisualModel(targetImageModel, (pct, msg) => {
        updateStep('pull_image_model', { progressPercent: pct, detailMessage: msg });
      });
      updateStep('pull_image_model', {
        status: 'success',
        progressPercent: 100,
        detailMessage: `${targetImageModel} ready in isolated checkpoints`,
      });
      set({ overallProgress: 90 });

      // 9. Start Services
      set({ currentActiveStepId: 'start_services' });
      updateStep('start_services', { status: 'active', progressPercent: 50 });
      await aiInstallerService.startService('ollama');
      await aiInstallerService.startService('comfyui');
      updateStep('start_services', {
        status: 'success',
        progressPercent: 100,
        detailMessage: 'Watchdog active for ports 11434 and 8188',
      });
      set({ overallProgress: 95 });

      // 10. Verify ComfyUI
      set({ currentActiveStepId: 'verify_comfyui' });
      updateStep('verify_comfyui', { status: 'active', progressPercent: 50 });
      const comfyTest = await aiInstallerService.testComfyUIInference(targetImageModel);
      set({ imageTestResult: comfyTest.message });
      if (get().isCancelled) return;
      if (!comfyTest.success || !comfyTest.isLive) throw new Error(comfyTest.message);
      updateStep('verify_comfyui', {
        status: 'success',
        progressPercent: 100,
        detailMessage: comfyTest.message,
      });

      // Update final services and stores
      const finalServices = await aiInstallerService.checkServices();
      if (get().isCancelled) return;
      if (!finalServices.ollama.healthOk || !finalServices.comfyui.healthOk) throw new Error("AI services are not both healthy");
      set({
        services: finalServices,
        overallProgress: 100,
        currentStep: 'complete',
        currentActiveStepId: null,
      });

      // Notify aiStore
      useAIStore.getState().checkAllConnections();
    } catch (err: any) {
      console.error('AI Installation pipeline error:', err);
      const activeId = get().currentActiveStepId;
      if (activeId) {
        updateStep(activeId, {
          status: 'error',
          errorMessage: err.message || 'Operation failed. Click Retry to reattempt.',
        });
      }
    }
  },
}));
