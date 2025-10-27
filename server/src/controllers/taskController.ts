// 任务管理控制器
import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { asyncHandler } from '../middleware/errorHandler';

export class TaskController {
  // 获取任务列表
  static getTasks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page, limit, search, status, priority, projectId, assigneeId, isProjectDetail } = req.query;
    const currentUser = req.user; // 获取当前用户信息

    const result = await TaskService.getTasks({
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      search: search as string,
      status: status as string,
      priority: priority as string,
      projectId: projectId ? parseInt(projectId as string) : undefined,
      assigneeId: assigneeId ? parseInt(assigneeId as string) : undefined,
      currentUser, // 传递当前用户信息
      isProjectDetail: isProjectDetail === 'true' // 传递项目详情页标识
    });

    res.json({
      success: true,
      data: result
    });
  });

  // 获取任务详情
  static getTaskById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const taskId = parseInt(id);

    if (isNaN(taskId)) {
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    const task = await TaskService.getTaskById(taskId);

    res.json({
      success: true,
      data: { task }
    });
  });

  // 创建任务
  static createTask = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { name, description, startDate, endDate, priority, projectId, assignedTo } = req.body;

    const task = await TaskService.createTask({
      name,
      description,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      priority,
      projectId,
      assignedTo,
      createdBy: 1 // 默认创建者
    });

    res.status(201).json({
      success: true,
      message: '任务创建成功',
      data: { task }
    });
  });

  // 更新任务
  static updateTask = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { name, description, startDate, endDate, priority, assignedTo } = req.body;
    const taskId = parseInt(id);

    if (isNaN(taskId)) {
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    const task = await TaskService.updateTask(taskId, {
      name,
      description,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      priority,
      assignedTo
    });

    res.json({
      success: true,
      message: '任务更新成功',
      data: { task }
    });
  });

  // 更新任务进度
  static updateTaskProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { progress, status, notes } = req.body;
    const taskId = parseInt(id);
    const currentUser = req.user;

    if (isNaN(taskId)) {
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    // 权限控制：检查用户是否有权限更新该任务的进度
    if (currentUser) {
      const userRoles = currentUser.roles || [];
      
      // 管理员可以更新任何任务的进度
      if (userRoles.includes('admin')) {
        console.log(`🔑 管理员 ${currentUser.username} 可以更新任务 ${taskId} 的进度`);
      } else {
        // 其他用户只能更新分配给自己的任务进度
        const task = await TaskService.getTaskById(taskId);
        
        if (!task) {
          res.status(404).json({
            success: false,
            message: '任务不存在',
            code: 404
          });
          return;
        }

        // 检查任务是否分配给当前用户
        if (!task.assignee || task.assignee.id !== currentUser.id) {
          console.log(`❌ 用户 ${currentUser.username} 无权更新任务 ${taskId} 的进度，任务分配给用户 ${task.assignee?.id || '无'}`);
          res.status(403).json({
            success: false,
            message: '无权更新该任务的进度',
            code: 403
          });
          return;
        }

        console.log(`✅ 用户 ${currentUser.username} 可以更新任务 ${taskId} 的进度`);
      }
    }

    const task = await TaskService.updateTaskProgress(taskId, {
      progress,
      status,
      notes
    });

    res.json({
      success: true,
      message: '任务进度更新成功',
      data: { task }
    });
  });

  // 删除任务
  static deleteTask = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const taskId = parseInt(id);

    if (isNaN(taskId)) {
      res.status(400).json({
        success: false,
        message: '无效的任务ID',
        code: 400
      });
      return;
    }

    await TaskService.deleteTask(taskId);

    res.json({
      success: true,
      message: '任务删除成功'
    });
  });
}