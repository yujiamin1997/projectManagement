// 任务管理服务
import api from './api';

export interface Task {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  progress: number;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  project: {
    id: number;
    name: string;
    status: string;
  };
  assignee?: {
    id: number;
    username: string;
    fullName?: string;
  };
  creator: {
    id: number;
    username: string;
    fullName?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TaskListQuery {
  projectId?: number;
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  assignedTo?: number;
  isProjectDetail?: boolean; // 是否来自项目详情页
}

export interface CreateTaskData {
  projectId: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
  assignedTo?: number;
}

export interface UpdateTaskData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
  assignedTo?: number;
}

export interface UpdateTaskProgressData {
  progress: number;
  status?: string;
  notes?: string;
}

export interface TaskListResponse {
  tasks: Task[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const taskService = {
  // 获取任务列表
  async getTasks(query?: TaskListQuery): Promise<TaskListResponse> {
    const response = await api.get('/tasks', { params: query });
    return response.data;
  },

  // 获取任务详情
  async getTaskById(id: number): Promise<{ task: Task }> {
    const response = await api.get(`/tasks/${id}`);
    return response.data;
  },

  // 创建任务
  async createTask(data: CreateTaskData): Promise<{ task: Task }> {
    const response = await api.post('/tasks', data);
    return response.data;
  },

  // 更新任务
  async updateTask(id: number, data: UpdateTaskData): Promise<{ task: Task }> {
    const response = await api.put(`/tasks/${id}`, data);
    return response.data;
  },

  // 更新任务进度
  async updateTaskProgress(id: number, data: UpdateTaskProgressData): Promise<{ task: Task }> {
    const response = await api.put(`/tasks/${id}/progress`, data);
    return response.data;
  },

  // 删除任务
  async deleteTask(id: number): Promise<void> {
    await api.delete(`/tasks/${id}`);
  },
};
