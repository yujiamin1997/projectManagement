// 任务进度记录控制器
import { Request, Response } from 'express';
import { TaskProgressService } from '../services/taskProgressService';
import { asyncHandler } from '../middleware/errorHandler';
import { logInfo, logError, logBusiness } from '../lib/logger';

export class TaskProgressController {
  // 获取任务的进度记录
  static getTaskProgressRecords = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { taskId } = req.params;
    const taskIdNum = parseInt(taskId);
    
    console.log(`\n📊 获取任务进度记录:`);
    console.log(`🆔 任务ID: ${taskIdNum}`);
    console.log(`👤 用户: ${req.user?.username || '匿名'}`);

    logBusiness('Get Task Progress Records', req.user?.id, { taskId: taskIdNum });

    if (isNaN(taskIdNum)) {
      console.log(`❌ 无效的任务ID: ${taskId}`);
      logError('Invalid Task ID', new Error('Invalid task ID'), { taskId });
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    try {
      const records = await TaskProgressService.getTaskProgressRecords(taskIdNum);
      
      console.log(`✅ 获取任务进度记录成功，共 ${records.length} 条记录`);
      logBusiness('Get Task Progress Records Success', req.user?.id, { taskId: taskIdNum, count: records.length });

      res.json({
        success: true,
        data: records
      });
    } catch (error) {
      console.log(`❌ 获取任务进度记录失败，任务ID: ${taskIdNum}`);
      logError('Get Task Progress Records Failed', error, { taskId: taskIdNum, userId: req.user?.id });
      throw error;
    }
  });

  // 获取用户的所有进度记录
  static getUserProgressRecords = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const { limit } = req.query;
    const userIdNum = parseInt(userId);
    const limitNum = limit ? parseInt(limit as string) : 50;
    const currentUser = req.user;
    
    console.log(`\n📊 获取用户进度记录:`);
    console.log(`🆔 目标用户ID: ${userIdNum}`);
    console.log(`👤 当前用户: ${currentUser?.username || '匿名'}`);
    console.log(`📄 限制数量: ${limitNum}`);

    logBusiness('Get User Progress Records', req.user?.id, { userId: userIdNum, limit: limitNum });

    if (isNaN(userIdNum)) {
      console.log(`❌ 无效的用户ID: ${userId}`);
      logError('Invalid User ID', new Error('Invalid user ID'), { userId });
      res.status(400).json({
        success: false,
        message: '无效的用户ID',
        code: 400
      });
      return;
    }

    // 权限控制：检查当前用户是否有权限查看指定用户的进度记录
    if (currentUser) {
      const userRoles = currentUser.roles || [];
      
      // 管理员可以查看任何用户的进度记录
      if (userRoles.includes('admin')) {
        console.log(`🔑 管理员 ${currentUser.username} 可以查看用户 ${userIdNum} 的进度记录`);
      }
      // 用户只能查看自己的进度记录
      else if (currentUser.id !== userIdNum) {
        console.log(`❌ 用户 ${currentUser.username} 无权查看用户 ${userIdNum} 的进度记录`);
        logError('Unauthorized Access', new Error('User cannot view other user progress'), { 
          currentUserId: currentUser.id, 
          targetUserId: userIdNum 
        });
        res.status(403).json({
          success: false,
          message: '无权查看其他用户的进度记录',
          code: 403
        });
        return;
      } else {
        console.log(`✅ 用户 ${currentUser.username} 查看自己的进度记录`);
      }
    }

    try {
      const records = await TaskProgressService.getUserProgressRecords(userIdNum, limitNum);
      
      console.log(`✅ 获取用户进度记录成功，共 ${records.length} 条记录`);
      logBusiness('Get User Progress Records Success', req.user?.id, { userId: userIdNum, count: records.length });

      res.json({
        success: true,
        data: records
      });
    } catch (error) {
      console.log(`❌ 获取用户进度记录失败，用户ID: ${userIdNum}`);
      logError('Get User Progress Records Failed', error, { userId: userIdNum, currentUserId: req.user?.id });
      throw error;
    }
  });

  // 获取所有进度记录（分页）
  static getAllProgressRecords = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = req.query;
    const pageNum = page ? parseInt(page as string) : 1;
    const limitNum = limit ? parseInt(limit as string) : 20;
    
    console.log(`\n📊 获取所有进度记录:`);
    console.log(`📄 页码: ${pageNum}`);
    console.log(`📄 每页数量: ${limitNum}`);
    console.log(`👤 用户: ${req.user?.username || '匿名'}`);

    logBusiness('Get All Progress Records', req.user?.id, { page: pageNum, limit: limitNum });

    try {
      const result = await TaskProgressService.getAllProgressRecords(pageNum, limitNum, req.user);
      
      console.log(`✅ 获取所有进度记录成功，共 ${result.records.length} 条记录`);
      logBusiness('Get All Progress Records Success', req.user?.id, { 
        page: pageNum, 
        limit: limitNum, 
        count: result.records.length,
        total: result.pagination.total
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.log(`❌ 获取所有进度记录失败`);
      logError('Get All Progress Records Failed', error, { userId: req.user?.id });
      throw error;
    }
  });

  // 创建进度记录
  static createProgressRecord = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { taskId, oldProgress, newProgress, description } = req.body;
    const currentUser = req.user;
    
    console.log(`\n📝 创建进度记录:`);
    console.log(`🆔 任务ID: ${taskId}`);
    console.log(`📊 进度: ${oldProgress}% → ${newProgress}%`);
    console.log(`📝 描述: ${description}`);
    console.log(`👤 用户: ${currentUser?.username || '匿名'}`);
    console.log(`🆔 用户ID: ${currentUser?.id || '未设置'}`);
    console.log(`📋 请求头 x-user-id: ${req.headers['x-user-id']}`);
    console.log(`🔑 Authorization: ${req.headers['authorization']}`);

    logBusiness('Create Progress Record', currentUser?.id, { 
      taskId, 
      oldProgress, 
      newProgress, 
      description 
    });

    if (!taskId || oldProgress === undefined || newProgress === undefined || !description) {
      console.log(`❌ 缺少必要参数`);
      logError('Missing Required Parameters', new Error('Missing required parameters'), { 
        taskId, 
        oldProgress, 
        newProgress, 
        description 
      });
      res.status(400).json({
        success: false,
        message: '缺少必要参数',
        code: 400
      });
      return;
    }

    try {
      const record = await TaskProgressService.createProgressRecord({
        taskId: parseInt(taskId),
        userId: currentUser?.id || 1,
        oldProgress: parseInt(oldProgress),
        newProgress: parseInt(newProgress),
        description
      });
      
      console.log(`✅ 创建进度记录成功，记录ID: ${record.id}`);
      logBusiness('Create Progress Record Success', currentUser?.id, { 
        recordId: record.id, 
        taskId, 
        oldProgress, 
        newProgress 
      });

      res.json({
        success: true,
        data: record,
        message: '进度记录创建成功'
      });
    } catch (error) {
      console.log(`❌ 创建进度记录失败，任务ID: ${taskId}`);
      logError('Create Progress Record Failed', error, { 
        taskId, 
        userId: currentUser?.id 
      });
      throw error;
    }
  });

  // 获取任务进度统计
  static getTaskProgressStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { taskId } = req.params;
    const taskIdNum = parseInt(taskId);
    
    console.log(`\n📊 获取任务进度统计:`);
    console.log(`🆔 任务ID: ${taskIdNum}`);
    console.log(`👤 用户: ${req.user?.username || '匿名'}`);

    logBusiness('Get Task Progress Stats', req.user?.id, { taskId: taskIdNum });

    if (isNaN(taskIdNum)) {
      console.log(`❌ 无效的任务ID: ${taskId}`);
      logError('Invalid Task ID', new Error('Invalid task ID'), { taskId });
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    try {
      const stats = await TaskProgressService.getTaskProgressStats(taskIdNum);
      
      console.log(`✅ 获取任务进度统计成功`);
      logBusiness('Get Task Progress Stats Success', req.user?.id, { 
        taskId: taskIdNum, 
        totalRecords: stats.totalRecords 
      });

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.log(`❌ 获取任务进度统计失败，任务ID: ${taskIdNum}`);
      logError('Get Task Progress Stats Failed', error, { 
        taskId: taskIdNum, 
        userId: req.user?.id 
      });
      throw error;
    }
  });

  // 获取今日进度更新
  static getTodayProgressUpdates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    console.log(`\n📊 获取今日进度更新:`);
    console.log(`👤 用户: ${req.user?.username || '匿名'}`);

    logBusiness('Get Today Progress Updates', req.user?.id);

    try {
      const records = await TaskProgressService.getTodayProgressUpdates(req.user);
      
      console.log(`✅ 获取今日进度更新成功，共 ${records.length} 条记录`);
      logBusiness('Get Today Progress Updates Success', req.user?.id, { count: records.length });

      res.json({
        success: true,
        data: records
      });
    } catch (error) {
      console.log(`❌ 获取今日进度更新失败`);
      logError('Get Today Progress Updates Failed', error, { userId: req.user?.id });
      throw error;
    }
  });
}
