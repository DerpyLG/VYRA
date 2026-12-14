import { describe, it, expect } from 'vitest';
import { comfyService } from '../src/services/comfyui';
import { ollamaService } from '../src/services/ollama';

describe('Local AI Services', () => {
  it('AC-10: handles unreachable ComfyUI gracefully with actionable message', async () => {
    // Port 9999 is intentionally unused to test offline resilience
    const res = await comfyService.checkConnection('http://127.0.0.1:9999');
    expect(res.ok).toBe(false);
    expect(res.message).toContain('Could not connect to ComfyUI');
  });

  it('AC-10: handles unreachable Ollama gracefully with actionable message', async () => {
    const res = await ollamaService.checkConnection('http://127.0.0.1:9999');
    expect(res.ok).toBe(false);
    expect(res.message).toContain('Could not reach Ollama');
  });

  it('AC-11: builds high-CTR gaming thumbnail prompts with mood and composition constraints', () => {
    const promptData = comfyService.buildGamingPrompt({
      gameTitle: 'Elden Ring',
      subject: 'Dragon Boss',
      mood: 'horror',
      composition: 'subject_right',
      lighting: 'Red backlight',
      aspectRatio: '16:9',
      includeHeadlinePlaceholder: true,
      headlineText: 'SECRET TRICK',
    });

    expect(promptData.prompt).toContain('Dragon Boss');
    expect(promptData.prompt).toContain('Elden Ring');
    expect(promptData.prompt).toContain('horror');
    expect(promptData.prompt).toContain('subject positioned prominently on the right side');
    expect(promptData.negativePrompt).toContain('blurry');
  });

  it('rejects text generation when daemon is offline', async () => {
    await expect(ollamaService.generateText('headline', 'test', 'http://127.0.0.1:9999')).rejects.toThrow('Ollama offline');
  });

  it('rejects visual generation when daemon is offline', async () => {
    await expect(comfyService.generateImage(
      {
        prompt: 'Cyberpunk katana warrior',
        negativePrompt: 'blurry',
        width: 1280,
        height: 720,
        steps: 10,
        cfgScale: 7,
        seed: 42,
        model: 'v1-5',
      },
      'http://127.0.0.1:9999'
    )).rejects.toThrow();
  });
});

