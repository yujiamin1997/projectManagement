// 用户管理服务
import { AppError } from '../middleware/errorHandler';
import { UserRepository } from '../database/repositories/UserRepository';
import { DatabaseUtils } from '../database/jsonDatabase';

export interface UserListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
}

export interface AssignRoleData {
  userId: number;
  roleId: number;
  assignedBy: number;
}

export class UserService {
  // 获取用户列表
  static async getUsers(query: UserListQuery) {
    const result = await UserRepository.findAll(query);
    
    // 定义角色映射
    const roleMap: Record<string, { id: number; name: string; displayName: string }> = {
      'admin': { id: 1, name: 'admin', displayName: '管理员' },
      'project_manager': { id: 2, name: 'project_manager', displayName: '项目经理' },
      'dev_manager': { id: 3, name: 'dev_manager', displayName: '开发经理' },
      'pl': { id: 4, name: 'pl', displayName: '技术负责人' },
      'developer': { id: 5, name: 'developer', displayName: '开发人员' }
    };
    
    return {
      users: result.users.map(user => ({
        ...user,
        roles: user.roles.map((roleName: string) => {
          return roleMap[roleName] || { id: 0, name: roleName, displayName: roleName };
        })
      })),
      pagination: {
        page: query.page || 1,
        limit: query.limit || 10,
        total: result.total,
        pages: Math.ceil(result.total / (query.limit || 10))
      }
    };
  }

  // 获取用户详情
  static async getUserById(id: number) {
    const user = await UserRepository.findById(id);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }
    
    // 定义角色映射
    const roleMap: Record<string, { id: number; name: string; displayName: string }> = {
      'admin': { id: 1, name: 'admin', displayName: '管理员' },
      'project_manager': { id: 2, name: 'project_manager', displayName: '项目经理' },
      'dev_manager': { id: 3, name: 'dev_manager', displayName: '开发经理' },
      'pl': { id: 4, name: 'pl', displayName: '技术负责人' },
      'developer': { id: 5, name: 'developer', displayName: '开发人员' }
    };
    
    return {
      ...user,
      roles: user.roles.map((roleName: string) => {
        return roleMap[roleName] || { id: 0, name: roleName, displayName: roleName };
      })
    };
  }

  // 获取所有角色
  static async getRoles() {
    return [
      { id: 1, name: 'admin', displayName: '管理员' },
      { id: 2, name: 'project_manager', displayName: '项目经理' },
      { id: 3, name: 'dev_manager', displayName: '开发经理' },
      { id: 4, name: 'pl', displayName: '技术负责人' },
      { id: 5, name: 'developer', displayName: '开发人员' }
    ];
  }

  // 创建用户
  static async createUser(userData: any) {
    // 检查用户名是否已存在
    const existingUser = await UserRepository.existsByUsername(userData.username);
    if (existingUser) {
      throw new AppError('用户名已存在', 400);
    }

    // 检查邮箱是否已存在
    const existingEmail = await UserRepository.existsByEmail(userData.email);
    if (existingEmail) {
      throw new AppError('邮箱已存在', 400);
    }

    // 获取角色信息
    const roles = await DatabaseUtils.getAll('SELECT * FROM roles');
    const roleNames = userData.roleIds.map((roleId: number) => {
      const role = roles.find((r: any) => r.id === roleId);
      return role ? role.name : 'developer';
    });

    const newUser = await UserRepository.create({
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      password: userData.password || 'password123', // 明文密码，不加密
      roles: roleNames
    });

    return {
      ...newUser,
      roles: roleNames.map((roleName: string) => {
        const role = roles.find((r: any) => r.name === roleName);
        return role || { id: 0, name: roleName, displayName: roleName };
      })
    };
  }

  // 更新用户
  static async updateUser(id: number, userData: any) {
    const existingUser = await UserRepository.findById(id);
    if (!existingUser) {
      throw new AppError('用户不存在', 404);
    }

    // 检查用户名是否已存在（排除当前用户）
    if (userData.username && userData.username !== existingUser.username) {
      const usernameExists = await UserRepository.existsByUsername(userData.username, id);
      if (usernameExists) {
        throw new AppError('用户名已存在', 400);
      }
    }

    // 检查邮箱是否已存在（排除当前用户）
    if (userData.email && userData.email !== existingUser.email) {
      const emailExists = await UserRepository.existsByEmail(userData.email, id);
      if (emailExists) {
        throw new AppError('邮箱已存在', 400);
      }
    }

    // 获取角色信息
    const roles = await DatabaseUtils.getAll('SELECT * FROM roles');
    const roleNames = userData.roleIds ? userData.roleIds.map((roleId: number) => {
      const role = roles.find((r: any) => r.id === roleId);
      return role ? role.name : 'developer';
    }) : existingUser.roles;

    const updatedUser = await UserRepository.update(id, {
      username: userData.username || existingUser.username,
      email: userData.email || existingUser.email,
      fullName: userData.fullName || existingUser.fullName,
      roles: roleNames,
      isActive: userData.isActive !== undefined ? userData.isActive : existingUser.isActive
    });

    return {
      ...updatedUser,
      roles: roleNames.map((roleName: string) => {
        const role = roles.find((r: any) => r.name === roleName);
        return role || { id: 0, name: roleName, displayName: roleName };
      })
    };
  }

  // 删除用户
  static async deleteUser(id: number) {
    await UserRepository.delete(id);
    return { message: '用户删除成功' };
  }

  // 分配角色
  static async assignRole(data: AssignRoleData) {
    const user = await UserRepository.findById(data.userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    const role = await DatabaseUtils.getOne('SELECT * FROM roles WHERE id = ?', [data.roleId]);
    if (!role) {
      throw new AppError('角色不存在', 404);
    }

    if (!user.roles.includes(role.name)) {
      const newRoles = [...user.roles, role.name];
      await UserRepository.update(data.userId, {
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles: newRoles,
        isActive: user.isActive
      });
    }

    return { message: '角色分配成功' };
  }

  // 移除角色
  static async removeRole(userId: number, roleId: number) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    const role = await DatabaseUtils.getOne('SELECT * FROM roles WHERE id = ?', [roleId]);
    if (!role) {
      throw new AppError('角色不存在', 404);
    }

    const roleIndex = user.roles.indexOf(role.name);
    if (roleIndex > -1) {
      const newRoles = user.roles.filter((r: string) => r !== role.name);
      await UserRepository.update(userId, {
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles: newRoles,
        isActive: user.isActive
      });
      return { message: '角色移除成功' };
    }

    return { message: '用户没有该角色' };
  }

  // 更新用户状态
  static async updateUserStatus(userId: number, isActive: boolean) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    await UserRepository.setActive(userId, isActive);
    return { message: `用户已${isActive ? '启用' : '禁用'}` };
  }

  // 修改密码
  static async changePassword(userId: number, oldPassword: string, newPassword: string) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    if (user.password !== oldPassword) {
      throw new AppError('原密码错误', 400);
    }

    await UserRepository.updatePassword(userId, newPassword);
    return { message: '密码修改成功' };
  }

  // 用户登录
  static async login(username: string, password: string) {
    const user = await UserRepository.findByUsername(username);
    if (!user) {
      throw new AppError('用户名或密码错误', 401);
    }

    if (user.password !== password) {
      throw new AppError('用户名或密码错误', 401);
    }

    if (!user.isActive) {
      throw new AppError('用户已被禁用', 401);
    }

    // 获取角色信息
    const roles = await DatabaseUtils.getAll('SELECT * FROM roles');

    return {
      ...user,
      roles: user.roles.map((roleName: string) => {
        const role = roles.find((r: any) => r.name === roleName);
        return role || { id: 0, name: roleName, displayName: roleName };
      })
    };
  }
}