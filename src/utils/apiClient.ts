export function resolveApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${normalized}`;
  }
  return normalized;
}

export async function parseJsonResponseSafely<T = Record<string, unknown>>(
  resp: Response
): Promise<{ ok: boolean; status: number; data: T | null; errorText: string }> {
  const raw = await resp.text();
  const trimmed = raw.trim();

  if (!trimmed) {
    return {
      ok: resp.ok,
      status: resp.status,
      data: null,
      errorText: resp.ok ? '' : `Empty response from server (HTTP ${resp.status}).`,
    };
  }

  if (trimmed.startsWith('<')) {
    return {
      ok: false,
      status: resp.status >= 400 ? resp.status : 502,
      data: null,
      errorText: `Server returned HTML instead of JSON (HTTP ${resp.status}). Please retry.`,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as T & { error?: string };
    return {
      ok: resp.ok,
      status: resp.status,
      data: parsed,
      errorText: !resp.ok ? parsed?.error || `Request failed (HTTP ${resp.status})` : '',
    };
  } catch {
    return {
      ok: false,
      status: resp.status >= 400 ? resp.status : 502,
      data: null,
      errorText: `Invalid JSON response from server (HTTP ${resp.status}).`,
    };
  }
}

export async function apiPostJson<T = Record<string, unknown>>(
  path: string,
  body: unknown
): Promise<T> {
  const resp = await fetch(resolveApiUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });

  const parsed = await parseJsonResponseSafely<T>(resp);
  if (!parsed.ok || !parsed.data) {
    throw new Error(parsed.errorText || `Request failed (${parsed.status})`);
  }
  return parsed.data;
}
