
import { DatabaseUtils, getTasks, setTasks } from '../jsonDatabase';
// @ts-ignore
import type { Task, CreateTaskData, UpdateTaskData, TaskListQuery } from '../../types';

export class TaskRepository {
  // 根据ID查找任务
  static async findById(id: number): Promise<Task | null> {
    const tasks = getTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return null;
    
    // 获取项目信息
    const projects = require('../jsonDatabase').getProjects();
    const project = projects.find((p: any) => p.id === task.projectId);
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    const assignee = task.assignedTo ? users.find((u: any) => u.id === task.assignedTo) : null;
    const creator = users.find((u: any) => u.id === task.createdBy);
    
    return {
      id: task.id,
      projectId: task.projectId,
      name: task.name,
      description: task.description,
      startDate: task.startDate,
      endDate: task.endDate,
      progress: task.progress || 0,
      status: task.status,
      priority: task.priority,
      project: {
        id: task.projectId,
        name: project?.name || '',
        status: project?.status || ''
      },
      assignee: assignee ? {
        id: task.assignedTo,
        username: assignee.username,
        fullName: assignee.fullName
      } : undefined,
      creator: {
        id: task.createdBy,
        username: creator?.username || '',
        fullName: creator?.fullName || ''
      },
      blockReason: task.blockReason,
      createdAt: new Date(task.createdAt),
      updatedAt: new Date(task.updatedAt)
    };
  }

  // 获取任务列表
  static async findAll(query: TaskListQuery = {}): Promise<{ tasks: Task[]; total: number }> {
    const { page = 1, limit = 10, search, status, priority, projectId, assignedTo } = query;
    const offset = (page - 1) * limit;
    
    let tasks = getTasks();
    
    // 应用搜索过滤
    if (search) {
      const searchTerm = search.toLowerCase();
      tasks = tasks.filter(t => 
        t.name.toLowerCase().includes(searchTerm) ||
        t.description.toLowerCase().includes(searchTerm)
      );
    }
    
    // 应用状态过滤
    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    
    // 应用优先级过滤
    if (priority) {
      tasks = tasks.filter(t => t.priority === priority);
    }
    
    // 应用项目ID过滤
    if (projectId) {
      tasks = tasks.filter(t => t.projectId === projectId);
    }
    
    // 应用分配人过滤
    if (assignedTo) {
      tasks = tasks.filter(t => t.assignedTo === assignedTo);
    }
    
    const total = tasks.length;
    
    // 分页
    const paginatedTasks = tasks.slice(offset, offset + limit);
    
    // 获取项目信息
    const projects = require('../jsonDatabase').getProjects();
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    
    const result = paginatedTasks.map(task => {
      const project = projects.find((p: any) => p.id === task.projectId);
      const assignee = task.assignedTo ? users.find((u: any) => u.id === task.assignedTo) : null;
      const creator = users.find((u: any) => u.id === task.createdBy);
      
      return {
        id: task.id,
        projectId: task.projectId,
        name: task.name,
        description: task.description,
        startDate: task.startDate,
        endDate: task.endDate,
        progress: task.progress || 0,
        status: task.status,
        priority: task.priority,
        project: {
          id: task.projectId,
          name: project?.name || '',
          status: project?.status || ''
        },
        assignee: assignee ? {
          id: task.assignedTo,
          username: assignee.username,
          fullName: assignee.fullName
        } : undefined,
        creator: {
          id: task.createdBy,
          username: creator?.username || '',
          fullName: creator?.fullName || ''
        },
        blockReason: task.blockReason,
        createdAt: new Date(task.createdAt),
        updatedAt: new Date(task.updatedAt)
      };
    });
    
    return { tasks: result, total };
  }

  // 创建任务
  static async create(taskData: CreateTaskData): Promise<Task> {
    const sql = `
      INSERT INTO tasks (project_id, name, description, start_date, end_date, status, priority, assigned_to, created_by, block_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const result = await DatabaseUtils.run(sql, [
      taskData.projectId,
      taskData.name,
      taskData.description,
      taskData.startDate,
      taskData.endDate,
      taskData.status || 'TODO',
      taskData.priority || 'MEDIUM',
      taskData.assignedTo || null,
      1, // 临时使用固定值，实际应该从认证信息获取
      taskData.blockReason || null
    ]);
    
    const task = await this.findById(result.lastID);
    if (!task) {
      throw new Error('创建任务失败');
    }
    
    return task;
  }

  // 更新任务
  static async update(id: number, taskData: UpdateTaskData): Promise<Task> {
    const sql = `
      UPDATE tasks 
      SET name = ?, description = ?, start_date = ?, end_date = ?, 
          status = ?, priority = ?, assigned_to = ?, block_reason = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await DatabaseUtils.run(sql, [
      taskData.name,
      taskData.description,
      taskData.startDate,
      taskData.endDate,
      taskData.status,
      taskData.priority,
      taskData.assignedTo || null,
      taskData.blockReason || null,
      id
    ]);
    
    const task = await this.findById(id);
    if (!task) {
      throw new Error('任务不存在');
    }
    
    return task;
  }

  // 更新任务进度
  static async updateProgress(id: number, progress: number): Promise<Task> {
    const sql = `
      UPDATE tasks 
      SET progress = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await DatabaseUtils.run(sql, [progress, id]);
    
    const task = await this.findById(id);
    if (!task) {
      throw new Error('任务不存在');
    }
    
    return task;
  }

  // 删除任务
  static async delete(id: number): Promise<void> {
    const sql = 'DELETE FROM tasks WHERE id = ?';
    const result = await DatabaseUtils.run(sql, [id]);
    
    if (result.changes === 0) {
      throw new Error('任务不存在');
    }
  }

  // 获取项目的所有任务
  static async findByProject(projectId: number): Promise<Task[]> {
    const tasks = getTasks();
    const projectTasks = tasks.filter(t => t.projectId === projectId);
    
    // 获取项目信息
    const projects = require('../jsonDatabase').getProjects();
    const project = projects.find((p: any) => p.id === projectId);
    
    // 获取用户信息
    const users = require('../jsonDatabase').getUsers();
    
    return projectTasks.map(task => {
      const assignee = task.assignedTo ? users.find((u: any) => u.id === task.assignedTo) : null;
      const creator = users.find((u: any) => u.id === task.createdBy);
      
      return {
        id: task.id,
        projectId: task.projectId,
        name: task.name,
        description: task.description,
        startDate: task.startDate,
        endDate: task.endDate,
        progress: task.progress || 0,
        status: task.status,
        priority: task.priority,
        project: {
          id: task.projectId,
          name: project?.name || '',
          status: project?.status || ''
        },
        assignee: assignee ? {
          id: task.assignedTo,
          username: assignee.username,
          fullName: assignee.fullName
        } : undefined,
        creator: {
          id: task.createdBy,
          username: creator?.username || '',
          fullName: creator?.fullName || ''
        },
        blockReason: task.blockReason,
        createdAt: new Date(task.createdAt),
        updatedAt: new Date(task.updatedAt)
      };
    });
  }

  // 获取用户分配的任务
  static async findByAssignee(assigneeId: number): Promise<Task[]> {
    const sql = `
      SELECT 
        t.id, t.project_id as projectId, t.name, t.description, 
        t.start_date as startDate, t.end_date as endDate, t.progress, t.status, t.priority,
        t.assigned_to as assignedTo, t.created_by as createdBy, t.block_reason as blockReason,
        t.created_at as createdAt, t.updated_at as updatedAt,
        p.name as project_name, p.status as project_status,
        assignee.username as assignee_username, assignee.full_name as assignee_fullName,
        creator.username as creator_username, creator.full_name as creator_fullName
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      LEFT JOIN users creator ON t.created_by = creator.id
      WHERE t.assigned_to = ?
      ORDER BY t.created_at DESC
    `;
    
    const rows = await DatabaseUtils.getAll<any>(sql, [assigneeId]);
    
    return rows.map(row => ({
      id: row.id,
      projectId: row.projectId,
      name: row.name,
      description: row.description,
      startDate: row.startDate,
      endDate: row.endDate,
      progress: row.progress || 0,
      status: row.status,
      priority: row.priority,
      project: {
        id: row.projectId,
        name: row.project_name,
        status: row.project_status
      },
      assignee: row.assignedTo ? {
        id: row.assignedTo,
        username: row.assignee_username,
        fullName: row.assignee_fullName
      } : undefined,
      creator: {
        id: row.createdBy,
        username: row.creator_username,
        fullName: row.creator_fullName
      },
      blockReason: row.blockReason,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  }

  // 获取甘特图数据
  static async getGanttData(projectId?: number): Promise<any[]> {
    let sql = `
      SELECT 
        t.id, t.name, t.start_date as startDate, t.end_date as endDate, 
        t.progress, t.status, t.priority,
        t.assigned_to as assignedTo,
        assignee.username as assignee_username, assignee.full_name as assignee_fullName,
        p.id as project_id, p.name as project_name, p.status as project_status
      FROM tasks t
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      LEFT JOIN projects p ON t.project_id = p.id
    `;
    
    const params: any[] = [];
    if (projectId) {
      sql += ' WHERE t.project_id = ?';
      params.push(projectId);
    }
    
    sql += ' ORDER BY t.start_date ASC';
    
    const rows = await DatabaseUtils.getAll<any>(sql, params);
    
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      startDate: row.startDate,
      endDate: row.endDate,
      progress: row.progress || 0,
      status: row.status,
      priority: row.priority,
      assignee: row.assignedTo ? {
        id: row.assignedTo,
        username: row.assignee_username,
        fullName: row.assignee_fullName
      } : undefined,
      project: {
        id: row.project_id,
        name: row.project_name,
        status: row.project_status
      }
    }));
  }

  // 统计任务数量
  static async countByProject(projectId: number): Promise<{ total: number; completed: number; inProgress: number; todo: number }> {
    const sql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'TODO' THEN 1 ELSE 0 END) as todo
      FROM tasks 
      WHERE project_id = ?
    `;
    
    const result = await DatabaseUtils.getOne<any>(sql, [projectId]);
    
    return {
      total: result?.total || 0,
      completed: result?.completed || 0,
      inProgress: result?.inProgress || 0,
      todo: result?.todo || 0
    };
  }

  // 计算项目平均进度
  static async calculateProjectProgress(projectId: number): Promise<number> {
    const sql = `
      SELECT AVG(progress) as avgProgress
      FROM tasks 
      WHERE project_id = ?
    `;
    
    const result = await DatabaseUtils.getOne<{ avgProgress: number }>(sql, [projectId]);
    return Math.round(result?.avgProgress || 0);
  }
}
