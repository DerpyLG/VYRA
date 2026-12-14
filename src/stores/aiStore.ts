import { create } from 'zustand';
import { ComfyUIConfig, OllamaConfig, GenerationResult, GamingThumbnailOptions } from '../types/ai';
import { comfyService, VisualOperationRequest } from '../services/comfyui';
import { ollamaService, ProposedDocumentAction } from '../services/ollama';

interface AIState {
  comfyConfig: ComfyUIConfig;
  comfyModels: string[];
  selectedComfyModel: string;
  ollamaConfig: OllamaConfig;
  generations: GenerationResult[];
  isGenerating: boolean;
  generationProgress: number;
  generationStatusText: string;
  generationError: string | null;
  abortController: AbortController | null;

  // Actions
  setComfyBaseUrl: (url: string) => void;
  setOllamaBaseUrl: (url: string) => void;
  setSelectedComfyModel: (model: string) => void;
  checkAllConnections: () => Promise<void>;
  generateImage: (prompt: string, width: number, height: number, negativePrompt?: string) => Promise<GenerationResult | null>;
  runVisualOperation: (req: VisualOperationRequest) => Promise<GenerationResult | null>;
  cancelGeneration: () => Promise<void>;
  generateGamingThumbnail: (options: GamingThumbnailOptions) => Promise<{ result: GenerationResult; headline?: string } | null>;
  generateTextCopy: (prompt: string) => Promise<string>;
  analyzeImage: (imageDataUrl: string, prompt: string) => Promise<string>;
  proposeDesignActions: (
    instruction: string,
    docContext: { width: number; height: number; backgroundColor: string; layerCount: number }
  ) => Promise<{ explanation: string; actions: ProposedDocumentAction[] }>;
}

export const useAIStore = create<AIState>((set, get) => ({
  comfyConfig: {
    baseUrl: 'http://127.0.0.1:8188',
    connected: false,
    isSimulated: true,
    lastChecked: null,
    errorMessage: null,
  },
  comfyModels: [],
  selectedComfyModel: '',
  ollamaConfig: {
    baseUrl: 'http://127.0.0.1:11434',
    connected: false,
    models: [],
    selectedModel: 'llama3.2:1b',
    isSimulated: true,
    lastChecked: null,
    errorMessage: null,
  },
  generations: [],
  isGenerating: false,
  generationProgress: 0,
  generationStatusText: '',
  generationError: null,
  abortController: null,

  setComfyBaseUrl: (url) => {
    set((state) => ({ comfyConfig: { ...state.comfyConfig, baseUrl: url } }));
    get().checkAllConnections();
  },

  setOllamaBaseUrl: (url) => {
    set((state) => ({ ollamaConfig: { ...state.ollamaConfig, baseUrl: url } }));
    get().checkAllConnections();
  },

  setSelectedComfyModel: (model) => set({ selectedComfyModel: model }),

  checkAllConnections: async () => {
    const { comfyConfig, ollamaConfig, selectedComfyModel } = get();

    const comfyRes = await comfyService.checkConnection(comfyConfig.baseUrl);
    const models = comfyRes.models || [];
    set((state) => ({
      comfyModels: models,
      selectedComfyModel: selectedComfyModel || models[0] || '',
      comfyConfig: {
        ...state.comfyConfig,
        connected: comfyRes.ok,
        isSimulated: !comfyRes.ok,
        lastChecked: Date.now(),
        errorMessage: comfyRes.ok ? null : comfyRes.message,
      },
    }));

    const ollamaRes = await ollamaService.checkConnection(ollamaConfig.baseUrl);
    set((state) => ({
      ollamaConfig: {
        ...state.ollamaConfig,
        connected: ollamaRes.ok,
        models: ollamaRes.models,
        selectedModel: ollamaRes.models.includes(state.ollamaConfig.selectedModel)
          ? state.ollamaConfig.selectedModel
          : ollamaRes.models[0] || 'llama3.2:1b',
        isSimulated: !ollamaRes.ok,
        lastChecked: Date.now(),
        errorMessage: ollamaRes.ok ? null : ollamaRes.message,
      },
    }));
  },

  generateImage: async (prompt, width, height, negativePrompt = '') => {
    const controller = new AbortController();
    set({
      isGenerating: true,
      generationProgress: 5,
      generationStatusText: 'Starting generation...',
      generationError: null,
      abortController: controller,
    });
    try {
      const { comfyConfig, selectedComfyModel } = get();
      const res = await comfyService.generateImage(
        {
          prompt,
          negativePrompt,
          width,
          height,
          steps: 20,
          cfgScale: 7.5,
          seed: -1,
          model: selectedComfyModel || 'v1-5-pruned-emaonly-fp16.safetensors',
        },
        comfyConfig.baseUrl,
        (percent, status) => {
          set({ generationProgress: percent, generationStatusText: status });
        },
        controller.signal
      );

      set((state) => ({
        generations: [res, ...state.generations],
        isGenerating: false,
        generationProgress: 100,
        generationStatusText: 'Completed',
        abortController: null,
      }));
      return res;
    } catch (e: any) {
      set({
        isGenerating: false,
        generationError: e.message || 'Generation failed',
        generationStatusText: 'Failed: ' + e.message,
        abortController: null,
      });
      return null;
    }
  },

  runVisualOperation: async (req) => {
    const controller = new AbortController();
    set({
      isGenerating: true,
      generationProgress: 5,
      generationStatusText: `Running ${req.operation}...`,
      generationError: null,
      abortController: controller,
    });
    try {
      const { comfyConfig, selectedComfyModel } = get();
      const res = await comfyService.runVisualOperation(
        { ...req, model: req.model || selectedComfyModel },
        comfyConfig.baseUrl,
        (percent, status) => set({ generationProgress: percent, generationStatusText: status }),
        controller.signal
      );

      set((state) => ({
        generations: [res, ...state.generations],
        isGenerating: false,
        generationProgress: 100,
        generationStatusText: 'Completed',
        abortController: null,
      }));
      return res;
    } catch (e: any) {
      set({
        isGenerating: false,
        generationError: e.message || 'Operation failed',
        generationStatusText: e.message || 'Operation failed',
        abortController: null,
      });
      return null;
    }
  },

  cancelGeneration: async () => {
    const { abortController, comfyConfig } = get();
    abortController?.abort();
    await comfyService.interruptGeneration(comfyConfig.baseUrl);
    set({
      isGenerating: false,
      generationProgress: 0,
      generationStatusText: 'Cancelled',
      abortController: null,
    });
  },

  generateGamingThumbnail: async (options) => {
    const { prompt, negativePrompt } = comfyService.buildGamingPrompt(options);
    const width = options.aspectRatio === '9:16' ? 1080 : options.aspectRatio === '1:1' ? 1080 : 1280;
    const height = options.aspectRatio === '9:16' ? 1920 : options.aspectRatio === '1:1' ? 1080 : 720;

    const result = await get().generateImage(prompt, width, height, negativePrompt);
    if (!result) return null;

    return {
      result,
      headline: options.includeHeadlinePlaceholder ? options.headlineText || 'TOP SECRET' : undefined,
    };
  },

  generateTextCopy: async (prompt) => {
    const { ollamaConfig } = get();
    return await ollamaService.generateText(prompt, ollamaConfig.selectedModel, ollamaConfig.baseUrl);
  },

  analyzeImage: async (imageDataUrl, prompt) => {
    const { ollamaConfig } = get();
    return await ollamaService.analyzeImage(imageDataUrl, prompt, ollamaConfig.selectedModel, ollamaConfig.baseUrl);
  },

  proposeDesignActions: async (instruction, docContext) => {
    const { ollamaConfig } = get();
    return await ollamaService.proposeDocumentActions(instruction, docContext, ollamaConfig.selectedModel, ollamaConfig.baseUrl);
  },
}));
