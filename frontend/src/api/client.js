const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError("Can't reach the server. Is the backend running?", { status: 0, code: "network_error" });
  }

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json() : null;

  if (!response.ok) {
    const err = body?.error ?? {};
    throw new ApiError(err.message ?? `Request failed (${response.status})`, {
      status: response.status,
      code: err.code,
      details: err.details,
    });
  }

  return body;
}

export const api = {
  ingestNote: (content) => request("/ingest", { method: "POST", body: JSON.stringify({ type: "note", content }) }),
  ingestUrl: (source) => request("/ingest", { method: "POST", body: JSON.stringify({ type: "url", source }) }),
  getItems: () => request("/items"),
  query: (question) => request("/query", { method: "POST", body: JSON.stringify({ question }) }),
};

export { ApiError };
