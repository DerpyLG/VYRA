export type HardwareVendor = 'nvidia' | 'amd' | 'intel' | 'cpu';
export type HardwareProfile = 'light' | 'creator' | 'ultra' | 'basic' | 'custom';
export type AIProfile = HardwareProfile;

export interface DetectedHardware {
  gpuVendor: HardwareVendor;
  gpuModel: string;
  vramMb: number;
  ramMb: number;
  availableRamMb: number;
  cpuCores: number;
  os: string;
  arch: string;
  freeDiskGb: number;
  cudaSupported: boolean;
  recommendedProfile: HardwareProfile;
  recommendedSummary: string;
}

export type InstallationStepId =
  | 'detect_hardware'
  | 'install_ollama'
  | 'configure_ollama'
  | 'pull_text_model'
  | 'verify_ollama'
  | 'install_comfyui'
  | 'configure_comfyui'
  | 'pull_image_model'
  | 'start_services'
  | 'verify_comfyui'
  | 'complete';

export type StepStatus = 'pending' | 'active' | 'success' | 'error' | 'skipped';

export interface InstallationStepState {
  id: InstallationStepId;
  title: string;
  description: string;
  status: StepStatus;
  progressPercent: number; // 0 to 100 real
  downloadedBytes: number;
  totalBytes: number;
  speedBytesPerSec: number;
  errorMessage: string | null;
  detailMessage?: string;
}

export interface AIServiceHealth {
  name: 'ollama' | 'comfyui';
  installed: boolean;
  installPath: string | null;
  running: boolean;
  pid: number | null;
  port: number;
  healthOk: boolean;
  statusMessage: string;
  models: string[];
  lastChecked: number | null;
  vramUsageMb?: number;
}

export interface ComfyUIConfig {
  baseUrl: string;
  connected: boolean;
  isSimulated: boolean;
  lastChecked: number | null;
  errorMessage: string | null;
  pid?: number | null;
  activeModel?: string;
}

export interface OllamaConfig {
  baseUrl: string;
  connected: boolean;
  models: string[];
  selectedModel: string;
  isSimulated: boolean;
  lastChecked: number | null;
  errorMessage: string | null;
  pid?: number | null;
}

export interface GenerationRequest {
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
  seed: number;
  model: string;
}

export interface GenerationResult {
  id: string;
  imageUrl: string;
  prompt: string;
  createdAt: number;
  width: number;
  height: number;
  isSimulated?: boolean;
}

export type GamingMood = 
  | 'horror' 
  | 'cinematic' 
  | 'cyberpunk' 
  | 'fantasy' 
  | 'military' 
  | 'humorous' 
  | 'anime';

export interface GamingThumbnailOptions {
  gameTitle: string;
  subject: string;
  mood: GamingMood;
  composition: 'subject_right' | 'subject_left' | 'subject_center';
  lighting: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  includeHeadlinePlaceholder: boolean;
  headlineText: string;
}
