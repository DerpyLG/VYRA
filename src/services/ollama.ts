export interface ProposedDocumentAction {
  type: 'add_text' | 'set_background' | 'add_rect' | 'update_selected_text';
  label: string;
  payload: Record<string, any>;
}

export const ollamaService = {
  // Test connection to local Ollama
  async checkConnection(baseUrl: string = 'http://127.0.0.1:11434'): Promise<{ ok: boolean; models: string[]; message: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(`${baseUrl}/api/tags`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const models = (data.models || []).map((m: any) => m.name);
        return { ok: true, models, message: `Connected to Ollama (${models.length} models detected)` };
      }
      return { ok: false, models: [], message: `Ollama returned HTTP status ${res.status}` };
    } catch {
      return {
        ok: false,
        models: [],
        message: 'Could not reach Ollama at ' + baseUrl + '. Use Vyra AI Setup to install or start Ollama locally.',
      };
    }
  },

  // Generate completion
  async generateText(prompt: string, model: string = 'llama3.2:1b', baseUrl: string = 'http://127.0.0.1:11434'): Promise<string> {
    const isLive = (await this.checkConnection(baseUrl)).ok;

    if (isLive) {
      try {
        const res = await fetch(`${baseUrl}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            prompt,
            stream: false,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return data.response;
        }
        throw new Error(`Ollama returned status ${res.status}`);
      } catch (e: any) {
        console.warn('Ollama generation error:', e);
        throw new Error(e?.message || 'Ollama generation failed');
      }
    }

    throw new Error(`Ollama offline at ${baseUrl}. Start Ollama from Vyra AI Setup.`);
  },

  // Vision model analysis (e.g., llava, llama3.2-vision, qwen2.5vl)
  async analyzeImage(
    imageDataUrl: string,
    prompt: string,
    model: string,
    baseUrl: string = 'http://127.0.0.1:11434'
  ): Promise<string> {
    const base64 = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: prompt || 'Describe this image, its composition, colors, and suggest design improvements.',
        images: [base64],
        stream: false,
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama vision request failed (${res.status}). Ensure a vision-capable model (e.g. llava / llama3.2-vision) is installed.`);
    }
    const data = await res.json();
    return data.response || '';
  },

  // Ask Ollama to propose structured undoable design operations
  async proposeDocumentActions(
    instruction: string,
    docContext: { width: number; height: number; backgroundColor: string; layerCount: number },
    model: string,
    baseUrl: string = 'http://127.0.0.1:11434'
  ): Promise<{ explanation: string; actions: ProposedDocumentAction[] }> {
    const systemPrompt = `You are Vyra Creative AI inside a desktop graphic editor (${docContext.width}x${docContext.height}, bg ${docContext.backgroundColor}, ${docContext.layerCount} layers).
Return ONLY valid JSON with keys: "explanation" (string) and "actions" (array of objects with "type": "add_text" | "set_background" | "add_rect", "label": string, "payload": object).
For add_text payload: { text, fontSize, fill, x, y }.
For set_background payload: { color }.
For add_rect payload: { width, height, fill, x, y, cornerRadius }.
User request: ${instruction}`;

    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: systemPrompt,
        format: 'json',
        stream: false,
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama returned HTTP ${res.status}`);
    }

    const data = await res.json();
    try {
      const parsed = JSON.parse(data.response);
      return {
        explanation: parsed.explanation || 'Proposed changes ready to preview.',
        actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      };
    } catch {
      return {
        explanation: data.response || 'Assistant response received.',
        actions: [],
      };
    }
  },
};
