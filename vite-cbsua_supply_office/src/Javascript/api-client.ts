export async function apiRequest(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const method = (options.method || 'GET').toUpperCase();
  const mayRetry = method === 'GET' || method === 'HEAD';
  let response: Response | undefined;
  for (let attempt = 0; attempt < (mayRetry ? 2 : 1); attempt += 1) {
    try {
      response = await fetch(path, {
        ...options,
        headers,
        credentials: 'same-origin'
      });
    } catch (error) {
      if (mayRetry && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 300 + Math.floor(Math.random() * 250)));
        continue;
      }
      throw new Error(
        'Could not connect to the API server. Check your connection and try again. If the problem continues, contact the system administrator.',
        { cause: error }
      );
    }

    if (mayRetry && attempt === 0 && [502, 503, 504].includes(response.status)) {
      const retryAfter = response.headers.get('retry-after');
      const retryAfterSeconds = Number(retryAfter);
      const retryAfterDate = retryAfter ? Date.parse(retryAfter) - Date.now() : NaN;
      const requestedDelay = Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds * 1000
        : retryAfterDate;
      const delay = Number.isFinite(requestedDelay)
        ? Math.max(300, Math.min(requestedDelay, 5000))
        : 300;
      await new Promise(resolve => setTimeout(resolve, delay + Math.floor(Math.random() * 250)));
      continue;
    }
    break;
  }

  if (!response) throw new Error('The API server did not return a response.');
  const responseBody = await response.text();
  let payload;
  try {
    payload = JSON.parse(responseBody);
  } catch {
    const contentType = response.headers.get('content-type') || '';
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      throw new Error(
        `Too many requests. Please wait before trying again.${retryAfter ? ` Retry after ${retryAfter} seconds.` : ''}`
      );
    }
    if (response.status === 404) {
      throw new Error(
        `The API endpoint "${path}" was not found (HTTP 404). Restart the app with "npm run start:local" from the repository root.`
      );
    }
    if (response.status >= 500 && !contentType.includes('application/json')) {
      const requestId = response.headers.get('x-vercel-id');
      const reference = requestId ? ` Reference: ${requestId}.` : '';
      throw new Error(
        `The server is temporarily unavailable (HTTP ${response.status}). Please wait a moment and try again.${reference}`
      );
    }
    throw new Error(
      `The API returned an invalid response for "${path}" (HTTP ${response.status}${contentType ? `, ${contentType}` : ''}).`
    );
  }
  if (!response.ok) throw new Error(payload.error || `The request failed with status ${response.status}.`);
  return payload;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}
