import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = (import.meta as any).env.VITE_API_URL || "http://localhost:8000/api";
const USE_MOCK = (import.meta as any).env.VITE_USE_MOCK !== "false";

const client = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
};

const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refresh_token");
};

const setTokens = (access: string, refresh?: string | null) => {
  if (typeof window === "undefined") return;
  localStorage.setItem("access_token", access);
  if (refresh) localStorage.setItem("refresh_token", refresh);
};

const clearTokens = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};

client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (!isRefreshing) {
        isRefreshing = true;
        refreshPromise = (async (): Promise<string> => {
          const refresh = getRefreshToken();
          if (!refresh) throw new Error("No refresh token");
          const { data } = await client.post<{ access: string }>("/auth/refresh/", { refresh });
          return data.access;
        })().finally(() => {
          isRefreshing = false;
          refreshPromise = null;
        });
      }

      try {
        const access = await (refreshPromise as Promise<string>);
        if (!access) throw new Error("No access token");
        setTokens(access, undefined);
        originalRequest._retry = true;
        originalRequest.headers.Authorization = `Bearer ${access}`;
        return client(originalRequest);
      } catch {
        clearTokens();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export { client, USE_MOCK, setTokens, clearTokens, getAccessToken };