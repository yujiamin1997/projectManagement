// 项目管理服务
import { AppError } from '../middleware/errorHandler';
import { ProjectRepository } from '../database/repositories/ProjectRepository';
import { TaskRepository } from '../database/repositories/TaskRepository';


export interface ProjectListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  userId?: number;
  currentUser?: {
    id: number;
    username: string;
    roles: string[];
  };
}

export interface CreateProjectData {
  name: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  priority?: string;
  createdBy: number;
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  status?: string;
  priority?: string;
}

export class ProjectService {
  // 获取项目列表
  static async getProjects(query: ProjectListQuery) {
    const result = await ProjectRepository.findAll(query);
    
    // 根据用户权限过滤项目
    let filteredProjects = result.projects;
    
    if (query.currentUser) {
      const currentUser = query.currentUser;
      
      // 管理员可以看到所有项目
      if (currentUser.roles.includes('admin')) {
        console.log(`🔑 管理员用户 ${currentUser.username} 可以看到所有项目`);
      } else {
        // 其他用户只能看到自己参与的项目
        filteredProjects = result.projects.filter(project => {
          const isProjectMember = project.teamMembers?.includes(currentUser.id) || 
                                 project.pmId === currentUser.id || 
                                 project.plId === currentUser.id ||
                                 project.createdBy === currentUser.id;
          
          if (isProjectMember) {
            console.log(`✅ 用户 ${currentUser.username} 可以访问项目: ${project.name}`);
          } else {
            console.log(`❌ 用户 ${currentUser.username} 无法访问项目: ${project.name}`);
          }
          
          return isProjectMember;
        });
        
        console.log(`📊 用户 ${currentUser.username} 可见项目数量: ${filteredProjects.length}/${result.projects.length}`);
      }
    }
    
    return {
      projects: filteredProjects,
      pagination: {
        page: query.page || 1,
        limit: query.limit || 10,
        total: filteredProjects.length,
        pages: Math.ceil(filteredProjects.length / (query.limit || 10))
      }
    };
  }

  // 获取项目详情
  static async getProjectById(id: number) {
    const project = await ProjectRepository.findById(id);
    if (!project) {
      throw new AppError('项目不存在', 404);
    }
    return project;
  }

  // 创建项目
  static async createProject(data: CreateProjectData) {
    // 检查项目名称是否已存在
    const existingProject = await ProjectRepository.existsByName(data.name);
    if (existingProject) {
      throw new AppError('项目名称已存在', 400);
    }

    const newProject = await ProjectRepository.create({
      name: data.name,
      description: data.description || '',
      startDate: data.startDate?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
      endDate: data.endDate?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
      priority: (data.priority || 'MEDIUM') as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
      pmId: (data as any).pmId,
      plId: (data as any).plId
    });

    return newProject;
  }

  // 更新项目
  static async updateProject(id: number, data: UpdateProjectData) {
    const existingProject = await ProjectRepository.findById(id);
    if (!existingProject) {
      throw new AppError('项目不存在', 404);
    }

    // 检查项目名称是否已存在（排除当前项目）
    if (data.name && data.name !== existingProject.name) {
      const nameExists = await ProjectRepository.existsByName(data.name, id);
      if (nameExists) {
        throw new AppError('项目名称已存在', 400);
      }
    }

    const updatedProject = await ProjectRepository.update(id, {
      name: data.name || existingProject.name,
      description: data.description || existingProject.description,
      startDate: data.startDate?.toISOString().split('T')[0] || existingProject.startDate,
      endDate: data.endDate?.toISOString().split('T')[0] || existingProject.endDate,
      status: (data.status || existingProject.status) as 'ACTIVE' | 'INACTIVE' | 'COMPLETED' | 'CANCELLED',
      priority: (data.priority || existingProject.priority) as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
      pmId: (data as any).pmId !== undefined ? (data as any).pmId : existingProject.pm?.id,
      plId: (data as any).plId !== undefined ? (data as any).plId : existingProject.pl?.id
    });

    return updatedProject;
  }

  // 删除项目
  static async deleteProject(id: number) {
    const project = await ProjectRepository.findById(id);
    if (!project) {
      throw new AppError('项目不存在', 404);
    }

    // 删除项目（外键约束会自动删除相关任务）
    await ProjectRepository.delete(id);
    
    return { message: '项目删除成功' };
  }

  // 获取甘特图数据
  static async getGanttData(projectId?: number, currentUser?: { id: number; username: string; roles: string[] }) {
    if (projectId) {
      // 获取单个项目的甘特图数据
      const project = await ProjectRepository.findById(projectId);
      if (!project) {
        throw new AppError('项目不存在', 404);
      }
      
      // 检查用户权限
      if (currentUser && !currentUser.roles.includes('admin')) {
        const isProjectMember = project.teamMembers?.includes(currentUser.id) || 
                               project.pmId === currentUser.id || 
                               project.plId === currentUser.id ||
                               project.createdBy === currentUser.id;
        
        if (!isProjectMember) {
          throw new AppError('无权限访问该项目', 403);
        }
      }
      
      const tasks = await TaskRepository.findByProject(projectId);
      
      return {
        project: {
          ...project,
          pm: project.pm,
          pl: project.pl
        },
        tasks: tasks.map(task => ({
          id: task.id,
          name: task.name,
          description: task.description,
          startDate: task.startDate,
          endDate: task.endDate,
          progress: task.progress,
          status: task.status,
          priority: task.priority,
          assignee: task.assignee,
          creator: task.creator,
          blockReason: task.blockReason,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
          pm: project.pm,
          pl: project.pl
        }))
      };
    } else {
      // 获取所有项目的甘特图数据
      const projects = await ProjectRepository.findAll({ limit: 1000 });
      
      // 根据用户权限过滤项目
      let filteredProjects = projects.projects;
      if (currentUser && !currentUser.roles.includes('admin')) {
        filteredProjects = projects.projects.filter(project => {
          return project.teamMembers?.includes(currentUser.id) || 
                 project.pmId === currentUser.id || 
                 project.plId === currentUser.id ||
                 project.createdBy === currentUser.id;
        });
      }
      
      const projectTasks = await Promise.all(
        filteredProjects.map(async (project) => {
          const tasks = await TaskRepository.findByProject(project.id);
          
          return {
            project: {
              ...project,
              pm: project.pm,
              pl: project.pl
            },
            tasks: tasks.map(task => ({
              id: task.id,
              name: task.name,
              description: task.description,
              startDate: task.startDate,
              endDate: task.endDate,
              progress: task.progress,
              status: task.status,
              priority: task.priority,
              assignee: task.assignee,
              creator: task.creator,
              blockReason: task.blockReason,
              createdAt: task.createdAt,
              updatedAt: task.updatedAt,
              pm: project.pm,
              pl: project.pl
            }))
          };
        })
      );
      
      return projectTasks;
    }
  }

  // 获取项目统计
  static async getProjectStats() {
    const projects = await ProjectRepository.findAll({ limit: 1000 });
    const tasks = await TaskRepository.findAll({ limit: 1000 });
    
    const totalProjects = projects.total;
    const activeProjects = projects.projects.filter(p => p.status === 'ACTIVE').length;
    const completedProjects = projects.projects.filter(p => p.status === 'COMPLETED').length;
    const totalTasks = tasks.total;
    const completedTasks = tasks.tasks.filter(t => t.status === 'COMPLETED').length;

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      completedTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
    };
  }
}
