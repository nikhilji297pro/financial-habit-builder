// Small client-side fetch helper used by every page.
export async function api(path, options = {}) {
  const hasBody = options.body !== undefined && options.body !== null;
  const res = await fetch(path, {
    ...options,
    headers: { ...(hasBody ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
