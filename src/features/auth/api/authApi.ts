import type { HttpClient } from '@/core/http';
import type { LoginRequest, LoginResponse, UpdateProfileRequest, UserDto } from '@/shared/api/contracts';

/** Data-access layer of the auth feature: knows endpoints, knows nothing about React or Redux. */
export interface AuthApi {
  login(req: LoginRequest): Promise<LoginResponse>;
  me(): Promise<UserDto>;
  logout(): Promise<void>;
  updateProfile(req: UpdateProfileRequest): Promise<UserDto>;
}

export const createAuthApi = (http: HttpClient): AuthApi => ({
  login: (req) => http.post('/auth/login', req),
  me: () => http.get('/auth/me'),
  logout: () => http.post('/auth/logout'),
  updateProfile: (req) => http.patch('/users/me', req),
});
