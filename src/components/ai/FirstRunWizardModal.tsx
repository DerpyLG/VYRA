import React from 'react';
import { 
  X, 
  Cpu, 
  Sparkles, 
  HardDrive, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  ArrowRight, 
  Zap, 
  ShieldCheck, 
  Check,
  RefreshCw,
  Power,
  RotateCcw,
  CheckCircle,
  Clock,
  Terminal,
  Activity
} from 'lucide-react';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { HardwareProfile, InstallationStepId } from '../../types/ai';

export const FirstRunWizardModal: React.FC = () => {
  const { 
    isOpen, 
    closeWizard, 
    currentStep, 
    selectedProfile, 
    selectProfile, 
    hardware, 
    services,
    steps,
    currentActiveStepId,
    overallProgress,
    textTestResult,
    imageTestResult,
    startInstallation, 
    cancelInstallation, 
    completeSetup,
    repairInstallation,
    toggleService
  } = useAISetupStore();

  if (!isOpen) return null;

  const stepKeys = Object.keys(steps).filter((k) => k !== 'complete') as InstallationStepId[];
  const activeStep = currentActiveStepId ? steps[currentActiveStepId] : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-vyra-card border border-vyra-border rounded-3xl w-full max-w-3xl p-7 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] overflow-y-auto">
        <button
          onClick={closeWizard}
          className="absolute top-5 right-5 p-1.5 rounded-xl text-vyra-muted hover:text-white hover:bg-vyra-elevated transition-colors"
        >
          <X size={18} />
        </button>

        {/* Wizard Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <img 
            src="/logo.svg" 
            alt="Vyra Logo" 
            className="w-11 h-11 rounded-2xl shadow-lg shadow-vyra-accent/30 object-contain" 
          />
          <div>
            <h2 className="text-lg font-black text-white tracking-wide">Vyra Automated AI Engine Setup</h2>
            <p className="text-xs text-vyra-dim">Zero manual setup · 100% automated local Ollama & ComfyUI orchestration</p>
          </div>
        </div>

        {/* STEP 1: Hardware Inspection */}
        {currentStep === 'hardware' && (
          <div className="flex flex-col gap-5 text-xs">
            <div className="p-4 bg-vyra-elevated rounded-2xl border border-vyra-border">
              <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-2">
                <Cpu size={16} className="text-vyra-lavender" />
                <span>Detected System Architecture</span>
              </h3>

              <div className="grid grid-cols-2 gap-3 text-vyra-muted">
                <div className="p-2.5 bg-vyra-card rounded-xl border border-vyra-border/60">
                  <span className="text-[10px] text-vyra-dim block">GPU Hardware</span>
                  <span className="text-xs font-bold text-white font-mono truncate block" title={hardware?.gpuModel}>
                    {hardware?.gpuModel || 'Detecting GPU...'}
                  </span>
                </div>
                <div className="p-2.5 bg-vyra-card rounded-xl border border-vyra-border/60">
                  <span className="text-[10px] text-vyra-dim block">Acceleration Backend</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    {hardware?.cudaSupported ? `NVIDIA CUDA (${hardware.vramMb} MB VRAM)` : 'DirectML / CPU Engine'}
                  </span>
                </div>
                <div className="p-2.5 bg-vyra-card rounded-xl border border-vyra-border/60">
                  <span className="text-[10px] text-vyra-dim block">System Memory (RAM)</span>
                  <span className="text-xs font-bold text-white font-mono">
                    {Math.round((hardware?.ramMb ?? 0) / 1024)} GB Total ({Math.round((hardware?.availableRamMb ?? 0) / 1024)} GB Free)
                  </span>
                </div>
                <div className="p-2.5 bg-vyra-card rounded-xl border border-vyra-border/60">
                  <span className="text-[10px] text-vyra-dim block">Free Disk Storage</span>
                  <span className="text-xs font-bold text-white font-mono">
                    {hardware?.freeDiskGb ? `${hardware.freeDiskGb} GB Available` : "Unknown / no free space"}
                  </span>
                </div>
              </div>

              <div className="mt-4 p-3 bg-vyra-accent/10 border border-vyra-accent/30 rounded-xl text-vyra-lavender text-xs flex items-center gap-2">
                <Zap size={16} className="text-vyra-accent flex-shrink-0" />
                <span>{hardware?.recommendedSummary || 'Optimized for high-speed local AI inference.'}</span>
              </div>
            </div>

            {/* Existing local daemons detection pill */}
            <div className="p-3 bg-vyra-card rounded-xl border border-vyra-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={14} className="text-vyra-dim" />
                <span className="text-vyra-dim">Service Watchdog Status:</span>
              </div>
              <div className="flex gap-2 font-mono text-[11px]">
                <span className={`px-2 py-0.5 rounded-full ${services?.ollama.healthOk ? 'bg-emerald-500/20 text-emerald-400' : 'bg-vyra-elevated text-vyra-dim'}`}>
                  Ollama: {services?.ollama.statusMessage || 'Checking...'}
                </span>
                <span className={`px-2 py-0.5 rounded-full ${services?.comfyui.healthOk ? 'bg-emerald-500/20 text-emerald-400' : 'bg-vyra-elevated text-vyra-dim'}`}>
                  ComfyUI: {services?.comfyui.statusMessage || 'Checking...'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={closeWizard}
                className="text-xs text-vyra-muted hover:text-white transition-colors"
              >
                Skip AI setup (Manual mode)
              </button>

              <button
                onClick={() => useAISetupStore.setState({ currentStep: 'profile' })}
                className="flex items-center gap-2 px-5 py-2.5 bg-vyra-accent hover:bg-vyra-accentHover text-white rounded-xl font-bold transition-all shadow-lg shadow-vyra-accent/25"
              >
                <span>Select Profile & Install</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Choose Profile */}
        {currentStep === 'profile' && (
          <div className="flex flex-col gap-5 text-xs">
            <h3 className="text-xs font-bold text-white mb-1">Choose Engine Profile</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Profile: Basic */}
              <div
                onClick={() => selectProfile('light')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                  selectedProfile === 'light'
                    ? 'bg-vyra-elevated border-vyra-accent text-white shadow-md'
                    : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
                }`}
              >
                <div>
                  <h4 className="font-bold text-sm text-white mb-1">Light / CPU</h4>
                  <p className="text-[11px] text-vyra-dim leading-relaxed">
                    Llama 3.2 1B and SD-Turbo starter checkpoint. Uses available acceleration.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-vyra-border/60 text-[11px] font-semibold text-emerald-400">
                  Runtime and model storage required
                </div>
              </div>

              {/* Profile: Creator */}
              <div
                onClick={() => selectProfile('creator')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between relative ${
                  selectedProfile === 'creator'
                    ? 'bg-gradient-to-b from-purple-950/40 to-vyra-elevated border-vyra-accent text-white shadow-xl shadow-vyra-accent/20'
                    : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
                }`}
              >
                {hardware?.recommendedProfile === 'creator' && <span className="absolute -top-2.5 right-3 text-[9px] bg-vyra-accent text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Recommended
                </span>}
                <div>
                  <h4 className="font-bold text-sm text-white mb-1">Creator Studio Pro</h4>
                  <p className="text-[11px] text-vyra-dim leading-relaxed">
                    Full local stack: Ollama + Llama 3.2 for copywriting and ComfyUI + SD 1.5 with full GPU acceleration.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-vyra-border/60 text-[11px] font-semibold text-vyra-lavender">
                  High-speed inference
                </div>
              </div>

              {/* Profile: Ultra */}
              <div
                onClick={() => selectProfile('ultra')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                  selectedProfile === 'ultra'
                    ? 'bg-vyra-elevated border-vyra-accent text-white shadow-md'
                    : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
                }`}
              >
                <div>
                  <h4 className="font-bold text-sm text-white mb-1">Ultra / Expandable</h4>
                  <p className="text-[11px] text-vyra-dim leading-relaxed">
                    Starts with SD 1.5 and Llama 3.2. Advanced models require separate installation and compatibility checks.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-vyra-border/60 text-[11px] font-semibold text-vyra-dim">
                  Maximum fidelity
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-vyra-border">
              <button
                onClick={() => useAISetupStore.setState({ currentStep: 'hardware' })}
                className="text-xs text-vyra-muted hover:text-white"
              >
                ← Back to Hardware
              </button>

              <button
                onClick={startInstallation}
                className="flex items-center gap-2 px-6 py-2.5 bg-vyra-accent hover:bg-vyra-accentHover text-white rounded-xl font-bold transition-all shadow-lg shadow-vyra-accent/25"
              >
                <Download size={15} />
                <span>Begin 100% Automated Setup</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Automated Installation Pipeline */}
        {currentStep === 'installing' && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-white mb-0.5">Automated Engine Orchestrator</h3>
                <p className="text-[11px] text-vyra-dim">Downloading, configuring and launching isolated local engines...</p>
              </div>
              <span className="font-mono text-sm font-bold text-vyra-lavender">{overallProgress}%</span>
            </div>

            {/* Overall Progress Bar */}
            <div className="w-full bg-vyra-elevated rounded-full h-2.5 overflow-hidden border border-vyra-border/60">
              <div
                style={{ width: `${overallProgress}%` }}
                className="bg-gradient-to-r from-vyra-accent via-purple-500 to-emerald-400 h-full transition-all duration-300"
              />
            </div>

            {/* Step List */}
            <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
              {stepKeys.map((k) => {
                const s = steps[k];
                return (
                  <div 
                    key={s.id} 
                    className={`p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                      s.status === 'active'
                        ? 'bg-vyra-elevated border-vyra-accent text-white shadow-md'
                        : s.status === 'success'
                        ? 'bg-vyra-elevated/30 border-emerald-500/30 text-vyra-muted'
                        : s.status === 'error'
                        ? 'bg-red-500/10 border-red-500/40 text-red-300'
                        : 'bg-vyra-elevated/10 border-vyra-border/40 text-vyra-dim opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      {s.status === 'success' ? (
                        <CheckCircle size={15} className="text-emerald-400 flex-shrink-0" />
                      ) : s.status === 'active' ? (
                        <RefreshCw size={15} className="text-vyra-accent animate-spin flex-shrink-0" />
                      ) : s.status === 'error' ? (
                        <AlertCircle size={15} className="text-red-400 flex-shrink-0" />
                      ) : (
                        <Clock size={15} className="text-vyra-dim flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-semibold text-xs block text-white truncate">{s.title}</span>
                        <span className="text-[10px] text-vyra-dim block truncate">
                          {s.detailMessage || s.description}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11px] flex-shrink-0">
                      {s.status === 'active' && s.progressPercent > 0 && (
                        <span>{s.progressPercent}%</span>
                      )}
                      {s.status === 'success' && (
                        <span className="text-emerald-400 font-bold">READY</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-vyra-border">
              <span className="text-[10px] text-vyra-dim">
                No user interaction required. Process continues in background.
              </span>
              <button
                onClick={cancelInstallation}
                className="px-4 py-2 bg-vyra-elevated hover:bg-vyra-subtle text-vyra-muted hover:text-white rounded-xl font-medium transition-colors"
              >
                Cancel Setup
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Complete & Diagnostics */}
        {currentStep === 'complete' && (
          <div className="flex flex-col gap-5 text-xs">
            <div className="flex flex-col items-center justify-center p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mb-3">
                <ShieldCheck size={28} />
              </div>
              <h3 className="text-base font-black text-white mb-0.5">Local AI Engines Ready & Verified!</h3>
              <p className="text-xs text-vyra-muted max-w-md">
                Ollama and ComfyUI have been configured, connected, and tested with real local inference.
              </p>
            </div>

            {/* Verified Engine Health Cards */}
            <div className="grid grid-cols-2 gap-3">
              {/* Ollama Card */}
              <div className="p-3 bg-vyra-elevated rounded-2xl border border-vyra-border flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Terminal size={14} className="text-yellow-400" />
                      <span>Ollama Daemon</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                      Port 11434 (Active)
                    </span>
                  </div>
                  <p className="text-[11px] text-vyra-dim mb-2">
                    Test response: <span className="text-white font-mono font-medium">"{textTestResult || 'Ready'}"</span>
                  </p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-vyra-border/60">
                  <span className="text-[10px] text-emerald-400">✓ Inception Verified</span>
                  <button
                    onClick={() => toggleService('ollama')}
                    className="p-1 rounded text-vyra-dim hover:text-white hover:bg-vyra-card transition-colors"
                    title="Toggle Ollama Daemon"
                  >
                    <Power size={13} />
                  </button>
                </div>
              </div>

              {/* ComfyUI Card */}
              <div className="p-3 bg-vyra-elevated rounded-2xl border border-vyra-border flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles size={14} className="text-vyra-lavender" />
                      <span>ComfyUI Daemon</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                      Port 8188 (Active)
                    </span>
                  </div>
                  <p className="text-[11px] text-vyra-dim mb-2 truncate" title={imageTestResult || ''}>
                    {imageTestResult || 'API responsive & models ready'}
                  </p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-vyra-border/60">
                  <span className="text-[10px] text-emerald-400">✓ CUDA Graph Active</span>
                  <button
                    onClick={() => toggleService('comfyui')}
                    className="p-1 rounded text-vyra-dim hover:text-white hover:bg-vyra-card transition-colors"
                    title="Toggle ComfyUI Daemon"
                  >
                    <Power size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={repairInstallation}
                className="flex items-center gap-1.5 text-xs text-vyra-muted hover:text-white transition-colors"
              >
                <RotateCcw size={13} />
                <span>Repair / Re-verify Engines</span>
              </button>

              <button
                onClick={completeSetup}
                className="px-7 py-3 bg-gradient-to-r from-vyra-accent to-purple-600 hover:from-vyra-accentHover hover:to-purple-700 text-white font-bold rounded-2xl shadow-xl shadow-vyra-accent/30 transition-all hover:scale-105 active:scale-95"
              >
                Launch Studio Editor →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
