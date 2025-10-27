// 项目管理控制器
import { Request, Response } from 'express';
import { ProjectService } from '../services/projectService';
import { asyncHandler } from '../middleware/errorHandler';
import { logInfo, logError, logBusiness } from '../lib/logger';

export class ProjectController {
  // 获取项目列表
  static getProjects = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page, limit, search, status, priority } = req.query;
    const currentUser = req.user;

    console.log(`\n📋 获取项目列表:`);
    console.log(`👤 用户: ${currentUser?.username || '匿名'}`);
    console.log(`🔍 搜索: ${search || '无'}`);
    console.log(`📊 状态: ${status || '全部'}`);
    console.log(`⚡ 优先级: ${priority || '全部'}`);
    console.log(`📄 分页: ${page || 1}/${limit || 10}`);

    logBusiness('Get Projects List', currentUser?.id, { search, status, priority, page, limit });

    try {
      const result = await ProjectService.getProjects({
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        search: search as string,
        status: status as string,
        priority: priority as string,
        currentUser // 传递当前用户信息用于权限过滤
      });

      console.log(`✅ 获取项目列表成功，共 ${result.projects.length} 个项目`);
      logBusiness('Get Projects Success', currentUser?.id, { count: result.projects.length });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.log(`❌ 获取项目列表失败`);
      logError('Get Projects Failed', error, { userId: currentUser?.id });
      throw error;
    }
  });

  // 获取项目详情
  static getProjectById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const projectId = parseInt(id);

    if (isNaN(projectId)) {
      res.status(400).json({
        success: false,
        message: '无效的项目ID',
        code: 400
      });
      return;
    }

    const project = await ProjectService.getProjectById(projectId);

    res.json({
      success: true,
      data: { project }
    });
  });

  // 创建项目
  static createProject = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { name, description, startDate, endDate, priority } = req.body;

    const project = await ProjectService.createProject({
      name,
      description,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      priority,
      createdBy: 1 // 默认创建者
    });

    res.status(201).json({
      success: true,
      message: '项目创建成功',
      data: { project }
    });
  });

  // 更新项目
  static updateProject = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { name, description, startDate, endDate, status, priority } = req.body;
    const projectId = parseInt(id);

    if (isNaN(projectId)) {
      res.status(400).json({
        success: false,
        message: '无效的项目ID',
        code: 400
      });
      return;
    }

    const project = await ProjectService.updateProject(projectId, {
      name,
      description,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      status,
      priority
    });

    res.json({
      success: true,
      message: '项目更新成功',
      data: { project }
    });
  });

  // 删除项目
  static deleteProject = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const projectId = parseInt(id);

    if (isNaN(projectId)) {
      res.status(400).json({
        success: false,
        message: '无效的项目ID',
        code: 400
      });
      return;
    }

    await ProjectService.deleteProject(projectId);

    res.json({
      success: true,
      message: '项目删除成功'
    });
  });

  // 获取所有项目甘特图数据
  static getAllGanttData = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const currentUser = req.user;
    const result = await ProjectService.getGanttData(undefined, currentUser);

    res.json({
      success: true,
      data: result
    });
  });

  // 获取单个项目甘特图数据
  static getGanttData = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const projectId = parseInt(id);
    const currentUser = req.user;
    
    console.log(`\n📊 获取项目甘特图数据:`);
    console.log(`👤 用户: ${currentUser?.username || '匿名'}`);
    console.log(`🆔 项目ID: ${projectId}`);

    logBusiness('Get Project Gantt Data', currentUser?.id, { projectId });

    if (isNaN(projectId)) {
      console.log(`❌ 无效的项目ID: ${id}`);
      logError('Invalid Project ID', new Error('Invalid project ID'), { projectId: id });
      res.status(400).json({
        success: false,
        message: '无效的项目ID',
        code: 400
      });
      return;
    }

    try {
      const result = await ProjectService.getGanttData(projectId, currentUser);
      
      console.log(`✅ 获取项目甘特图数据成功，项目: ${(result as any).project?.name}`);
      logBusiness('Get Project Gantt Success', currentUser?.id, { projectId, taskCount: (result as any).tasks?.length });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.log(`❌ 获取项目甘特图数据失败，项目ID: ${projectId}`);
      logError('Get Project Gantt Failed', error, { projectId, userId: currentUser?.id });
      throw error;
    }
  });
}