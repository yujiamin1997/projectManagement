// 项目管理服务
import api from './api';

export interface GanttData {
  project: {
    id: number;
    name: string;
    startDate?: string;
    endDate?: string;
    status: string;
    priority: string;
    pm?: {
      id: number;
      username: string;
      fullName: string;
    };
    pl?: {
      id: number;
      username: string;
      fullName: string;
    };
  };
  tasks: Array<{
    id: number;
    name: string;
    startDate?: string;
    endDate?: string;
    progress: number;
    status: string;
    assignee?: {
      id: number;
      username: string;
      fullName?: string;
    };
    blockReason?: string;
  }>;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED' | 'PAUSED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  creator: {
    id: number;
    username: string;
    fullName?: string;
  };
  taskCount: number;
  completedTasks: number;
  totalProgress: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
}

export interface CreateProjectData {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  priority?: string;
}

export interface ProjectListResponse {
  projects: Project[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// 分支管理相关接口
export interface ProjectBranch {
  id: number;
  name: string;
  gitUrl: string;
  branch: string;
  buildCommand: string;
  description?: string;
}

export interface CreateBranchData {
  name: string;
  gitUrl: string;
  buildCommand: string;
  description?: string;
}

export interface UpdateBranchData {
  name?: string;
  gitUrl?: string;
  buildCommand?: string;
  description?: string;
}

export const projectService = {
  // 获取项目列表
  async getProjects(query?: ProjectListQuery): Promise<ProjectListResponse> {
    const response = await api.get('/projects', { params: query });
    return response.data;
  },

  // 获取项目详情
  async getProjectById(id: number): Promise<{ project: Project }> {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  // 创建项目
  async createProject(data: CreateProjectData): Promise<{ project: Project }> {
    const response = await api.post('/projects', data);
    return response.data;
  },

  // 更新项目
  async updateProject(id: number, data: UpdateProjectData): Promise<{ project: Project }> {
    const response = await api.put(`/projects/${id}`, data);
    return response.data;
  },

  // 删除项目
  async deleteProject(id: number): Promise<void> {
    await api.delete(`/projects/${id}`);
  },

  // 获取甘特图数据
  async getGanttData(id?: number): Promise<GanttData[]> {
    if (id) {
      // 获取单个项目的甘特图数据
      const response = await api.get(`/projects/${id}/gantt`);
      return [response.data];
    } else {
      // 获取所有项目的甘特图数据
      const response = await api.get('/projects/gantt');
      return response.data;
    }
  },

  // ==================== 分支管理方法 ====================

  // 获取项目的分支列表
  async getProjectBranches(projectId: number): Promise<any> {
    const response = await api.get(`/projects/${projectId}/branches`);
    return response;
  },

  // 添加分支
  async createBranch(projectId: number, data: CreateBranchData): Promise<any> {
    const response = await api.post(`/projects/${projectId}/branches`, data);
    return response;
  },

  // 更新分支
  async updateBranch(projectId: number, branchId: number, data: UpdateBranchData): Promise<any> {
    const response = await api.put(`/projects/${projectId}/branches/${branchId}`, data);
    return response;
  },

  // 删除分支
  async deleteBranch(projectId: number, branchId: number): Promise<void> {
    await api.delete(`/projects/${projectId}/branches/${branchId}`);
  },
};
