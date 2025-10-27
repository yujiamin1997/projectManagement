// 任务进度记录服务
import { getTaskProgressRecords, setTaskProgressRecords, getUsers, getTasks, getProjects } from '../database/jsonDatabase';

export interface TaskProgressRecord {
  id: number;
  taskId: number;
  userId: number;
  oldProgress: number;
  newProgress: number;
  description: string;
  createdAt: string;
}

export interface CreateProgressRecordData {
  taskId: number;
  userId: number;
  oldProgress: number;
  newProgress: number;
  description: string;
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

export class TaskProgressService {
  // 获取任务的所有进度记录
  static async getTaskProgressRecords(taskId: number): Promise<ProgressRecordWithDetails[]> {
    const records = getTaskProgressRecords();
    const users = getUsers();
    const tasks = getTasks();
    const projects = getProjects();
    
    const taskRecords = records.filter(record => record.taskId === taskId);
    
    return taskRecords.map(record => {
      const user = users.find(u => u.id === record.userId);
      const task = tasks.find(t => t.id === record.taskId);
      const project = task ? projects.find(p => p.id === task.projectId) : null;
      
      return {
        ...record,
        user: user ? {
          id: user.id,
          username: user.username,
          fullName: user.fullName
        } : { id: 0, username: '未知用户', fullName: '未知用户' },
        task: task ? {
          id: task.id,
          name: task.name,
          projectId: task.projectId,
          endDate: task.endDate,
          status: task.status,
          priority: task.priority
        } : { id: 0, name: '未知任务', projectId: 0, status: 'UNKNOWN', priority: 'LOW' },
        project: project ? {
          id: project.id,
          name: project.name,
          status: project.status
        } : { id: 0, name: '未知项目', status: 'UNKNOWN' }
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // 获取用户的所有进度记录
  static async getUserProgressRecords(userId: number, limit: number = 50): Promise<ProgressRecordWithDetails[]> {
    const records = getTaskProgressRecords();
    const users = getUsers();
    const tasks = getTasks();
    const projects = getProjects();
    
    const userRecords = records
      .filter(record => record.userId === userId)
      .slice(0, limit);
    
    return userRecords.map(record => {
      const user = users.find(u => u.id === record.userId);
      const task = tasks.find(t => t.id === record.taskId);
      const project = task ? projects.find(p => p.id === task.projectId) : null;
      
      return {
        ...record,
        user: user ? {
          id: user.id,
          username: user.username,
          fullName: user.fullName
        } : { id: 0, username: '未知用户', fullName: '未知用户' },
        task: task ? {
          id: task.id,
          name: task.name,
          projectId: task.projectId,
          endDate: task.endDate,
          status: task.status,
          priority: task.priority
        } : { id: 0, name: '未知任务', projectId: 0, status: 'UNKNOWN', priority: 'LOW' },
        project: project ? {
          id: project.id,
          name: project.name,
          status: project.status
        } : { id: 0, name: '未知项目', status: 'UNKNOWN' }
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // 获取所有进度记录（分页）
  static async getAllProgressRecords(page: number = 1, limit: number = 20, currentUser?: {
    id: number;
    username: string;
    roles: string[];
  }): Promise<{
    records: ProgressRecordWithDetails[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const records = getTaskProgressRecords();
    const users = getUsers();
    const tasks = getTasks();
    const projects = getProjects();
    
    let filteredRecords = [...records];
    
    // 权限过滤：根据用户角色过滤进度记录
    if (currentUser) {
      const userRoles = currentUser.roles || [];
      
      if (userRoles.includes('admin')) {
        // 管理员可以看到所有进度记录
        console.log(`🔑 管理员用户 ${currentUser.username} 可以看到所有进度记录`);
      } else if (userRoles.includes('project_manager') || userRoles.includes('dev_manager') || userRoles.includes('pl')) {
        // PM/开发经理/PL可以看到所负责项目的所有进度记录
        const userProjects = projects.filter(project => 
          project.pmId === currentUser.id || 
          project.plId === currentUser.id || 
          project.teamMembers?.includes(currentUser.id)
        );
        
        const userProjectIds = userProjects.map(project => project.id);
        filteredRecords = filteredRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && userProjectIds.includes(task.projectId);
        });
        
        console.log(`🔑 PM/PL用户 ${currentUser.username} 可以看到 ${userProjectIds.length} 个项目的进度记录，共 ${filteredRecords.length} 条`);
      } else if (userRoles.includes('developer')) {
        // 开发人员只能看到自己任务的进度记录
        filteredRecords = filteredRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && task.assignedTo === currentUser.id;
        });
        console.log(`🔑 开发人员 ${currentUser.username} 只能看到自己任务的进度记录，共 ${filteredRecords.length} 条`);
      } else {
        // 其他角色只能看到自己任务的进度记录
        filteredRecords = filteredRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && task.assignedTo === currentUser.id;
        });
        console.log(`🔑 用户 ${currentUser.username} 只能看到自己任务的进度记录，共 ${filteredRecords.length} 条`);
      }
    }
    
    const total = filteredRecords.length;
    const offset = (page - 1) * limit;
    const paginatedRecords = filteredRecords.slice(offset, offset + limit);
    
    const recordsWithDetails = paginatedRecords.map(record => {
      const user = users.find(u => u.id === record.userId);
      const task = tasks.find(t => t.id === record.taskId);
      const project = task ? projects.find(p => p.id === task.projectId) : null;
      
      return {
        ...record,
        user: user ? {
          id: user.id,
          username: user.username,
          fullName: user.fullName
        } : { id: 0, username: '未知用户', fullName: '未知用户' },
        task: task ? {
          id: task.id,
          name: task.name,
          projectId: task.projectId,
          endDate: task.endDate,
          status: task.status,
          priority: task.priority
        } : { id: 0, name: '未知任务', projectId: 0, status: 'UNKNOWN', priority: 'LOW' },
        project: project ? {
          id: project.id,
          name: project.name,
          status: project.status
        } : { id: 0, name: '未知项目', status: 'UNKNOWN' }
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return {
      records: recordsWithDetails,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // 创建进度记录
  static async createProgressRecord(data: CreateProgressRecordData): Promise<TaskProgressRecord> {
    const records = getTaskProgressRecords();
    const tasks = getTasks();
    
    // 创建进度记录
    const newRecord: TaskProgressRecord = {
      id: records.length > 0 ? Math.max(...records.map(r => r.id)) + 1 : 1,
      ...data,
      createdAt: new Date().toISOString()
    };
    
    records.push(newRecord);
    setTaskProgressRecords(records);
    
    // 同时更新任务的实际进度
    const taskIndex = tasks.findIndex(t => t.id === data.taskId);
    if (taskIndex !== -1) {
      tasks[taskIndex] = {
        ...tasks[taskIndex],
        progress: data.newProgress,
        updatedAt: new Date().toISOString()
      };
      
      // 保存更新后的任务数据
      const { setTasks } = require('../database/jsonDatabase');
      setTasks(tasks);
      
      console.log(`✅ 任务 ${data.taskId} 进度已更新: ${data.oldProgress}% → ${data.newProgress}%`);
    }
    
    return newRecord;
  }

  // 获取任务的进度统计
  static async getTaskProgressStats(taskId: number): Promise<{
    totalRecords: number;
    firstRecord?: TaskProgressRecord;
    lastRecord?: TaskProgressRecord;
    progressChange: number;
    averageDailyProgress: number;
  }> {
    const records = getTaskProgressRecords();
    const taskRecords = records
      .filter(record => record.taskId === taskId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    
    if (taskRecords.length === 0) {
      return {
        totalRecords: 0,
        progressChange: 0,
        averageDailyProgress: 0
      };
    }
    
    const firstRecord = taskRecords[0];
    const lastRecord = taskRecords[taskRecords.length - 1];
    const progressChange = lastRecord.newProgress - firstRecord.oldProgress;
    
    // 计算平均每日进度
    const daysDiff = Math.max(1, 
      Math.ceil((new Date(lastRecord.createdAt).getTime() - new Date(firstRecord.createdAt).getTime()) / (1000 * 60 * 60 * 24))
    );
    const averageDailyProgress = progressChange / daysDiff;
    
    return {
      totalRecords: taskRecords.length,
      firstRecord,
      lastRecord,
      progressChange,
      averageDailyProgress
    };
  }

  // 获取今日进度更新
  static async getTodayProgressUpdates(currentUser?: {
    id: number;
    username: string;
    roles: string[];
  }): Promise<ProgressRecordWithDetails[]> {
    const records = getTaskProgressRecords();
    const users = getUsers();
    const tasks = getTasks();
    const projects = getProjects();
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    let todayRecords = records.filter(record => {
      const recordDate = new Date(record.createdAt).toISOString().split('T')[0];
      return recordDate === todayStr;
    });
    
    // 权限过滤：根据用户角色过滤今日进度记录
    if (currentUser) {
      const userRoles = currentUser.roles || [];
      
      if (userRoles.includes('admin')) {
        // 管理员可以看到所有今日进度记录
        console.log(`🔑 管理员用户 ${currentUser.username} 可以看到所有今日进度记录`);
      } else if (userRoles.includes('project_manager') || userRoles.includes('dev_manager') || userRoles.includes('pl')) {
        // PM/开发经理/PL可以看到所负责项目的今日进度记录
        const userProjects = projects.filter(project => 
          project.pmId === currentUser.id || 
          project.plId === currentUser.id || 
          project.teamMembers?.includes(currentUser.id)
        );
        
        const userProjectIds = userProjects.map(project => project.id);
        todayRecords = todayRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && userProjectIds.includes(task.projectId);
        });
        
        console.log(`🔑 PM/PL用户 ${currentUser.username} 可以看到 ${userProjectIds.length} 个项目的今日进度记录，共 ${todayRecords.length} 条`);
      } else if (userRoles.includes('developer')) {
        // 开发人员只能看到自己任务的今日进度记录
        todayRecords = todayRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && task.assignedTo === currentUser.id;
        });
        console.log(`🔑 开发人员 ${currentUser.username} 只能看到自己任务的今日进度记录，共 ${todayRecords.length} 条`);
      } else {
        // 其他角色只能看到自己任务的今日进度记录
        todayRecords = todayRecords.filter(record => {
          const task = tasks.find(t => t.id === record.taskId);
          return task && task.assignedTo === currentUser.id;
        });
        console.log(`🔑 用户 ${currentUser.username} 只能看到自己任务的今日进度记录，共 ${todayRecords.length} 条`);
      }
    }
    
    return todayRecords.map(record => {
      const user = users.find(u => u.id === record.userId);
      const task = tasks.find(t => t.id === record.taskId);
      const project = task ? projects.find(p => p.id === task.projectId) : null;
      
      return {
        ...record,
        user: user ? {
          id: user.id,
          username: user.username,
          fullName: user.fullName
        } : { id: 0, username: '未知用户', fullName: '未知用户' },
        task: task ? {
          id: task.id,
          name: task.name,
          projectId: task.projectId,
          endDate: task.endDate,
          status: task.status,
          priority: task.priority
        } : { id: 0, name: '未知任务', projectId: 0, status: 'UNKNOWN', priority: 'LOW' },
        project: project ? {
          id: project.id,
          name: project.name,
          status: project.status
        } : { id: 0, name: '未知项目', status: 'UNKNOWN' }
      };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}
