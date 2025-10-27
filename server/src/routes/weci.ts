import express from 'express';
import { ProjectRepository } from '../database/repositories/ProjectRepository';
import { authenticateToken } from '../middleware/auth';
import { validateWeCILink } from '../middleware/validation';
import { errorHandler } from '../middleware/errorHandler';

const router = express.Router();

// 获取项目的WeCI链接列表
router.get('/projects/:projectId/weci', authenticateToken, async (req, res) => {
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
      data: project.weciLinks || []
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 添加WeCI链接
router.post('/projects/:projectId/weci', authenticateToken, validateWeCILink, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const weciData = req.body;
    
    // 检查用户权限（仅开发经理和PL可以编辑）
    const user = req.user;
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    // 检查权限
    const canEdit = user?.roles?.includes('admin') || 
                   user?.roles?.includes('project_manager') ||
                   user?.roles?.includes('project_leader') ||
                   project.pm?.id === user?.id ||
                   project.pl?.id === user?.id;
    
    if (!canEdit) {
      res.status(403).json({
        success: false,
        message: '权限不足，仅开发经理和PL可以编辑WeCI链接'
      });
      return;
    }
    
    // 生成新WeCI链接ID
    const weciLinks = project.weciLinks || [];
    const newWeCILinkId = weciLinks.length > 0 ? Math.max(...weciLinks.map(w => w.id)) + 1 : 1;
    
    const newWeCILink = {
      id: newWeCILinkId,
      ...weciData
    };
    
    // 更新项目WeCI链接
    const updatedWeCILinks = [...weciLinks, newWeCILink];
    await ProjectRepository.updateWeCILinks(projectId, updatedWeCILinks);
    
    res.status(201).json({
      success: true,
      data: newWeCILink,
      message: 'WeCI链接添加成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 更新WeCI链接
router.put('/projects/:projectId/weci/:weciId', authenticateToken, validateWeCILink, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const weciId = parseInt(req.params.weciId);
    const updateData = req.body;
    
    // 检查用户权限
    const user = req.user;
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    const canEdit = user?.roles?.includes('admin') || 
                   user?.roles?.includes('project_manager') ||
                   user?.roles?.includes('project_leader') ||
                   project.pm?.id === user?.id ||
                   project.pl?.id === user?.id;
    
    if (!canEdit) {
      res.status(403).json({
        success: false,
        message: '权限不足，仅开发经理和PL可以编辑WeCI链接'
      });
      return;
    }
    
    // 更新WeCI链接
    const updatedWeCILink = await ProjectRepository.updateWeCILinkById(projectId, weciId, updateData);
    
    if (!updatedWeCILink) {
      res.status(404).json({
        success: false,
        message: 'WeCI链接不存在'
      });
      return;
    }
    
    res.json({
      success: true,
      data: updatedWeCILink,
      message: 'WeCI链接更新成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

// 删除WeCI链接
router.delete('/projects/:projectId/weci/:weciId', authenticateToken, async (req, res): Promise<void> => {
  try {
    const projectId = parseInt(req.params.projectId);
    const weciId = parseInt(req.params.weciId);
    
    // 检查用户权限
    const user = req.user;
    const project = await ProjectRepository.findById(projectId);
    
    if (!project) {
      res.status(404).json({
        success: false,
        message: '项目不存在'
      });
      return;
    }
    
    const canEdit = user?.roles?.includes('admin') || 
                   user?.roles?.includes('project_manager') ||
                   user?.roles?.includes('project_leader') ||
                   project.pm?.id === user?.id ||
                   project.pl?.id === user?.id;
    if (!canEdit) {
      res.status(403).json({
        success: false,
        message: '权限不足，仅开发经理和PL可以删除WeCI链接'
      });
      return;
    }
    
    // 删除WeCI链接
    await ProjectRepository.deleteWeCILink(projectId, weciId);
    
    res.json({
      success: true,
      message: 'WeCI链接删除成功'
    });
  } catch (error) {
    errorHandler(error as Error, req, res, () => {});
  }
});

export default router;
