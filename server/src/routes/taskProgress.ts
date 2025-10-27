// 任务进度记录路由
import { Router } from 'express';
import { TaskProgressController } from '../controllers/taskProgressController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, validationSchemas } from '../middleware/validation';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取任务的进度记录
router.get('/tasks/:taskId/progress', TaskProgressController.getTaskProgressRecords);

// 获取用户的所有进度记录
router.get('/users/:userId/progress', TaskProgressController.getUserProgressRecords);

// 获取所有进度记录（分页）
router.get('/progress', TaskProgressController.getAllProgressRecords);

// 创建进度记录
router.post('/progress', 
  validateRequest(validationSchemas.createProgressRecord),
  TaskProgressController.createProgressRecord
);

// 获取任务进度统计
router.get('/tasks/:taskId/progress/stats', TaskProgressController.getTaskProgressStats);

// 获取今日进度更新
router.get('/progress/today', TaskProgressController.getTodayProgressUpdates);

export default router;
