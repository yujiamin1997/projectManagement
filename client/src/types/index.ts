// 类型定义
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string | null;
  roles: string[];
}

export interface ProjectBranch {
  id: number;
  name: string;
  gitUrl: string;
  branch: string;
  buildCommand: string;
  description?: string;
}

export interface WeCILink {
  id: number;
  name: string;
  url: string;
  description?: string;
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
  pm?: {
    id: number;
    username: string;
    fullName?: string;
  };
  pl?: {
    id: number;
    username: string;
    fullName?: string;
  };
  taskCount: number;
  completedTasks: number;
  totalProgress: number;
  branches?: ProjectBranch[];
  weciLinks?: WeCILink[];
  createdAt: string;
  updatedAt: string;
}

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

export interface Role {
  id: number;
  name: string;
  displayName: string;
  permissions?: any;
  description?: string;
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  code?: number;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// 分页类型
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// 表单类型
export interface LoginForm {
  username: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  password: string;
  confirmPassword: string;
  email: string;
  fullName: string;
}

export interface ProjectForm {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
  pmId?: number;
  plId?: number;
}

export interface TaskForm {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
  assignedTo?: number;
}

export interface TaskProgressForm {
  progress: number;
  status?: string;
  notes?: string;
}
