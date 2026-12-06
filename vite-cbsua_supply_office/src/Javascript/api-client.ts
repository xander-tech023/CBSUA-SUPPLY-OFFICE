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
        await new Promise(resolve => setTimeout(resolve, 300));
        continue;
      }
      throw new Error(
        'Could not connect to the API server. Check your connection and try again. If the problem continues, contact the system administrator.',
        { cause: error }
      );
    }

    if (mayRetry && attempt === 0 && [502, 503, 504].includes(response.status)) {
      await new Promise(resolve => setTimeout(resolve, 300));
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
    if (response.status >= 500 && !contentType.includes('application/json')) {
      const requestId = response.headers.get('x-vercel-id');
      const reference = requestId ? ` Reference: ${requestId}.` : '';
      throw new Error(
        `The server is temporarily unavailable (HTTP ${response.status}). Please wait a moment and try again.${reference}`
      );
    }
    throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) throw new Error(payload.error || `The request failed with status ${response.status}.`);
  return payload;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}
