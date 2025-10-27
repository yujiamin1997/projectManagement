// 项目数据访问层
import { DatabaseUtils, getProjects, setProjects } from '../jsonDatabase';
import type { Project, CreateProjectData, UpdateProjectData, ProjectListQuery, ProjectBranch, WeCILink } from '../../types';

export class ProjectRepository {
  // 根据ID查找项目
  static async findById(id: number): Promise<Project | null> {
    const projects = getProjects();
    const project = projects.find(p => p.id === id);
    if (!project) return null;
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    const creator = users.find((u: any) => u.id === project.createdBy);
    const pm = project.pmId ? users.find((u: any) => u.id === project.pmId) : null;
    const pl = project.plId ? users.find((u: any) => u.id === project.plId) : null;
    
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      startDate: project.startDate,
      endDate: project.endDate,
      status: project.status,
      priority: project.priority,
      createdBy: project.createdBy,
      pmId: project.pmId,
      plId: project.plId,
      teamMembers: project.teamMembers,
      creator: {
        id: project.createdBy,
        username: creator?.username || '',
        fullName: creator?.fullName || ''
      },
      pm: pm ? {
        id: project.pmId,
        username: pm.username,
        fullName: pm.fullName
      } : undefined,
      pl: pl ? {
        id: project.plId,
        username: pl.username,
        fullName: pl.fullName
      } : undefined,
      taskCount: project.taskCount || 0,
      completedTasks: project.completedTasks || 0,
      totalProgress: project.totalProgress || 0,
      branches: project.branches || [],
      weciLinks: project.weciLinks || [],
      createdAt: new Date(project.createdAt),
      updatedAt: new Date(project.updatedAt)
    };
  }

  // 获取项目列表
  static async findAll(query: ProjectListQuery = {}): Promise<{ projects: Project[]; total: number }> {
    const { page = 1, limit = 10, search, status, priority } = query;
    const offset = (page - 1) * limit;
    
    let projects = getProjects();
    
    // 应用搜索过滤
    if (search) {
      const searchTerm = search.toLowerCase();
      projects = projects.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.description.toLowerCase().includes(searchTerm)
      );
    }
    
    // 应用状态过滤
    if (status) {
      projects = projects.filter(p => p.status === status);
    }
    
    // 应用优先级过滤
    if (priority) {
      projects = projects.filter(p => p.priority === priority);
    }
    
    const total = projects.length;
    
    // 分页
    const paginatedProjects = projects.slice(offset, offset + limit);
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    
    const result = paginatedProjects.map(project => {
      const creator = users.find((u: any) => u.id === project.createdBy);
      const pm = project.pmId ? users.find((u: any) => u.id === project.pmId) : null;
      const pl = project.plId ? users.find((u: any) => u.id === project.plId) : null;
      
      return {
        id: project.id,
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: project.endDate,
        status: project.status,
        priority: project.priority,
        createdBy: project.createdBy,
        pmId: project.pmId,
        plId: project.plId,
        teamMembers: project.teamMembers,
        creator: {
          id: project.createdBy,
          username: creator?.username || '',
          fullName: creator?.fullName || ''
        },
        pm: pm ? {
          id: project.pmId,
          username: pm.username,
          fullName: pm.fullName
        } : undefined,
        pl: pl ? {
          id: project.plId,
          username: pl.username,
          fullName: pl.fullName
        } : undefined,
        taskCount: project.taskCount || 0,
        completedTasks: project.completedTasks || 0,
        totalProgress: project.totalProgress || 0,
        branches: project.branches || [],
        weciLinks: project.weciLinks || [],
        createdAt: new Date(project.createdAt),
        updatedAt: new Date(project.updatedAt)
      };
    });
    
    return { projects: result, total };
  }

  // 创建项目
  static async create(projectData: CreateProjectData): Promise<Project> {
    const projects = getProjects();
    const maxId = projects.length > 0 ? Math.max(...projects.map(p => p.id)) : 0;
    const newId = maxId + 1;
    
    const newProject = {
      id: newId,
      name: projectData.name,
      description: projectData.description,
      startDate: projectData.startDate,
      endDate: projectData.endDate,
      status: 'ACTIVE' as const,
      priority: projectData.priority || 'MEDIUM' as const,
      createdBy: 1, // 临时使用固定值，实际应该从认证信息获取
      pmId: projectData.pmId || null,
      plId: projectData.plId || null,
      teamMembers: [],
      taskCount: 0,
      completedTasks: 0,
      totalProgress: 0,
      branches: [],
      weciLinks: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    projects.push(newProject);
    setProjects(projects);
    
    const project = await this.findById(newId);
    if (!project) {
      throw new Error('创建项目失败');
    }
    
    return project;
  }

  // 更新项目
  static async update(id: number, projectData: UpdateProjectData): Promise<Project> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === id);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    projects[projectIndex] = {
      ...projects[projectIndex],
      name: projectData.name,
      description: projectData.description,
      startDate: projectData.startDate,
      endDate: projectData.endDate,
      status: projectData.status,
      priority: projectData.priority,
      pmId: projectData.pmId || null,
      plId: projectData.plId || null,
      updatedAt: new Date().toISOString()
    };
    
    setProjects(projects);
    
    const project = await this.findById(id);
    if (!project) {
      throw new Error('项目不存在');
    }
    
    return project;
  }

  // 删除项目
  static async delete(id: number): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === id);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    projects.splice(projectIndex, 1);
    setProjects(projects);
  }

  // 检查项目名称是否存在
  static async existsByName(name: string, excludeId?: number): Promise<boolean> {
    const projects = getProjects();
    const existingProject = projects.find(p => 
      p.name === name && (!excludeId || p.id !== excludeId)
    );
    
    return !!existingProject;
  }

  // 更新项目进度
  static async updateProgress(id: number, taskCount: number, completedTasks: number, totalProgress: number): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === id);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    projects[projectIndex].taskCount = taskCount;
    projects[projectIndex].completedTasks = completedTasks;
    projects[projectIndex].totalProgress = totalProgress;
    projects[projectIndex].updatedAt = new Date().toISOString();
    
    setProjects(projects);
  }

  // 获取用户创建的项目
  static async findByCreator(creatorId: number): Promise<Project[]> {
    const projects = getProjects();
    const userProjects = projects.filter(p => p.createdBy === creatorId);
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    
    return userProjects.map(project => {
      const creator = users.find((u: any) => u.id === project.createdBy);
      const pm = project.pmId ? users.find((u: any) => u.id === project.pmId) : null;
      const pl = project.plId ? users.find((u: any) => u.id === project.plId) : null;
      
      return {
        id: project.id,
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: project.endDate,
        status: project.status,
        priority: project.priority,
        createdBy: project.createdBy,
        pmId: project.pmId,
        plId: project.plId,
        teamMembers: project.teamMembers,
        creator: {
          id: project.createdBy,
          username: creator?.username || '',
          fullName: creator?.fullName || ''
        },
        pm: pm ? {
          id: project.pmId,
          username: pm.username,
          fullName: pm.fullName
        } : undefined,
        pl: pl ? {
          id: project.plId,
          username: pl.username,
          fullName: pl.fullName
        } : undefined,
        taskCount: project.taskCount || 0,
        completedTasks: project.completedTasks || 0,
        totalProgress: project.totalProgress || 0,
        branches: project.branches || [],
        weciLinks: project.weciLinks || [],
        createdAt: new Date(project.createdAt),
        updatedAt: new Date(project.updatedAt)
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // 获取用户参与的项目（作为PM或PL）
  static async findByParticipant(userId: number): Promise<Project[]> {
    const projects = getProjects();
    const userProjects = projects.filter(p => p.pmId === userId || p.plId === userId);
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    
    return userProjects.map(project => {
      const creator = users.find((u: any) => u.id === project.createdBy);
      const pm = project.pmId ? users.find((u: any) => u.id === project.pmId) : null;
      const pl = project.plId ? users.find((u: any) => u.id === project.plId) : null;
      
      return {
        id: project.id,
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: project.endDate,
        status: project.status,
        priority: project.priority,
        createdBy: project.createdBy,
        pmId: project.pmId,
        plId: project.plId,
        teamMembers: project.teamMembers,
        creator: {
          id: project.createdBy,
          username: creator?.username || '',
          fullName: creator?.fullName || ''
        },
        pm: pm ? {
          id: project.pmId,
          username: pm.username,
          fullName: pm.fullName
        } : undefined,
        pl: pl ? {
          id: project.plId,
          username: pl.username,
          fullName: pl.fullName
        } : undefined,
        taskCount: project.taskCount || 0,
        completedTasks: project.completedTasks || 0,
        totalProgress: project.totalProgress || 0,
        branches: project.branches || [],
        weciLinks: project.weciLinks || [],
        createdAt: new Date(project.createdAt),
        updatedAt: new Date(project.updatedAt)
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // 分支管理方法
  static async updateBranch(projectId: number, branches: ProjectBranch[]): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    projects[projectIndex].branches = branches;
    projects[projectIndex].updatedAt = new Date().toISOString();
    
    setProjects(projects);
  }

  static async updateBranchById(projectId: number, branchId: number, updateData: Partial<ProjectBranch>): Promise<ProjectBranch | null> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    const project = projects[projectIndex];
    const branchIndex = project.branches?.findIndex((b: any) => b.id === branchId) ?? -1;
    
    if (branchIndex === -1) {
      return null;
    }
    
    project.branches![branchIndex] = { ...project.branches![branchIndex], ...updateData };
    project.updatedAt = new Date().toISOString();
    
    setProjects(projects);
    
    return project.branches![branchIndex];
  }

  static async deleteBranch(projectId: number, branchId: number): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    const project = projects[projectIndex];
    project.branches = project.branches?.filter((b: any) => b.id !== branchId) || [];
    project.updatedAt = new Date().toISOString();
    
    setProjects(projects);
  }

  // WeCI链接管理方法
  static async updateWeCILinks(projectId: number, weciLinks: WeCILink[]): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    projects[projectIndex].weciLinks = weciLinks;
    projects[projectIndex].updatedAt = new Date().toISOString();
    
    setProjects(projects);
  }

  static async updateWeCILinkById(projectId: number, weciId: number, updateData: Partial<WeCILink>): Promise<WeCILink | null> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    const project = projects[projectIndex];
    const weciIndex = project.weciLinks?.findIndex((w: any) => w.id === weciId) ?? -1;
    
    if (weciIndex === -1) {
      return null;
    }
    
    project.weciLinks![weciIndex] = { ...project.weciLinks![weciIndex], ...updateData };
    project.updatedAt = new Date().toISOString();
    
    setProjects(projects);
    
    return project.weciLinks![weciIndex];
  }

  static async deleteWeCILink(projectId: number, weciId: number): Promise<void> {
    const projects = getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) {
      throw new Error('项目不存在');
    }
    
    const project = projects[projectIndex];
    project.weciLinks = project.weciLinks?.filter((w: any) => w.id !== weciId) || [];
    project.updatedAt = new Date().toISOString();
    
    setProjects(projects);
  }
}
