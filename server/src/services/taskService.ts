// 任务管理服务
import { AppError } from '../middleware/errorHandler';
import { getProjects } from '../database/jsonDatabase';

// 内存数据存储（与projectService共享）
let tasks: any[] = [
  // VDP开赛河项目任务
  {
    id: 1,
    name: '室内机UI开发',
    description: '开发室内机用户界面',
    startDate: '2025-08-01',
    endDate: '2025-09-15',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 1, name: 'VDP开赛河项目', status: 'ACTIVE' },
    assignee: { id: 8, username: 'yujiamin', fullName: '于嘉民' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-08-01T00:00:00Z',
    updatedAt: '2025-09-15T00:00:00Z'
  },
  {
    id: 2,
    name: '门口机开发',
    description: '开发门口机功能',
    startDate: '2025-08-01',
    endDate: '2025-10-01',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 1, name: 'VDP开赛河项目', status: 'ACTIVE' },
    assignee: { id: 5, username: 'zhuzhiwen', fullName: '祝智文' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-08-01T00:00:00Z',
    updatedAt: '2025-10-01T00:00:00Z'
  },
  {
    id: 3,
    name: '消息模块开发',
    description: '开发消息推送模块',
    startDate: '2025-09-20',
    endDate: '2025-10-20',
    progress: 80,
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    project: { id: 1, name: 'VDP开赛河项目', status: 'ACTIVE' },
    assignee: { id: 9, username: 'xuyonghao', fullName: '徐永浩' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-09-20T00:00:00Z',
    updatedAt: '2025-10-15T00:00:00Z'
  },
  {
    id: 4,
    name: '录像模块开发',
    description: '开发录像存储模块',
    startDate: '2025-09-20',
    endDate: '2025-10-20',
    progress: 80,
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    project: { id: 1, name: 'VDP开赛河项目', status: 'ACTIVE' },
    assignee: { id: 10, username: 'yewenbing', fullName: '叶文兵' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-09-20T00:00:00Z',
    updatedAt: '2025-10-15T00:00:00Z'
  },
  {
    id: 5,
    name: '配网模块开发',
    description: '开发网络配置模块',
    startDate: '2025-09-20',
    endDate: '2025-10-20',
    progress: 80,
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    project: { id: 1, name: 'VDP开赛河项目', status: 'ACTIVE' },
    assignee: { id: 11, username: 'luojian', fullName: '罗建' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-09-20T00:00:00Z',
    updatedAt: '2025-10-15T00:00:00Z'
  },
  // AOV尼罗河项目任务
  {
    id: 6,
    name: '优化唤醒出流速度',
    description: '优化设备唤醒和出流速度',
    startDate: '2025-05-16',
    endDate: '2025-07-01',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 2, name: 'AOV尼罗河项目', status: 'ACTIVE' },
    assignee: { id: 7, username: 'lifuqiang', fullName: '李付强' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-05-16T00:00:00Z',
    updatedAt: '2025-07-01T00:00:00Z'
  },
  {
    id: 7,
    name: '产测优化',
    description: '优化产品测试流程',
    startDate: '2025-07-01',
    endDate: '2025-08-15',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 2, name: 'AOV尼罗河项目', status: 'ACTIVE' },
    assignee: { id: 7, username: 'lifuqiang', fullName: '李付强' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    blockReason: null,
    createdAt: '2025-07-01T00:00:00Z',
    updatedAt: '2025-08-15T00:00:00Z'
  }
];

export interface TaskListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  projectId?: number;
  assigneeId?: number;
  currentUser?: {
    id: number;
    username: string;
    roles: string[];
  };
  isProjectDetail?: boolean; // 是否来自项目详情页
}

export interface CreateTaskData {
  name: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  priority?: string;
  projectId: number;
  assignedTo?: number;
  createdBy: number;
}

export interface UpdateTaskData {
  name?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  priority?: string;
  projectId?: number;
  assignedTo?: number;
}

export interface UpdateTaskProgressData {
  progress: number;
  status?: string;
  notes?: string;
}

export class TaskService {
  // 获取任务列表
  static async getTasks(query: TaskListQuery) {
    const { page = 1, limit = 10, search, status, priority, projectId, assigneeId, currentUser, isProjectDetail } = query;
    const skip = (page - 1) * limit;

    let filteredTasks = [...tasks];

    // 权限过滤：根据用户角色过滤任务
    if (currentUser) {
      const userRoles = currentUser.roles || [];
      
      if (userRoles.includes('admin')) {
        // 管理员可以看到所有任务
        console.log(`🔑 管理员用户 ${currentUser.username} 可以看到所有任务`);
      } else if (isProjectDetail && projectId) {
        // 项目详情页：检查用户是否有权限查看该项目
        const projects = getProjects();
        const project = projects.find(p => p.id === projectId);
        
        if (project) {
          // 检查用户是否是项目成员（PM、PL、团队成员）
          const isProjectMember = project.pmId === currentUser.id || 
                                 project.plId === currentUser.id || 
                                 project.teamMembers?.includes(currentUser.id);
          
          if (isProjectMember) {
            // 项目成员可以看到该项目下的所有任务
            filteredTasks = filteredTasks.filter(task => task.project.id === projectId);
            console.log(`🔑 项目成员 ${currentUser.username} 可以查看项目 ${project.name} 的所有任务，共 ${filteredTasks.length} 个`);
          } else {
            // 非项目成员只能看到分配给自己的任务
            filteredTasks = filteredTasks.filter(task => 
              task.project.id === projectId && task.assignee && task.assignee.id === currentUser.id
            );
            console.log(`🔑 非项目成员 ${currentUser.username} 只能查看项目 ${project.name} 中分配给自己的任务，共 ${filteredTasks.length} 个`);
          }
        } else {
          // 项目不存在，返回空列表
          filteredTasks = [];
          console.log(`❌ 项目 ${projectId} 不存在`);
        }
      } else if (userRoles.includes('project_manager') || userRoles.includes('dev_manager') || userRoles.includes('pl')) {
        // PM/开发经理/PL可以看到所负责项目的所有任务
        const projects = getProjects();
        const userProjects = projects.filter(project => 
          project.pmId === currentUser.id || 
          project.plId === currentUser.id || 
          project.teamMembers?.includes(currentUser.id)
        );
        
        const userProjectIds = userProjects.map(project => project.id);
        filteredTasks = filteredTasks.filter(task => 
          userProjectIds.includes(task.project.id)
        );
        
        console.log(`🔑 PM/PL用户 ${currentUser.username} 可以看到 ${userProjectIds.length} 个项目的任务，共 ${filteredTasks.length} 个任务`);
      } else if (userRoles.includes('developer')) {
        // 开发人员只能看到分配给自己的任务
        filteredTasks = filteredTasks.filter(task => 
          task.assignee && task.assignee.id === currentUser.id
        );
        console.log(`🔑 开发人员 ${currentUser.username} 只能看到自己的任务，共 ${filteredTasks.length} 个`);
      } else {
        // 其他角色只能看到分配给自己的任务
        filteredTasks = filteredTasks.filter(task => 
          task.assignee && task.assignee.id === currentUser.id
        );
        console.log(`🔑 用户 ${currentUser.username} 只能看到自己的任务，共 ${filteredTasks.length} 个`);
      }
    }

    if (search) {
      filteredTasks = filteredTasks.filter(task => 
        task.name.includes(search) ||
        task.description.includes(search)
      );
    }

    if (status) {
      filteredTasks = filteredTasks.filter(task => 
        task.status === status
      );
    }

    if (priority) {
      filteredTasks = filteredTasks.filter(task => 
        task.priority === priority
      );
    }

    if (projectId) {
      filteredTasks = filteredTasks.filter(task => 
        task.project.id === projectId
      );
    }

    if (assigneeId) {
      filteredTasks = filteredTasks.filter(task => 
        task.assignee.id === assigneeId
      );
    }

    const total = filteredTasks.length;
    const paginatedTasks = filteredTasks.slice(skip, skip + limit);

    return {
      tasks: paginatedTasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // 获取任务详情
  static async getTaskById(id: number) {
    const task = tasks.find(t => t.id === id);
    if (!task) {
      throw new AppError('任务不存在', 404);
    }
    return task;
  }

  // 创建任务
  static async createTask(data: CreateTaskData) {
    const newId = Math.max(...tasks.map(t => t.id)) + 1;
    const creator = { id: data.createdBy, username: 'admin', fullName: '管理员' };
    const assignee = data.assignedTo ? 
      { id: data.assignedTo, username: 'user', fullName: '用户' } : 
      null;

    const newTask = {
      id: newId,
      name: data.name,
      description: data.description || '',
      startDate: data.startDate?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
      endDate: data.endDate?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
      progress: 0,
      status: 'TODO',
      priority: data.priority || 'MEDIUM',
      project: { id: data.projectId, name: '项目', status: 'ACTIVE' },
      assignee,
      creator,
      blockReason: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    tasks.push(newTask);
    return newTask;
  }

  // 更新任务
  static async updateTask(id: number, data: UpdateTaskData) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) {
      throw new AppError('任务不存在', 404);
    }

    const updateData: any = {
      ...data,
      updatedAt: new Date().toISOString()
    };

    // 如果更新了projectId，需要更新project信息
    if (data.projectId) {
      const projects = getProjects();
      const project = projects.find(p => p.id === data.projectId);
      if (project) {
        updateData.project = {
          id: project.id,
          name: project.name,
          status: project.status
        };
      }
    }

    tasks[taskIndex] = {
      ...tasks[taskIndex],
      ...updateData
    };

    return tasks[taskIndex];
  }

  // 更新任务进度
  static async updateTaskProgress(id: number, data: UpdateTaskProgressData) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) {
      throw new AppError('任务不存在', 404);
    }

    tasks[taskIndex] = {
      ...tasks[taskIndex],
      progress: data.progress,
      status: data.status || tasks[taskIndex].status,
      blockReason: data.status === 'BLOCKED' ? data.notes : null,
      updatedAt: new Date().toISOString()
    };

    return tasks[taskIndex];
  }

  // 删除任务
  static async deleteTask(id: number) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) {
      throw new AppError('任务不存在', 404);
    }

    tasks.splice(taskIndex, 1);
    return { message: '任务删除成功' };
  }

  // 获取任务统计
  static async getTaskStats() {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const todoTasks = tasks.filter(t => t.status === 'TODO').length;
    const blockedTasks = tasks.filter(t => t.status === 'BLOCKED').length;

    return {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      blockedTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
    };
  }
}