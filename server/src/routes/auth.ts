// 认证路由
import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { validateRequest, validationSchemas } from '../middleware/validation';

const router = Router();

// 用户注册
router.post('/register', 
  validateRequest(validationSchemas.register),
  AuthController.register
);

// 用户登录
router.post('/login',
  validateRequest(validationSchemas.login),
  AuthController.login
);

// 获取当前用户信息
router.get('/me',
  AuthController.getCurrentUser
);

// 修改密码
router.put('/change-password',
  validateRequest(validationSchemas.changePassword),
  AuthController.changePassword
);

// 登出
router.post('/logout',
  AuthController.logout
);

export default router;
