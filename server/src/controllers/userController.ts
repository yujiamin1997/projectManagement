// 用户管理控制器
import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { asyncHandler } from '../middleware/errorHandler';

export class UserController {
  // 获取用户列表
  static getUsers = asyncHandler(async (req: Request, res: Response) => {
    const { page, limit, search, role } = req.query;

    const result = await UserService.getUsers({
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      search: search as string,
      role: role as string
    });

    res.json({
      success: true,
      data: result
    });
  });

  // 获取用户详情
  static getUserById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      res.status(400).json({
        success: false,
        message: '无效的用户ID',
        code: 400
      });
      return;
    }

    const user = await UserService.getUserById(userId);

    res.json({
      success: true,
      data: { user }
    });
  });

  // 分配角色
  static assignRole = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { roleId } = req.body;
    const assignedBy = (req as any).user.id;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      res.status(400).json({
        success: false,
        message: '无效的用户ID',
        code: 400
      });
      return;
    }

    const result = await UserService.assignRole({
      userId,
      roleId,
      assignedBy
    });

    res.json({
      success: true,
      message: '角色分配成功',
      data: result
    });
  });

  // 移除角色
  static removeRole = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id, roleId } = req.params;
    const userId = parseInt(id);
    const roleIdNum = parseInt(roleId);

    if (isNaN(userId) || isNaN(roleIdNum)) {
      res.status(400).json({
        success: false,
        message: '无效的用户ID或角色ID',
        code: 400
      });
      return;
    }

    const result = await UserService.removeRole(userId, roleIdNum);

    res.json({
      success: true,
      message: result.message
    });
  });

  // 更新用户状态
  static updateUserStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { isActive } = req.body;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      res.status(400).json({
        success: false,
        message: '无效的用户ID',
        code: 400
      });
      return;
    }

    const result = await UserService.updateUserStatus(userId, isActive);

    res.json({
      success: true,
      message: result.message
    });
  });

  // 获取所有角色
  static getRoles = asyncHandler(async (req: Request, res: Response) => {
    const roles = await UserService.getRoles();

    res.json({
      success: true,
      data: { roles }
    });
  });
}
