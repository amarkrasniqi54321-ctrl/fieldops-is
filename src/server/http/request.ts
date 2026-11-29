const MAX_BODY_BYTES = 16 * 1024;

export class InputError extends Error {
  constructor(public readonly status: 400 | 422) { super("Invalid request"); }
}

export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) throw new InputError(422);
  const reader = request.body?.getReader();
  if (!reader) throw new InputError(400);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let body = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new InputError(422);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    return JSON.parse(body) as unknown;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(400);
  } finally { reader.releaseLock(); }
}

export function readPagination(request: Request) {
  const params = new URL(request.url).searchParams;
  const integer = (name: string, fallback: number, max: number) => {
    const values = params.getAll(name);
    if (values.length === 0) return fallback;
    const raw = values[0];
    if (values.length !== 1 || !raw || !/^\d+$/.test(raw)) throw new InputError(422);
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 1 || value > max) throw new InputError(422);
    return value;
  };
  const page = integer("page", 1, Number.MAX_SAFE_INTEGER);
  const pageSize = integer("pageSize", 20, 100);
  return { page, pageSize };
}
