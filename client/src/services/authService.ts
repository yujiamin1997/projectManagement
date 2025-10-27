// 认证服务
import api from './api';

export interface LoginData {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  password: string;
  email: string;
  fullName: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string | null;
  roles: string[];
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const authService = {
  // 用户登录
  async login(data: LoginData): Promise<AuthResponse> {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  // 用户注册
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  // 获取当前用户信息
  async getCurrentUser(): Promise<{ user: User }> {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // 修改密码
  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await api.put('/auth/change-password', {
      oldPassword,
      newPassword,
    });
  },

  // 登出
  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },
};
