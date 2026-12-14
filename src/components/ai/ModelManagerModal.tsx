import React, { useEffect, useState } from 'react';
import { 
  X, 
  Cpu, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  HardDrive, 
  Server, 
  Zap,
  Sparkles,
  Power,
  RotateCcw,
  Download,
  Terminal
} from 'lucide-react';
import { useAIStore } from '../../stores/aiStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { aiInstallerService } from '../../services/aiInstallerService';

interface ModelManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModelManagerModal: React.FC<ModelManagerModalProps> = ({ isOpen, onClose }) => {
  const { 
    comfyConfig, 
    ollamaConfig, 
    checkAllConnections 
  } = useAIStore();
  const { openWizard, hardware, services, toggleService } = useAISetupStore();

  const [isChecking, setIsChecking] = useState(false);
  const [pullingModel, setPullingModel] = useState<string | null>(null);
  const [pullProgress, setPullProgress] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      handleRefresh();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRefresh = async () => {
    setIsChecking(true);
    await checkAllConnections();
    await useAISetupStore.getState().initHardwareCheck();
    setIsChecking(false);
  };

  const handleQuickPull = async (modelName: string) => {
    setPullingModel(modelName);
    setPullProgress('Starting download...');
    try {
      await aiInstallerService.pullLanguageModel(modelName, (pct, status) => {
        setPullProgress(`${pct}% - ${status}`);
      });
      await handleRefresh();
    } catch (err: any) {
      setPullProgress(`Error: ${err.message}`);
    } finally {
      setTimeout(() => {
        setPullingModel(null);
        setPullProgress('');
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-vyra-card border border-vyra-border rounded-3xl w-full max-w-xl p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-xl text-vyra-muted hover:text-white hover:bg-vyra-elevated"
        >
          <X size={18} />
        </button>

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-vyra-accent/10 border border-vyra-accent/30 text-vyra-lavender">
              <Cpu size={22} />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Local AI Engine Manager</h2>
              <p className="text-xs text-vyra-dim">Zero external tools · 100% automated local background daemons</p>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isChecking}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-vyra-elevated hover:bg-vyra-subtle text-vyra-text hover:text-white text-xs rounded-xl border border-vyra-border transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={isChecking ? 'animate-spin' : ''} />
            <span>Watchdog Status</span>
          </button>
        </div>

        {/* Hardware Status Header */}
        <div className="p-3.5 bg-vyra-elevated rounded-2xl border border-vyra-border mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Zap size={18} />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">{hardware?.gpuModel || 'Host System GPU'}</h3>
              <p className="text-[11px] text-vyra-dim">
                {hardware?.cudaSupported ? `CUDA Acceleration Active (${hardware.vramMb}MB VRAM)` : 'Standard Acceleration Mode'}
              </p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
            {hardware?.recommendedProfile?.toUpperCase() || 'READY'}
          </span>
        </div>

        {/* Service 1: Ollama */}
        <div className="p-4 bg-vyra-elevated/70 rounded-2xl border border-vyra-border mb-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-yellow-400" />
              <h3 className="text-xs font-bold text-white">Ollama (Creative LLM Engine)</h3>
            </div>
            <div className="flex items-center gap-2">
              {ollamaConfig.connected ? (
                <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <CheckCircle2 size={12} />
                  <span>Port 11434 Active ({ollamaConfig.models.length} models)</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                  <AlertCircle size={12} />
                  <span>Stopped / Offline</span>
                </span>
              )}
              <button
                onClick={() => toggleService('ollama')}
                title="Toggle Ollama Daemon"
                className="p-1.5 rounded-lg bg-vyra-card hover:bg-vyra-card/80 text-vyra-dim hover:text-white transition-colors"
              >
                <Power size={13} className={ollamaConfig.connected ? 'text-emerald-400' : 'text-vyra-dim'} />
              </button>
            </div>
          </div>

          <p className="text-[11px] text-vyra-dim mb-3">
            Provides zero-latency copywriting, high-CTR YouTube title generation, and creative prompts.
          </p>

          {/* Quick Model Actions */}
          <div className="pt-2 border-t border-vyra-border/60 flex items-center justify-between">
            <span className="text-[10px] text-vyra-dim">Installed: {ollamaConfig.models.join(', ') || 'No models loaded'}</span>
            <div className="flex gap-1.5">
              {['llama3.2:1b', 'llama3.2:3b'].map((m) => (
                <button
                  key={m}
                  disabled={pullingModel === m || !ollamaConfig.connected}
                  onClick={() => handleQuickPull(m)}
                  className="px-2 py-1 bg-vyra-card hover:bg-vyra-subtle rounded-lg text-[10px] font-mono text-vyra-dim hover:text-white transition-colors border border-vyra-border flex items-center gap-1 disabled:opacity-40"
                >
                  <Download size={10} />
                  <span>{m}</span>
                </button>
              ))}
            </div>
          </div>
          {pullingModel && (
            <p className="text-[10px] font-mono text-vyra-lavender mt-2 animate-pulse">{pullProgress}</p>
          )}
        </div>

        {/* Service 2: ComfyUI */}
        <div className="p-4 bg-vyra-elevated/70 rounded-2xl border border-vyra-border mb-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Server size={16} className="text-vyra-lavender" />
              <h3 className="text-xs font-bold text-white">ComfyUI (Visual Generation Engine)</h3>
            </div>
            <div className="flex items-center gap-2">
              {comfyConfig.connected ? (
                <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <CheckCircle2 size={12} />
                  <span>Port 8188 Active</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                  <AlertCircle size={12} />
                  <span>Stopped / Offline</span>
                </span>
              )}
              <button
                onClick={() => toggleService('comfyui')}
                title="Toggle ComfyUI Daemon"
                className="p-1.5 rounded-lg bg-vyra-card hover:bg-vyra-card/80 text-vyra-dim hover:text-white transition-colors"
              >
                <Power size={13} className={comfyConfig.connected ? 'text-emerald-400' : 'text-vyra-dim'} />
              </button>
            </div>
          </div>

          <p className="text-[11px] text-vyra-dim">
            Sandboxed local generative engine for text-to-image synthesis, gaming thumbnails, and AI photo editing.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2.5">
          <button
            onClick={() => {
              onClose();
              openWizard();
            }}
            className="flex-1 py-3 bg-gradient-to-r from-vyra-accent to-purple-600 hover:from-vyra-accentHover hover:to-purple-700 text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-vyra-accent/20"
          >
            <Sparkles size={16} />
            <span>Launch Automated AI Setup / Repair</span>
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-vyra-elevated hover:bg-vyra-subtle text-white rounded-2xl text-xs font-bold transition-colors border border-vyra-border"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
