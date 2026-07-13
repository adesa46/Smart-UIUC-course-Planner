export interface User {
  id: number;
  email: string;
  name: string | null;
  major: string | null;
  start_year: number | null;
  start_term: string | null;
  created_at: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name?: string;
  major?: string;
  start_year?: number;
  start_term?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}
