const DEFAULT_XKIRO_MODEL = 'cohere/command-a';
const MODEL_CATALOG_TTL_MS = 5 * 60 * 1000;

type XkiroModel = {
  id?: unknown;
  modality?: unknown;
  access_tier?: unknown;
  pricing?: {
    input?: unknown;
    output?: unknown;
  };
};

let cachedModels: { ids: string[]; expiresAt: number } | null = null;
let pendingCatalogRequest: Promise<string[]> | null = null;

export function freeChatModelIds(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object' || !('data' in payload)) return [];
  const models = (payload as { data?: unknown }).data;
  if (!Array.isArray(models)) return [];

  return models.flatMap((value) => {
    if (!value || typeof value !== 'object') return [];
    const model = value as XkiroModel;
    const hasFreePricing = Number(model.pricing?.input) === 0 && Number(model.pricing?.output) === 0;
    const isFreeChatModel = model.modality === 'chat' && (model.access_tier === 'free' || hasFreePricing);
    return isFreeChatModel && typeof model.id === 'string' && model.id.trim() ? [model.id.trim()] : [];
  });
}

export async function getAvailableXkiroFreeModels(): Promise<string[]> {
  const configuredModels = (process.env.XKIRO_FREE_MODELS || '').split(',').map((model) => model.trim()).filter(Boolean);
  if (configuredModels.length) return configuredModels;

  if (cachedModels && cachedModels.expiresAt > Date.now()) return cachedModels.ids;
  if (pendingCatalogRequest) return pendingCatalogRequest;

  const apiKeys = [
    ...(process.env.XKIRO_API_KEYS || '').split(','),
    process.env.XKIRO_API_KEY || '',
  ].map((key) => key.trim()).filter(Boolean);
  if (!apiKeys.length) return [DEFAULT_XKIRO_MODEL];

  pendingCatalogRequest = (async () => {
    try {
      const response = await fetch('https://api.xkiro.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKeys[0]}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return [DEFAULT_XKIRO_MODEL];

      const ids = freeChatModelIds(await response.json());
      const availableModels = ids.length ? [...new Set(ids)] : [DEFAULT_XKIRO_MODEL];
      cachedModels = { ids: availableModels, expiresAt: Date.now() + MODEL_CATALOG_TTL_MS };
      return availableModels;
    } catch {
      return [DEFAULT_XKIRO_MODEL];
    } finally {
      pendingCatalogRequest = null;
    }
  })();

  return pendingCatalogRequest;
}
