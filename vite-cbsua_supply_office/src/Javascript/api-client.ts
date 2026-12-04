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
    throw new Error('Could not connect to the API server. From the repository root, run "npm run start:local" and open http://127.0.0.1:3001/.');
  }
  const responseBody = await response.text();
  let payload;
  try {
    payload = JSON.parse(responseBody);
  } catch {
    const contentType = response.headers.get('content-type') || '';
    if (response.status >= 500 && !contentType.includes('application/json')) {
      throw new Error(
        `The web server returned HTTP ${response.status} instead of the REST API response. Run "npm run start:local" from the repository root and open the URL it prints (normally http://127.0.0.1:3001/).`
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
