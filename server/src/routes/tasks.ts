// 任务管理路由
import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { validateRequest, validationSchemas } from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取任务列表
router.get('/',
  TaskController.getTasks
);

// 获取任务详情
router.get('/:id',
  TaskController.getTaskById
);

// 创建任务
router.post('/',
  validateRequest(validationSchemas.createTask),
  TaskController.createTask
);

// 更新任务
router.put('/:id',
  validateRequest(validationSchemas.updateTask),
  TaskController.updateTask
);

// 更新任务进度
router.put('/:id/progress',
  validateRequest(validationSchemas.updateTaskProgress),
  TaskController.updateTaskProgress
);

// 删除任务
router.delete('/:id',
  TaskController.deleteTask
);

export default router;
