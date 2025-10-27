// 认证控制器
import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { asyncHandler } from '../middleware/errorHandler';
import { logInfo, logError, logBusiness } from '../lib/logger';

export class AuthController {
  // 用户注册
  static register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { username, password, email, fullName } = req.body;

    console.log(`\n📝 用户注册请求:`);
    console.log(`👤 用户名: ${username}`);
    console.log(`📧 邮箱: ${email}`);
    console.log(`👨‍💼 姓名: ${fullName}`);
    console.log(`🌐 IP: ${req.ip}`);

    logBusiness('User Registration Attempt', undefined, { username, email, fullName });

    try {
      const result = await UserService.createUser({
        username,
        password,
        email,
        fullName,
        roleIds: [4] // 默认为开发人员角色
      });

      console.log(`✅ 用户注册成功: ${username}`);
      logBusiness('User Registration Success', result.id, { username, email });

      res.status(201).json({
        success: true,
        message: '注册成功',
        data: result
      });
    } catch (error) {
      console.log(`❌ 用户注册失败: ${username}`);
      logError('User Registration Failed', error, { username, email });
      throw error;
    }
  });

  // 用户登录
  static login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { username, password } = req.body;

    console.log(`\n🔐 用户登录请求:`);
    console.log(`👤 用户名: ${username}`);
    console.log(`🌐 IP: ${req.ip}`);
    console.log(`🌍 User-Agent: ${req.get('User-Agent')}`);

    logBusiness('User Login Attempt', undefined, { username, ip: req.ip });

    try {
      const result = await UserService.login(username, password);

      console.log(`✅ 用户登录成功: ${username} (ID: ${result.id})`);
      logBusiness('User Login Success', result.id, { username });

      res.json({
        success: true,
        message: '登录成功',
        data: {
          user: result,
          token: 'simple-token' // 简单token，暂时不使用JWT
        }
      });
    } catch (error) {
      console.log(`❌ 用户登录失败: ${username}`);
      logError('User Login Failed', error, { username, ip: req.ip });
      throw error;
    }
  });

  // 获取当前用户信息
  static getCurrentUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // 返回默认用户信息
    const defaultUser = {
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      fullName: '管理员',
      roles: ['admin']
    };

    res.json({
      success: true,
      data: { user: defaultUser }
    });
  });

  // 修改密码
  static changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { oldPassword, newPassword } = req.body;
    const userId = 1; // 默认用户ID

    const result = await UserService.changePassword(userId, oldPassword, newPassword);

    res.json({
      success: true,
      message: result.message
    });
  });

  // 登出
  static logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    res.json({
      success: true,
      message: '登出成功'
    });
  });
}