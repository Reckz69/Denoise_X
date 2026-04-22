const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string | null;
  is_active: boolean;
  is_verified: boolean;
  role: string;
  created_at: string;
}

export interface ImageUploadResponse {
  id: number;
  filename: string;
  status: string;
  created_at: string;
}

export interface ImageAnalysisResult {
  id: number;
  original_filename: string;
  status: string;
  predicted_condition: string | null;
  confidence: number | null;
  created_at: string;
  processed_at: string | null;
  download_url: string | null;
}

export interface ImageListResponse {
  images: ImageAnalysisResult[];
  total: number;
}

export interface AnalysisResponse {
  condition: string;
  confidence: number;
  message: string;
}

export interface FeedbackResponse {
  message: string;
}

export interface OAuthGoogleResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterResponse {
  id: number;
  email: string;
  username: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

function getCookie(name: string): string | null {
  if (typeof window === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name: string, value: string, days = 7) {
  if (typeof window === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires};path=/;SameSite=Lax`;
}

function deleteCookie(name: string) {
  if (typeof window === 'undefined') return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
}

async function fetchWithCookies<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) return {} as T;
  return response.json();
}

export const api = {
  auth: {
    register: (data: { email: string; username: string; password: string; full_name?: string }): Promise<RegisterResponse> =>
      fetchWithCookies<RegisterResponse>(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),

    login: (data: { email: string; password: string }): Promise<LoginResponse> =>
      fetchWithCookies<LoginResponse>(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),

    oauthGoogle: (data: { credential?: string; email: string; name?: string; google_id: string }): Promise<OAuthGoogleResponse> =>
      fetchWithCookies<OAuthGoogleResponse>(`${API_BASE_URL}/auth/oauth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),

    getMe: (): Promise<User> =>
      fetchWithCookies<User>(`${API_BASE_URL}/auth/me`),

    logout: (): Promise<{ message: string }> =>
      fetchWithCookies<{ message: string }>(`${API_BASE_URL}/auth/logout`, { method: "POST" }),
  },

  images: {
    upload: async (file: File): Promise<ImageUploadResponse> => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/images/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(errorData.detail || "Upload failed");
      }

      return response.json();
    },

    list: (skip = 0, limit = 50): Promise<ImageListResponse> =>
      fetchWithCookies<ImageListResponse>(`${API_BASE_URL}/images/?skip=${skip}&limit=${limit}`),

    get: (id: number): Promise<ImageAnalysisResult> =>
      fetchWithCookies<ImageAnalysisResult>(`${API_BASE_URL}/images/${id}`),

    getDownloadUrl: (id: number, processed = false): string =>
      `${API_BASE_URL}/images/${id}/download${processed ? "?processed=true" : ""}`,

    analyze: (id: number): Promise<AnalysisResponse> =>
      fetchWithCookies<AnalysisResponse>(`${API_BASE_URL}/images/analyze/${id}`, { method: "POST" }),

    delete: (id: number): Promise<{ message: string }> =>
      fetchWithCookies<{ message: string }>(`${API_BASE_URL}/images/${id}`, { method: "DELETE" }),
  },

  feedback: {
    submit: (data: { email: string; liked: string; improvement: string }): Promise<FeedbackResponse> =>
      fetchWithCookies<FeedbackResponse>(`${API_BASE_URL}/feedback/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
  },
};

export const authStorage = {
  getToken: (): string | null => getCookie("access_token"),
  isAuthenticated: (): boolean => getCookie("access_token") !== null,
  logout: async () => {
    deleteCookie("access_token");
  },
};
