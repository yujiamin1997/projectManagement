// 用户管理服务
import api from './api';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName?: string;
  isActive: boolean;
  roles: Array<{
    id: number;
    name: string;
    displayName: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface UserListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
}

export interface AssignRoleData {
  roleId: number;
}

export interface CreateUserData {
  username: string;
  email: string;
  fullName?: string;
  password: string;
  roles: number[];
  isActive: boolean;
}

export interface UpdateUserData {
  username: string;
  email: string;
  fullName?: string;
  roles: number[];
  isActive: boolean;
}

export interface UserListResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface Role {
  id: number;
  name: string;
  displayName: string;
  permissions?: any;
  description?: string;
}

export const userService = {
  // 获取用户列表
  async getUsers(query?: UserListQuery): Promise<UserListResponse> {
    const response = await api.get('/users', { params: query });
    return response.data;
  },

  // 获取用户详情
  async getUserById(id: number): Promise<{ user: User }> {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // 分配角色
  async assignRole(userId: number, data: AssignRoleData): Promise<void> {
    await api.post(`/users/${userId}/roles`, data);
  },

  // 移除角色
  async removeRole(userId: number, roleId: number): Promise<void> {
    await api.delete(`/users/${userId}/roles/${roleId}`);
  },

  // 更新用户状态
  async updateUserStatus(userId: number, isActive: boolean): Promise<void> {
    await api.put(`/users/${userId}/status`, { isActive });
  },

  // 获取所有角色
  async getRoles(): Promise<{ roles: Role[] }> {
    const response = await api.get('/users/roles/all');
    return response.data;
  },

  // 创建用户
  async createUser(data: CreateUserData): Promise<{ user: User }> {
    const response = await api.post('/users', data);
    return response.data;
  },

  // 更新用户
  async updateUser(id: number, data: UpdateUserData): Promise<{ user: User }> {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },

  // 删除用户
  async deleteUser(id: number): Promise<void> {
    await api.delete(`/users/${id}`);
  },
};
