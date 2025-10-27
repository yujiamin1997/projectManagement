// 用户管理路由
import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { validateRequest, validationSchemas } from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 所有用户管理路由都需要管理员权限
router.use(authenticateToken);

// 获取用户列表
router.get('/',
  UserController.getUsers
);

// 获取用户详情
router.get('/:id',
  UserController.getUserById
);

// 分配角色
router.post('/:id/roles',
  validateRequest(validationSchemas.assignRole),
  UserController.assignRole
);

// 移除角色
router.delete('/:id/roles/:roleId',
  UserController.removeRole
);

// 更新用户状态
router.put('/:id/status',
  UserController.updateUserStatus
);

// 获取所有角色
router.get('/roles/all',
  UserController.getRoles
);

export default router;
