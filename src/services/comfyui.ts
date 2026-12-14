import { GenerationRequest, GenerationResult, GamingThumbnailOptions } from '../types/ai';
import { removeBackgroundThreshold } from './imageProcessor';

export type VisualAIOperation =
  | 'text2img'
  | 'variation'
  | 'remove-bg'
  | 'inpaint'
  | 'outpaint'
  | 'replace-object'
  | 'replace-bg'
  | 'upscale'
  | 'restore'
  | 'style-transfer';

export interface VisualOperationRequest {
  operation: VisualAIOperation;
  prompt: string;
  negativePrompt?: string;
  sourceImageDataUrl?: string;
  maskImageDataUrl?: string;
  width: number;
  height: number;
  steps?: number;
  cfgScale?: number;
  denoise?: number;
  seed?: number;
  model?: string;
  upscaleFactor?: number;
  outpaintPad?: { left: number; top: number; right: number; bottom: number };
}

export const comfyService = {
  async checkConnection(baseUrl: string = 'http://127.0.0.1:8188'): Promise<{ ok: boolean; message: string; models?: string[] }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(`${baseUrl}/system_stats`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        let models: string[] = [];
        try {
          const objRes = await fetch(`${baseUrl}/object_info/CheckpointLoaderSimple`, { signal: AbortSignal.timeout(5000) });
          if (objRes.ok) {
            const obj = await objRes.json();
            models = obj?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] || [];
          }
        } catch {}
        return { ok: true, message: 'Connected to local ComfyUI daemon', models };
      }
      return { ok: false, message: `ComfyUI responded with status ${res.status}` };
    } catch {
      return {
        ok: false,
        message: 'Could not connect to ComfyUI at ' + baseUrl + '. Use Vyra AI Setup to install or start ComfyUI locally.',
      };
    }
  },

  async interruptGeneration(baseUrl: string = 'http://127.0.0.1:8188'): Promise<void> {
    try {
      await fetch(`${baseUrl}/interrupt`, { method: 'POST' });
    } catch {
      // ignore if offline
    }
  },

  async uploadImageDataUrl(baseUrl: string, dataUrl: string, filename: string = 'vyra_input.png'): Promise<string> {
    const resp = await fetch(dataUrl);
    const blob = await resp.blob();
    const form = new FormData();
    form.append('image', blob, filename);
    form.append('overwrite', 'true');

    const uploadRes = await fetch(`${baseUrl}/upload/image`, {
      method: 'POST',
      body: form,
    });

    if (!uploadRes.ok) {
      throw new Error(`ComfyUI image upload failed (${uploadRes.status})`);
    }
    const data = await uploadRes.json();
    return data.name || filename;
  },

  buildGamingPrompt(options: GamingThumbnailOptions): { prompt: string; negativePrompt: string } {
    const { gameTitle, subject, mood, composition, lighting } = options;

    const moodModifiers: Record<string, string> = {
      horror: 'chilling dark horror atmosphere, blood red rim highlights, dense volumetric mist, terrifying sinister aura, highly detailed textured monster',
      cinematic: 'epic cinematic masterpiece, dramatic anamorphic lighting, unreal engine 5 render, octane render, 8k resolution, raytracing',
      cyberpunk: 'cyberpunk neon city, vivid cyan and magenta rim lighting, glowing cybernetic enhancements, holographic HUD reflections',
      fantasy: 'mystical enchanted fantasy realm, glowing ethereal particles, magical twilight atmosphere, ornate armor, hyper-detailed',
      military: 'gritty tactical warfare, smoke, sparks, explosive debris, authentic military gear, high octane action shot',
      humorous: 'hilarious exaggerated facial expression, dynamic wide-angle action, bold vivid saturated colors, clean 3D illustration',
      anime: 'masterpiece anime key visual, cel shaded, dynamic action pose, luminous speedlines, vibrant cinematic color grading',
    };

    const compositionModifiers: Record<string, string> = {
      subject_right: 'subject positioned prominently on the right side of frame, clear negative space on left reserved for title text, depth of field blur in background',
      subject_left: 'subject positioned prominently on the left side of frame, clear negative space on right reserved for title text, depth of field blur in background',
      subject_center: 'epic centered close-up portrait, intense direct eye contact, cinematic dark background vignette',
    };

    const basePrompt = [
      subject || 'hero character',
      gameTitle ? `from ${gameTitle}` : '',
      moodModifiers[mood] || moodModifiers.cinematic,
      compositionModifiers[composition] || compositionModifiers.subject_right,
      lighting ? `${lighting} lighting` : 'dramatic directional studio rim lighting',
      'trending on artstation, masterpiece, award winning composition',
    ]
      .filter(Boolean)
      .join(', ');

    const negativePrompt =
      'text, watermark, typography, blurry, low quality, deformed, distorted, duplicate, bad anatomy, lowres, flat lighting, cropped';

    return { prompt: basePrompt, negativePrompt };
  },

  async submitAndPollComfyPrompt(
    baseUrl: string,
    promptGraph: Record<string, any>,
    saveNodeId: string,
    width: number,
    height: number,
    promptLabel: string,
    steps: number,
    onProgress?: (percent: number, status: string) => void,
    abortSignal?: AbortSignal
  ): Promise<GenerationResult> {
    if (abortSignal?.aborted) throw new Error('Operation cancelled by user');

    const res = await fetch(`${baseUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: 'vyra_studio_' + Date.now(),
        prompt: promptGraph,
      }),
      signal: abortSignal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`ComfyUI rejected workflow (${res.status}): ${errText || 'Check model availability'}`);
    }

    const data = await res.json();
    const promptId = data.prompt_id;
    if (typeof promptId !== 'string' || !promptId) throw new Error('ComfyUI did not return a prompt ID');
    onProgress?.(25, 'Queued in ComfyUI local engine...');

    for (let i = 0; i < 120; i++) {
      if (abortSignal?.aborted) {
        throw new Error('Operation cancelled by user');
      }
      await new Promise((r) => setTimeout(r, 800));
      onProgress?.(25, "Waiting for ComfyUI to finish...");

      const hRes = await fetch(`${baseUrl}/history/${promptId}`, { signal: abortSignal });
      if (hRes.ok) {
        const hData = await hRes.json();
        const entry = hData[promptId];
        if (entry?.status?.status_str === 'error') {
          throw new Error('ComfyUI execution error. Verify selected checkpoint or VRAM.');
        }
        const outputs = entry?.outputs?.[saveNodeId]?.images;
        if (outputs && outputs.length > 0) {
          const img = outputs[0];
          const imgUrl = `${baseUrl}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || '')}&type=${encodeURIComponent(img.type || 'output')}`;
          onProgress?.(100, 'Complete!');
          return {
            id: 'gen_' + Date.now(),
            imageUrl: imgUrl,
            prompt: promptLabel,
            createdAt: Date.now(),
            width,
            height,
            isSimulated: false,
          };
        }
      }
    }

    throw new Error('ComfyUI generation timed out.');
  },

  async runVisualOperation(
    req: VisualOperationRequest,
    baseUrl: string,
    onProgress?: (percent: number, status: string) => void,
    abortSignal?: AbortSignal
  ): Promise<GenerationResult> {
    const conn = await this.checkConnection(baseUrl);

    // Special local algorithmic fallback ONLY for remove-bg if ComfyUI is offline
    if (req.operation === 'remove-bg' && !conn.ok) {
      if (!req.sourceImageDataUrl) throw new Error('Select an image layer first.');
      onProgress?.(30, 'ComfyUI offline — running local edge-threshold background cutout...');
      const cutoutUrl = await removeBackgroundThreshold(req.sourceImageDataUrl, { r: 255, g: 255, b: 255 }, 42);
      onProgress?.(100, 'Local cutout complete');
      return {
        id: 'bg_local_' + Date.now(),
        imageUrl: cutoutUrl,
        prompt: 'Local Background Cutout',
        createdAt: Date.now(),
        width: req.width,
        height: req.height,
        isSimulated: false,
      };
    }

    if (!conn.ok) {
      throw new Error(conn.message);
    }

    const ckpt = req.model || conn.models?.[0] || 'v1-5-pruned-emaonly-fp16.safetensors';
    const steps = req.steps ?? 20;
    const cfg = req.cfgScale ?? 7.5;
    const seed = req.seed && req.seed > 0 ? req.seed : Math.floor(Math.random() * 99999999);
    const neg = req.negativePrompt || 'blurry, low quality, deformed, watermark, text';

    // Upload source image when needed
    let uploadedSource: string | null = null;
    if (req.sourceImageDataUrl) {
      onProgress?.(10, 'Uploading source layer to ComfyUI...');
      uploadedSource = await this.uploadImageDataUrl(baseUrl, req.sourceImageDataUrl, `vyra_src_${Date.now()}.png`);
    }

    if (req.operation === 'upscale' && uploadedSource) {
      const factor = req.upscaleFactor || 2;
      const graph = {
        '1': { class_type: 'LoadImage', inputs: { image: uploadedSource } },
        '2': { class_type: 'ImageScaleBy', inputs: { image: ['1', 0], upscale_method: 'lanczos', scale_by: factor } },
        '3': { class_type: 'SaveImage', inputs: { filename_prefix: 'Vyra_Upscale', images: ['2', 0] } },
      };
      return this.submitAndPollComfyPrompt(baseUrl, graph, '3', Math.round(req.width * factor), Math.round(req.height * factor), 'Upscale ' + factor + 'x', 5, onProgress, abortSignal);
    }

    if ((req.operation === 'variation' || req.operation === 'style-transfer' || req.operation === 'restore') && uploadedSource) {
      const denoise = req.operation === 'restore' ? 0.35 : req.operation === 'style-transfer' ? 0.65 : (req.denoise ?? 0.55);
      const graph = {
        '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
        '2': { class_type: 'LoadImage', inputs: { image: uploadedSource } },
        '3': { class_type: 'VAEEncode', inputs: { pixels: ['2', 0], vae: ['1', 2] } },
        '4': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: req.prompt || 'high quality, crisp detail' } },
        '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: neg } },
        '6': {
          class_type: 'KSampler',
          inputs: {
            cfg,
            denoise,
            latent_image: ['3', 0],
            model: ['1', 0],
            negative: ['5', 0],
            positive: ['4', 0],
            sampler_name: 'euler_ancestral',
            scheduler: 'karras',
            seed,
            steps,
          },
        },
        '7': { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
        '8': { class_type: 'SaveImage', inputs: { filename_prefix: `Vyra_${req.operation}`, images: ['7', 0] } },
      };
      return this.submitAndPollComfyPrompt(baseUrl, graph, '8', req.width, req.height, req.prompt, steps, onProgress, abortSignal);
    }

    if ((req.operation === 'inpaint' || req.operation === 'replace-object' || req.operation === 'replace-bg') && uploadedSource) {
      let uploadedMask = uploadedSource;
      if (req.maskImageDataUrl) {
        uploadedMask = await this.uploadImageDataUrl(baseUrl, req.maskImageDataUrl, `vyra_mask_${Date.now()}.png`);
      }
      const graph = {
        '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
        '2': { class_type: 'LoadImage', inputs: { image: uploadedSource } },
        '10': { class_type: 'LoadImage', inputs: { image: uploadedMask } },
        '3': { class_type: 'VAEEncodeForInpaint', inputs: { pixels: ['2', 0], vae: ['1', 2], mask: ['10', 1], grow_mask_by: 6 } },
        '4': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: req.prompt } },
        '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: neg } },
        '6': {
          class_type: 'KSampler',
          inputs: {
            cfg,
            denoise: req.denoise ?? 0.85,
            latent_image: ['3', 0],
            model: ['1', 0],
            negative: ['5', 0],
            positive: ['4', 0],
            sampler_name: 'euler_ancestral',
            scheduler: 'karras',
            seed,
            steps,
          },
        },
        '7': { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
        '8': { class_type: 'SaveImage', inputs: { filename_prefix: `Vyra_${req.operation}`, images: ['7', 0] } },
      };
      return this.submitAndPollComfyPrompt(baseUrl, graph, '8', req.width, req.height, req.prompt, steps, onProgress, abortSignal);
    }

    if (req.operation === 'outpaint' && uploadedSource) {
      const pad = req.outpaintPad || { left: 128, top: 64, right: 128, bottom: 64 };
      const graph = {
        '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
        '2': { class_type: 'LoadImage', inputs: { image: uploadedSource } },
        '9': {
          class_type: 'ImagePadForOutpaint',
          inputs: { image: ['2', 0], left: pad.left, top: pad.top, right: pad.right, bottom: pad.bottom, feathering: 40 },
        },
        '3': { class_type: 'VAEEncodeForInpaint', inputs: { pixels: ['9', 0], vae: ['1', 2], mask: ['9', 1], grow_mask_by: 8 } },
        '4': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: req.prompt || 'seamless background continuation' } },
        '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1], text: neg } },
        '6': {
          class_type: 'KSampler',
          inputs: {
            cfg,
            denoise: req.denoise ?? 0.9,
            latent_image: ['3', 0],
            model: ['1', 0],
            negative: ['5', 0],
            positive: ['4', 0],
            sampler_name: 'euler_ancestral',
            scheduler: 'karras',
            seed,
            steps,
          },
        },
        '7': { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
        '8': { class_type: 'SaveImage', inputs: { filename_prefix: 'Vyra_Outpaint', images: ['7', 0] } },
      };
      return this.submitAndPollComfyPrompt(baseUrl, graph, '8', req.width + pad.left + pad.right, req.height + pad.top + pad.bottom, req.prompt, steps, onProgress, abortSignal);
    }

    // Default text2img
    const graph = {
      '3': {
        class_type: 'KSampler',
        inputs: {
          cfg,
          denoise: 1,
          latent_image: ['5', 0],
          model: ['4', 0],
          negative: ['7', 0],
          positive: ['6', 0],
          sampler_name: 'euler_ancestral',
          scheduler: 'karras',
          seed,
          steps,
        },
      },
      '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
      '5': { class_type: 'EmptyLatentImage', inputs: { batch_size: 1, height: req.height, width: req.width } },
      '6': { class_type: 'CLIPTextEncode', inputs: { clip: ['4', 1], text: req.prompt } },
      '7': { class_type: 'CLIPTextEncode', inputs: { clip: ['4', 1], text: neg } },
      '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
      '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'Vyra', images: ['8', 0] } },
    };
    return this.submitAndPollComfyPrompt(baseUrl, graph, '9', req.width, req.height, req.prompt, steps, onProgress, abortSignal);
  },

  // Generate image using the local ComfyUI engine only
  async generateImage(
    request: GenerationRequest,
    baseUrl: string,
    onProgress?: (percent: number, status: string) => void,
    abortSignal?: AbortSignal
  ): Promise<GenerationResult> {
    const conn = await this.checkConnection(baseUrl);

    if (conn.ok) {
      return this.runVisualOperation(
        {
          operation: 'text2img',
          prompt: request.prompt,
          negativePrompt: request.negativePrompt,
          width: request.width,
          height: request.height,
          steps: request.steps,
          cfgScale: request.cfgScale,
          seed: request.seed,
          model: request.model || conn.models?.[0],
        },
        baseUrl,
        onProgress,
        abortSignal
      );
    }

    throw new Error(conn.message || 'ComfyUI is offline. Start the local engine in AI Setup.');
  },
};
