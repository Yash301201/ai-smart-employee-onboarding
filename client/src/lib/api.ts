const TOKEN = "onboarding_access_token";
export const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api/v1").replace(
  /\/+$/,
  "",
);
export const readToken = () => localStorage.getItem(TOKEN);
export const writeToken = (token: string) => localStorage.setItem(TOKEN, token);
export const removeToken = () => localStorage.removeItem(TOKEN);
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const token = readToken();
  if (token) headers.set("Authorization", "Bearer " + token);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const response = await fetch(API_BASE_URL + path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data as T;
}
