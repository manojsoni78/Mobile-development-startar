import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
export const API = `${BASE}/api`;
const TOKEN_KEY = 'session_token';

export async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem(TOKEN_KEY);
}
export async function setToken(tok: string) {
  await AsyncStorage.setItem(TOKEN_KEY, tok);
}
export async function clearToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

async function authHeaders(): Promise<Record<string, string>> {
  const t = await getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export async function apiGet(path: string) {
  const headers = await authHeaders();
  const r = await fetch(`${API}${path}`, { headers });
  if (!r.ok) throw new Error((await r.text()) || `GET ${path} failed`);
  return r.json();
}

export async function apiPost(path: string, body?: any) {
  const headers = { 'Content-Type': 'application/json', ...(await authHeaders()) };
  const r = await fetch(`${API}${path}`, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error((await r.text()) || `POST ${path} failed`);
  return r.json();
}

export async function apiDelete(path: string) {
  const headers = await authHeaders();
  const r = await fetch(`${API}${path}`, { method: 'DELETE', headers });
  if (!r.ok) throw new Error((await r.text()) || `DELETE ${path} failed`);
  return r.json();
}

export async function apiUploadFile(path: string, file: { uri: string; name: string; type: string }) {
  const headers = await authHeaders();
  const fd = new FormData();
  // @ts-ignore
  fd.append('file', file as any);
  const r = await fetch(`${API}${path}`, { method: 'POST', headers, body: fd });
  if (!r.ok) throw new Error((await r.text()) || `Upload failed`);
  return r.json();
}

export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  is_admin: boolean;
}

export interface Personality {
  id: string;
  name: string;
  bio?: string;
  category?: string;
  quote_count: number;
}

export interface Quote {
  id: string;
  personality_id: string;
  personality_name: string;
  text: string;
}

export interface FeedbackItem {
  id: string;
  user_name: string;
  user_email: string;
  message: string;
  created_at: string;
}
