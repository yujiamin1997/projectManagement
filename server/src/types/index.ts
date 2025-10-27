// 用户相关类型
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  password?: string;
  roles: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  username: string;
  email: string;
  fullName: string;
  password: string;
  roles?: string[];
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  fullName?: string;
  password?: string;
  roles?: string[];
  isActive?: boolean;
}

// 项目分支类型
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
  branch: string;
  buildCommand: string;
  description?: string;
}

export interface UpdateBranchData {
  name?: string;
  gitUrl?: string;
  branch?: string;
  buildCommand?: string;
  description?: string;
}

// WeCI链接类型
export interface WeCILink {
  id: number;
  name: string;
  url: string;
  description?: string;
}

export interface CreateWeCILinkData {
  name: string;
  url: string;
  description?: string;
}

export interface UpdateWeCILinkData {
  name?: string;
  url?: string;
  description?: string;
}

// 项目相关类型
export interface Project {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'COMPLETED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  createdBy: number;
  pmId?: number;
  plId?: number;
  teamMembers?: number[];
  creator: {
    id: number;
    username: string;
    fullName: string;
  };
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
  taskCount: number;
  completedTasks: number;
  totalProgress: number;
  branches?: ProjectBranch[];
  weciLinks?: WeCILink[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProjectData {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  pmId?: number;
  plId?: number;
  branches?: CreateBranchData[];
  weciLinks?: CreateWeCILinkData[];
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'COMPLETED' | 'CANCELLED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  pmId?: number;
  plId?: number;
  branches?: (CreateBranchData | UpdateBranchData)[];
  weciLinks?: (CreateWeCILinkData | UpdateWeCILinkData)[];
}

// 任务相关类型
export interface Task {
  id: number;
  projectId: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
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
    fullName: string;
  };
  creator: {
    id: number;
    username: string;
    fullName: string;
  };
  blockReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskData {
  projectId: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedTo?: number;
  blockReason?: string;
}

export interface UpdateTaskData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  progress?: number;
  status?: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedTo?: number;
  blockReason?: string;
}

// 查询参数类型
export interface ProjectListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  creator?: number;
  pm?: number;
  pl?: number;
}

export interface TaskListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  projectId?: number;
  assignedTo?: number;
}

// 甘特图相关类型
export interface GanttTask {
  id: number;
  text: string;
  start_date: string;
  end_date: string;
  progress: number;
  color?: string;
  parent?: number;
  type?: string;
}

export interface GanttLink {
  id: number;
  source: number;
  target: number;
  type: number;
}

export interface GanttData {
  data: GanttTask[];
  links: GanttLink[];
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

// 认证相关类型
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: {
    id: number;
    username: string;
    email: string;
    fullName: string;
    roles: string[];
  };
  message?: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  fullName: string;
  password: string;
  roles?: string[];
}

// 统计相关类型
export interface ProjectStats {
  total: number;
  active: number;
  completed: number;
  cancelled: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  byStatus: {
    active: number;
    inactive: number;
    completed: number;
    cancelled: number;
  };
}

export interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  completed: number;
  blocked: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  byStatus: {
    todo: number;
    inProgress: number;
    completed: number;
    blocked: number;
  };
}

