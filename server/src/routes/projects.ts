// 项目管理路由
import { Router } from 'express';
import { ProjectController } from '../controllers/projectController';
import { validateRequest, validationSchemas, validateBranch } from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';
import { ProjectRepository } from '../database/repositories/ProjectRepository';
import { errorHandler } from '../middleware/errorHandler';

const router = Router();

// 获取项目列表
router.get('/',
  authenticateToken,
  ProjectController.getProjects
);

// 获取甘特图数据
router.get('/gantt',
  authenticateToken,
  ProjectController.getAllGanttData
);

// 获取单个项目甘特图数据
router.get('/:id/gantt',
  authenticateToken,
  ProjectController.getGanttData
);

// 获取项目详情
router.get('/:id',
  authenticateToken,
  ProjectController.getProjectById
);

// 创建项目
router.post('/',
  authenticateToken,
  validateRequest(validationSchemas.createProject),
  ProjectController.createProject
);

// 更新项目
router.put('/:id',
  authenticateToken,
  validateRequest(validationSchemas.updateProject),
  ProjectController.updateProject
);

// 删除项目
router.delete('/:id',
  authenticateToken,
  ProjectController.deleteProject
);

// ==================== 分支管理路由 ====================

// 获取项目的分支列表
router.get('/:projectId/branches', authenticateToken, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    res.json({
      success: true,
      data: project.branches || []
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 添加分支
router.post('/:projectId/branches', authenticateToken, validateBranch, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const branchData = req.body;
    
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    // 所有用户都可以进行分支操作
    // 权限检查已移除，允许所有用户操作
    
    // 生成新分支ID
    const branches = project.branches || [];
    const newBranchId = branches.length > 0 ? Math.max(...branches.map(b => b.id)) + 1 : 1;
    
    const newBranch = {
      id: newBranchId,
      ...branchData
    };
    
    // 更新项目分支
    const updatedBranches = [...branches, newBranch];
    await ProjectRepository.updateBranch(projectId, updatedBranches);
    
    res.status(201).json({
      success: true,
      data: newBranch,
      message: '分支添加成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 更新分支
router.put('/:projectId/branches/:branchId', authenticateToken, validateBranch, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const branchId = parseInt(req.params.branchId);
    const updateData = req.body;
    
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    // 所有用户都可以进行分支操作
    // 权限检查已移除，允许所有用户操作
    
    // 更新分支
    const updatedBranch = await ProjectRepository.updateBranchById(projectId, branchId, updateData);
    
    if (!updatedBranch) {
      res.status(404).json({
        success: false,
        message: '分支不存在'
      });
      return;
    }
    
    res.json({
      success: true,
      data: updatedBranch,
      message: '分支更新成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 删除分支
router.delete('/:projectId/branches/:branchId', authenticateToken, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const branchId = parseInt(req.params.branchId);
    
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    // 所有用户都可以进行分支操作
    // 权限检查已移除，允许所有用户操作
    
    // 删除分支
    await ProjectRepository.deleteBranch(projectId, branchId);
    
    res.json({
      success: true,
      message: '分支删除成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

export default router;
