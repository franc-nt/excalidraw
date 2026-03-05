const API_BASE =
  import.meta.env.VITE_APP_API_URL || "http://localhost:3003";

const TOKEN_KEY = "excalidraw-auth-token";

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// --- Types ---

export interface ApiUser {
  id: string;
  email: string;
  name: string | null;
}

export interface DrawingMetadata {
  id: string;
  name: string;
  thumbnail: string | null;
  created_at: string;
  updated_at: string;
}

export interface DrawingFull extends DrawingMetadata {
  elements: any[];
  app_state: Record<string, any>;
  appState: Record<string, any>;
  files: Record<string, any>;
}

// --- Auth ---

export async function apiRegister(
  email: string,
  password: string,
  name?: string,
): Promise<{ token: string; user: ApiUser }> {
  const result = await request<{ token: string; user: ApiUser }>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    },
  );
  setToken(result.token);
  return result;
}

export async function apiLogin(
  email: string,
  password: string,
): Promise<{ token: string; user: ApiUser }> {
  const result = await request<{ token: string; user: ApiUser }>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
  );
  setToken(result.token);
  return result;
}

export async function apiGetMe(): Promise<ApiUser> {
  const result = await request<{ user: ApiUser }>("/auth/me");
  return result.user;
}

export function apiLogout() {
  setToken(null);
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

// --- Drawings ---

export async function apiListDrawings(): Promise<DrawingMetadata[]> {
  const result = await request<{ drawings: DrawingMetadata[] }>("/drawings");
  return result.drawings;
}

export async function apiGetDrawing(id: string): Promise<DrawingFull> {
  const result = await request<{ drawing: DrawingFull }>(`/drawings/${id}`);
  return result.drawing;
}

export async function apiCreateDrawing(data: {
  name?: string;
  elements?: any[];
  appState?: Record<string, any>;
  thumbnail?: string;
}): Promise<DrawingMetadata> {
  const result = await request<{ drawing: DrawingMetadata }>("/drawings", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return result.drawing;
}

export async function apiUpdateDrawing(
  id: string,
  data: {
    name?: string;
    elements?: any[];
    appState?: Record<string, any>;
    thumbnail?: string;
  },
): Promise<DrawingMetadata> {
  const result = await request<{ drawing: DrawingMetadata }>(
    `/drawings/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(data),
    },
  );
  return result.drawing;
}

export async function apiDeleteDrawing(id: string): Promise<void> {
  await request(`/drawings/${id}`, { method: "DELETE" });
}

export async function apiDuplicateDrawing(
  id: string,
): Promise<DrawingMetadata> {
  const result = await request<{ drawing: DrawingMetadata }>(
    `/drawings/${id}/duplicate`,
    { method: "POST" },
  );
  return result.drawing;
}

// --- Files ---

export async function apiSaveFiles(
  drawingId: string,
  files: Array<{ id: string; mimeType: string; dataURL: string }>,
): Promise<void> {
  await request(`/drawings/${drawingId}/files`, {
    method: "PUT",
    body: JSON.stringify({ files }),
  });
}
