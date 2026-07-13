import api from './client';
import type { AuthResponse, LoginData, RegisterData, User } from '../types';

export async function register(data: RegisterData): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/api/auth/register', data);
  return response.data;
}

export async function login(data: LoginData): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/api/auth/login', data);
  return response.data;
}

export async function guestLogin(): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/api/auth/guest');
  return response.data;
}

export async function logout(): Promise<void> {
  await api.post('/api/auth/logout');
}

export async function refreshToken(): Promise<{ access_token: string }> {
  const response = await api.post<{ access_token: string }>('/api/auth/refresh');
  return response.data;
}

export async function getMe(): Promise<User> {
  const response = await api.get<User>('/api/auth/me');
  return response.data;
}

export async function updateProfile(data: Partial<User>): Promise<User> {
  const response = await api.put<User>('/api/auth/me', data);
  return response.data;
}
