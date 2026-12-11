/** The model calls, behind one interface so tests pass a fake. */
export interface Llm {
  claude(o: {
    model?: string;
    system: string;
    user: string;
    maxTokens?: number;
    images?: { mime: string; data: string }[];
  }): Promise<string>;
}

export const MODELS = {
  cheap: 'claude-haiku-5-5',
  writer: 'claude-sonnet-5-5',
  judge: 'claude-opus-5-5',
} as const;

export function liveLlm(key = process.env.ANTHROPIC_API_KEY): Llm {
  return {
    async claude({ model = MODELS.writer, system, user, maxTokens = 3000, images = [] }) {
      if (!key) throw new Error('ANTHROPIC_API_KEY is not set');
      const content = images.length
        ? [
            ...images.map((im) => ({
              type: 'image',
              source: { type: 'base64', media_type: im.mime, data: im.data },
            })),
            { type: 'text', text: user },
          ]
        : user;
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: AbortSignal.timeout(180000),
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          system,
          messages: [{ role: 'user', content }],
        }),
      });
      const d = (await r.json().catch(() => null)) as {
        stop_reason?: string;
        content?: { type: string; text?: string }[];
      } | null;
      if (!r.ok || !d) throw new Error(`Anthropic HTTP ${r.status}`);
      if (d.stop_reason === 'refusal') throw new Error('model refused');
      if (d.stop_reason === 'max_tokens') throw new Error('model ran out of room');
      return (d.content ?? [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('');
    },
  };
}

/** The first JSON object in a model's text. */
export function parseJson<T>(text: string): T {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('no JSON in the model answer');
  return JSON.parse(m[0]) as T;
}
