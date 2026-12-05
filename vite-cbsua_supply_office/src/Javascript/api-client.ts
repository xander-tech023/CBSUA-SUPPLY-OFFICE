export async function apiRequest(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
      credentials: 'same-origin'
    });
  } catch {
    throw new Error('Could not connect to the API server. Check your connection and try again. If the problem continues, contact the system administrator.');
  }
  const responseBody = await response.text();
  let payload;
  try {
    payload = JSON.parse(responseBody);
  } catch {
    const contentType = response.headers.get('content-type') || '';
    if (response.status >= 500 && !contentType.includes('application/json')) {
      throw new Error(
        `The server returned HTTP ${response.status} instead of an API response. Please try again; if the problem continues, contact the system administrator.`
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
