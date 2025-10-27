// 任务进度记录服务
import api from './api';

export interface TaskProgressRecord {
  id: number;
  taskId: number;
  userId: number;
  oldProgress: number;
  newProgress: number;
  description: string;
  createdAt: string;
}

export interface ProgressRecordWithDetails extends TaskProgressRecord {
  user: {
    id: number;
    username: string;
    fullName: string;
  };
  task: {
    id: number;
    name: string;
    projectId: number;
    endDate?: string;
    status: string;
    priority: string;
  };
  project: {
    id: number;
    name: string;
    status: string;
  };
}

export interface CreateProgressRecordData {
  taskId: number;
  oldProgress: number;
  newProgress: number;
  description: string;
}

export interface ProgressStats {
  totalRecords: number;
  firstRecord?: TaskProgressRecord;
  lastRecord?: TaskProgressRecord;
  progressChange: number;
  averageDailyProgress: number;
}

export interface ProgressRecordsResponse {
  records: ProgressRecordWithDetails[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const taskProgressService = {
  // 获取任务的进度记录
  async getTaskProgressRecords(taskId: number): Promise<ProgressRecordWithDetails[]> {
    const response = await api.get(`/tasks/${taskId}/progress`);
    return response.data;
  },

  // 获取用户的所有进度记录
  async getUserProgressRecords(userId: number, limit: number = 50): Promise<ProgressRecordWithDetails[]> {
    const response = await api.get(`/users/${userId}/progress?limit=${limit}`);
    return response.data;
  },

  // 获取所有进度记录（分页）
  async getAllProgressRecords(page: number = 1, limit: number = 20): Promise<ProgressRecordsResponse> {
    const response = await api.get(`/progress?page=${page}&limit=${limit}`);
    return response.data;
  },

  // 创建进度记录
  async createProgressRecord(data: CreateProgressRecordData): Promise<TaskProgressRecord> {
    const response = await api.post('/progress', data);
    return response.data;
  },

  // 获取任务进度统计
  async getTaskProgressStats(taskId: number): Promise<ProgressStats> {
    const response = await api.get(`/tasks/${taskId}/progress/stats`);
    return response.data;
  },

  // 获取今日进度更新
  async getTodayProgressUpdates(): Promise<ProgressRecordWithDetails[]> {
    const response = await api.get('/progress/today');
    return response.data;
  }
};
