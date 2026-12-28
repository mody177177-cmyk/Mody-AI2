const DEFAULT_XKIRO_MODEL = 'cohere/command-a';
const MODEL_CATALOG_TTL_MS = 5 * 60 * 1000;

export interface XkiroFreeModel {
  id: string;
  supportsReasoning: boolean;
}

type XkiroModel = {
  id?: unknown;
  modality?: unknown;
  access_tier?: unknown;
  billing?: unknown;
  access?: { available?: unknown };
  capabilities?: { reasoning?: unknown };
  pricing?: {
    input?: unknown;
    output?: unknown;
  };
};

let cachedModels: { models: XkiroFreeModel[]; expiresAt: number } | null = null;
let pendingCatalogRequest: Promise<XkiroFreeModel[]> | null = null;

export function freeChatModels(payload: unknown): XkiroFreeModel[] {
  if (!payload || typeof payload !== 'object' || !('data' in payload)) return [];
  const models = (payload as { data?: unknown }).data;
  if (!Array.isArray(models)) return [];

  return models.flatMap((value) => {
    if (!value || typeof value !== 'object') return [];
    const model = value as XkiroModel;
    const hasFreePricing = !model.pricing || (Number(model.pricing?.input) === 0 && Number(model.pricing?.output) === 0);
    // Promotional "free" models can still require a paid plan; the catalog marks those as unavailable.
    const notPremium = model.access_tier !== 'premium' && model.access?.available !== false;
    const isFreeChatModel = model.modality === 'chat' && hasFreePricing && notPremium;
    if (!isFreeChatModel || typeof model.id !== 'string' || !model.id.trim()) return [];
    return [{ id: model.id.trim(), supportsReasoning: model.capabilities?.reasoning === true }];
  });
}

export function freeChatModelIds(payload: unknown): string[] {
  return freeChatModels(payload).map((model) => model.id);
}

export async function getAvailableXkiroFreeModels(): Promise<XkiroFreeModel[]> {
  const configuredIds = (process.env.XKIRO_FREE_MODELS || '').split(',').map((model) => model.trim()).filter(Boolean);
  const selectConfiguredModels = (models: XkiroFreeModel[]) => {
    if (!configuredIds.length) return models;
    return [...new Set(configuredIds)].map((id) => models.find((model) => model.id === id) || { id, supportsReasoning: false });
  };

  if (cachedModels && cachedModels.expiresAt > Date.now()) return selectConfiguredModels(cachedModels.models);
  if (pendingCatalogRequest) return selectConfiguredModels(await pendingCatalogRequest);

  const apiKeys = [
    ...(process.env.XKIRO_API_KEYS || '').split(','),
    process.env.XKIRO_API_KEY || '',
  ].map((key) => key.trim()).filter(Boolean);
  if (!apiKeys.length) {
    return selectConfiguredModels([{ id: DEFAULT_XKIRO_MODEL, supportsReasoning: false }]);
  }

  pendingCatalogRequest = (async () => {
    try {
      const response = await fetch('https://api.xkiro.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKeys[0]}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return [{ id: DEFAULT_XKIRO_MODEL, supportsReasoning: false }];

      const models = freeChatModels(await response.json());
      const uniqueModels = models.length
        ? [...new Map(models.map((model) => [model.id, model])).values()]
        : [{ id: DEFAULT_XKIRO_MODEL, supportsReasoning: false }];
      cachedModels = { models: uniqueModels, expiresAt: Date.now() + MODEL_CATALOG_TTL_MS };
      return uniqueModels;
    } catch {
      return [{ id: DEFAULT_XKIRO_MODEL, supportsReasoning: false }];
    } finally {
      pendingCatalogRequest = null;
    }
  })();

  return selectConfiguredModels(await pendingCatalogRequest);
}
