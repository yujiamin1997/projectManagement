// 用户数据访问层
import { DatabaseUtils, getUsers, setUsers } from '../jsonDatabase';
// @ts-ignore
import type { User, CreateUserData, UpdateUserData, UserListQuery } from '../../types';

export class UserRepository {
  // 根据ID查找用户
  static async findById(id: number): Promise<User | null> {
    const users = getUsers();
    const user = users.find(u => u.id === id);
    if (!user) return null;
    
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: user.password,
      roles: Array.isArray(user.roles) ? user.roles : JSON.parse(user.roles || '[]'),
      isActive: Boolean(user.isActive),
      createdAt: new Date(user.createdAt),
      updatedAt: new Date(user.updatedAt)
    };
  }

  // 根据用户名查找用户
  static async findByUsername(username: string): Promise<User | null> {
    const users = getUsers();
    const user = users.find(u => u.username === username);
    if (!user) return null;
    
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: user.password,
      roles: Array.isArray(user.roles) ? user.roles : JSON.parse(user.roles || '[]'),
      isActive: Boolean(user.isActive),
      createdAt: new Date(user.createdAt),
      updatedAt: new Date(user.updatedAt)
    };
  }

  // 根据邮箱查找用户
  static async findByEmail(email: string): Promise<User | null> {
    const users = getUsers();
    const user = users.find(u => u.email === email);
    if (!user) return null;
    
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: user.password,
      roles: Array.isArray(user.roles) ? user.roles : JSON.parse(user.roles || '[]'),
      isActive: Boolean(user.isActive),
      createdAt: new Date(user.createdAt),
      updatedAt: new Date(user.updatedAt)
    };
  }

  // 获取用户列表
  static async findAll(query: UserListQuery = {}): Promise<{ users: User[]; total: number }> {
    const { page = 1, limit = 10, search, role } = query;
    const offset = (page - 1) * limit;
    
    let users = getUsers();
    
    // 应用搜索过滤
    if (search) {
      const searchTerm = search.toLowerCase();
      users = users.filter(u => 
        u.username.toLowerCase().includes(searchTerm) ||
        u.email.toLowerCase().includes(searchTerm) ||
        (u.fullName && u.fullName.toLowerCase().includes(searchTerm))
      );
    }
    
    // 应用角色过滤
    if (role) {
      users = users.filter(u => {
        const userRoles = Array.isArray(u.roles) ? u.roles : JSON.parse(u.roles || '[]');
        return userRoles.includes(role);
      });
    }
    
    const total = users.length;
    
    // 分页
    const paginatedUsers = users.slice(offset, offset + limit);
    
    const result = paginatedUsers.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: user.password,
      roles: Array.isArray(user.roles) ? user.roles : JSON.parse(user.roles || '[]'),
      isActive: Boolean(user.isActive),
      createdAt: new Date(user.createdAt),
      updatedAt: new Date(user.updatedAt)
    }));
    
    return { users: result, total };
  }

  // 创建用户
  static async create(userData: CreateUserData): Promise<User> {
    const users = getUsers();
    
    // 生成新ID
    const newId = Math.max(...users.map(u => u.id), 0) + 1;
    
    const newUser = {
      id: newId,
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      password: userData.password,
      roles: userData.roles || [],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    users.push(newUser);
    setUsers(users);
    
    return {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      fullName: newUser.fullName,
      password: newUser.password,
      roles: newUser.roles,
      isActive: newUser.isActive,
      createdAt: new Date(newUser.createdAt),
      updatedAt: new Date(newUser.updatedAt)
    };
  }

  // 更新用户
  static async update(id: number, userData: UpdateUserData): Promise<User> {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    
    if (userIndex === -1) {
      throw new Error('用户不存在');
    }
    
    users[userIndex] = {
      ...users[userIndex],
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      roles: userData.roles || [],
      isActive: userData.isActive !== false,
      updatedAt: new Date().toISOString()
    };
    
    setUsers(users);
    
    return {
      id: users[userIndex].id,
      username: users[userIndex].username,
      email: users[userIndex].email,
      fullName: users[userIndex].fullName,
      password: users[userIndex].password,
      roles: users[userIndex].roles,
      isActive: users[userIndex].isActive,
      createdAt: new Date(users[userIndex].createdAt),
      updatedAt: new Date(users[userIndex].updatedAt)
    };
  }

  // 删除用户
  static async delete(id: number): Promise<void> {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    
    if (userIndex === -1) {
      throw new Error('用户不存在');
    }
    
    users.splice(userIndex, 1);
    setUsers(users);
  }

  // 检查用户名是否存在
  static async existsByUsername(username: string, excludeId?: number): Promise<boolean> {
    const users = getUsers();
    return users.some(u => u.username === username && u.id !== excludeId);
  }

  // 检查邮箱是否存在
  static async existsByEmail(email: string, excludeId?: number): Promise<boolean> {
    const users = getUsers();
    return users.some(u => u.email === email && u.id !== excludeId);
  }

  // 更新用户密码
  static async updatePassword(id: number, newPassword: string): Promise<void> {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    
    if (userIndex === -1) {
      throw new Error('用户不存在');
    }
    
    users[userIndex].password = newPassword;
    users[userIndex].updatedAt = new Date().toISOString();
    setUsers(users);
  }

  // 激活/禁用用户
  static async setActive(id: number, isActive: boolean): Promise<void> {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    
    if (userIndex === -1) {
      throw new Error('用户不存在');
    }
    
    users[userIndex].isActive = isActive;
    users[userIndex].updatedAt = new Date().toISOString();
    setUsers(users);
  }
}
