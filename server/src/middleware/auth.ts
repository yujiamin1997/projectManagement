import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getUsers } from '../database/jsonDatabase';

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const userId = req.headers['x-user-id'] as string;
  
  console.log(`🔐 认证中间件 - Token: ${token}, UserID: ${userId}`);
  
  if (!token) {
    req.user = undefined;
    next();
    return;
  }

  try {
    // 优先使用 x-user-id 请求头获取用户信息
    if (userId) {
      const users = getUsers();
      const user = users.find((u: any) => u.id === parseInt(userId));
      
      console.log(`👤 通过 x-user-id 查找用户: ${userId}, 找到用户: ${user ? user.username : '未找到'}`);
      
      if (user) {
        req.user = {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles
        };
        console.log(`✅ 用户认证成功: ${user.username} (ID: ${user.id})`);
        next();
        return;
      }
    }

    // 如果没有 x-user-id 或用户不存在，则根据 token 类型处理
    if (token === 'simple-token') {
      // simple-token 但没有用户ID，使用默认admin
      console.log(`⚠️ 使用 simple-token 但无用户ID，默认使用管理员`);
      req.user = {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        fullName: '管理员',
        roles: ['admin']
      };
    } else {
      // JWT token，从token中解析用户ID
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      const users = getUsers();
      const user = users.find((u: any) => u.id === decoded.userId);
      
      console.log(`🔑 JWT Token 解析用户ID: ${decoded.userId}, 找到用户: ${user ? user.username : '未找到'}`);
      
      if (user) {
        req.user = {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles
        };
      } else {
        req.user = undefined;
      }
    }
    
    next();
  } catch (error) {
    console.log('Token验证失败:', error);
    req.user = undefined;
    next();
  }
};
