export type BoundedJsonResult<T> =
  | { ok: true; value: T }
  | { ok: false; response: Response };

function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/**
 * Read and parse JSON while enforcing a byte limit on the actual stream.
 * Content-Length is an early-rejection hint only; the stream is always bounded.
 */
export async function readBoundedJson<T>(
  request: Request,
  maxBytes: number,
): Promise<BoundedJsonResult<T>> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new TypeError("maxBytes must be a positive safe integer.");
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return {
      ok: false,
      response: errorResponse("Content-Type must be application/json.", 415),
    };
  }

  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const normalizedLength = declaredLength.trim();
    if (!/^\d+$/.test(normalizedLength)) {
      return {
        ok: false,
        response: errorResponse("Invalid Content-Length header.", 400),
      };
    }
    if (!Number.isSafeInteger(Number(normalizedLength))) {
      return {
        ok: false,
        response: errorResponse("Invalid Content-Length header.", 400),
      };
    }
    if (Number(normalizedLength) > maxBytes) {
      return {
        ok: false,
        response: errorResponse("Request body is too large.", 413),
      };
    }
  }

  if (!request.body) {
    return {
      ok: false,
      response: errorResponse("Request body is required.", 400),
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel("Request body limit exceeded.").catch(() => undefined);
        return {
          ok: false,
          response: errorResponse("Request body is too large.", 413),
        };
      }
      chunks.push(value);
    }
  } catch {
    return {
      ok: false,
      response: errorResponse("Unable to read request body.", 400),
    };
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return {
      ok: true,
      value: JSON.parse(new TextDecoder().decode(bytes)) as T,
    };
  } catch {
    return {
      ok: false,
      response: errorResponse("Invalid JSON.", 400),
    };
  }
}

export function isApprovalPayload(
  value: unknown,
): value is { approved: boolean; comment?: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const payload = value as Record<string, unknown>;
  if (typeof payload.approved !== "boolean") return false;
  if (payload.comment !== undefined) {
    return typeof payload.comment === "string" && payload.comment.length <= 2000;
  }
  return true;
}
