// JSON文件数据库实现 - 持久化存储，避免数据丢失
import fs from 'fs';
import path from 'path';

// 数据文件路径
const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const ROLES_FILE = path.join(DATA_DIR, 'roles.json');
const TASK_PROGRESS_RECORDS_FILE = path.join(DATA_DIR, 'task_progress_records.json');

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 加载数据文件
const loadData = (filePath: string, defaultValue: any[] = []): any[] => {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.warn(`⚠️ 加载数据文件失败 ${filePath}:`, error);
  }
  return defaultValue;
};

// 保存数据到文件
const saveData = (filePath: string, data: any[]): void => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`❌ 保存数据文件失败 ${filePath}:`, error);
    throw error;
  }
};

// 初始化数据库
export const initDatabase = async (): Promise<void> => {
  try {
    console.log('🔄 正在初始化JSON文件数据库...');
    
    // 加载现有数据
    const users = loadData(USERS_FILE);
    const projects = loadData(PROJECTS_FILE);
    const tasks = loadData(TASKS_FILE);
    const roles = loadData(ROLES_FILE);
    
    // 如果数据为空，初始化默认数据
    if (users.length === 0) {
      await initDefaultData();
    }
    
    console.log('✅ JSON文件数据库初始化完成');
    console.log(`📁 数据目录: ${DATA_DIR}`);
    console.log(`📊 当前数据: 用户 ${users.length} 个, 项目 ${projects.length} 个, 任务 ${tasks.length} 个`);
  } catch (error) {
    console.error('❌ JSON文件数据库初始化失败:', error);
    throw error;
  }
};

// 初始化默认数据
const initDefaultData = async (): Promise<void> => {
  console.log('🔄 正在初始化默认数据...');
  
  // 初始化角色
  const roles = [
    { id: 1, name: 'admin', displayName: '管理员', permissions: ['*'], description: '系统管理员' },
    { id: 2, name: 'project_manager', displayName: '项目经理', permissions: ['project:read', 'project:write', 'task:read', 'task:write'], description: '项目经理' },
    { id: 3, name: 'dev_manager', displayName: '开发经理', permissions: ['project:read', 'task:read', 'task:write'], description: '开发经理' },
    { id: 4, name: 'developer', displayName: '开发人员', permissions: ['task:read', 'task:write'], description: '开发人员' },
    { id: 5, name: 'pl', displayName: '项目负责人', permissions: ['task:read', 'task:write'], description: '项目负责人' }
  ];

  // 初始化用户
  const users = [
    {
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      fullName: '管理员',
      password: 'admin123',
      roles: ['admin'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 2,
      username: 'manager',
      email: 'manager@example.com',
      fullName: '项目经理',
      password: 'manager123',
      roles: ['project_manager'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 3,
      username: 'developer',
      email: 'developer@example.com',
      fullName: '开发人员',
      password: 'dev123',
      roles: ['developer'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 4,
      username: 'liuchangjiang',
      email: 'liuchangjiang@example.com',
      fullName: '刘长江',
      password: 'liuchangjiang123',
      roles: ['project_manager'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 5,
      username: 'zhuzhiwen',
      email: 'zhuzhiwen@example.com',
      fullName: '祝智文',
      password: 'zhuzhiwen123',
      roles: ['pl'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 6,
      username: 'heqilong',
      email: 'heqilong@example.com',
      fullName: '何启龙',
      password: 'heqilong123',
      roles: ['project_manager'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 7,
      username: 'lifuqiang',
      email: 'lifuqiang@example.com',
      fullName: '李付强',
      password: 'lifuqiang123',
      roles: ['pl'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 8,
      username: 'yujiamin',
      email: 'yujiamin@example.com',
      fullName: '于嘉民',
      password: 'yujiamin123',
      roles: ['developer'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 9,
      username: 'xuyonghao',
      email: 'xuyonghao@example.com',
      fullName: '徐永浩',
      password: 'xuyonghao123',
      roles: ['developer'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 10,
      username: 'yewenbing',
      email: 'yewenbing@example.com',
      fullName: '叶文兵',
      password: 'yewenbing123',
      roles: ['developer'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 11,
      username: 'luojian',
      email: 'luojian@example.com',
      fullName: '罗建',
      password: 'luojian123',
      roles: ['developer'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  // 初始化项目
  const projects = [
    {
      id: 1,
      name: 'VDP开赛河项目',
      description: '华橙第一代可视对讲套装',
      startDate: '2025-08-01',
      endDate: '2026-01-01',
      status: 'ACTIVE',
      priority: 'HIGH',
      createdBy: 1,
      pmId: 4,
      plId: 5,
      taskCount: 5,
      completedTasks: 2,
      totalProgress: 88,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 2,
      name: 'AOV尼罗河项目',
      description: '低功耗双目AOV项目',
      startDate: '2025-05-16',
      endDate: '2025-08-15',
      status: 'ACTIVE',
      priority: 'HIGH',
      createdBy: 1,
      pmId: 6,
      plId: 7,
      taskCount: 2,
      completedTasks: 2,
      totalProgress: 100,
      createdAt: '2025-05-08T00:00:00Z',
      updatedAt: '2025-05-08T00:00:00Z'
    }
  ];

  // 初始化任务
  const tasks = [
    {
      id: 1,
      projectId: 1,
      name: '室内机UI开发',
      description: '开发室内机用户界面',
      startDate: '2025-08-01',
      endDate: '2025-09-15',
      progress: 100,
      status: 'COMPLETED',
      priority: 'HIGH',
      assignedTo: 8,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-08-01T00:00:00Z',
      updatedAt: '2025-09-15T00:00:00Z'
    },
    {
      id: 2,
      projectId: 1,
      name: '门口机开发',
      description: '开发门口机功能',
      startDate: '2025-08-01',
      endDate: '2025-10-01',
      progress: 100,
      status: 'COMPLETED',
      priority: 'HIGH',
      assignedTo: 5,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-08-01T00:00:00Z',
      updatedAt: '2025-10-01T00:00:00Z'
    },
    {
      id: 3,
      projectId: 1,
      name: '消息模块开发',
      description: '开发消息推送模块',
      startDate: '2025-09-20',
      endDate: '2025-10-20',
      progress: 80,
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assignedTo: 9,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-09-20T00:00:00Z',
      updatedAt: '2025-10-15T00:00:00Z'
    },
    {
      id: 4,
      projectId: 1,
      name: '录像模块开发',
      description: '开发录像存储模块',
      startDate: '2025-09-20',
      endDate: '2025-10-20',
      progress: 80,
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assignedTo: 10,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-09-20T00:00:00Z',
      updatedAt: '2025-10-15T00:00:00Z'
    },
    {
      id: 5,
      projectId: 1,
      name: '配网模块开发',
      description: '开发网络配置模块',
      startDate: '2025-09-20',
      endDate: '2025-10-20',
      progress: 80,
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assignedTo: 11,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-09-20T00:00:00Z',
      updatedAt: '2025-10-15T00:00:00Z'
    },
    {
      id: 6,
      projectId: 2,
      name: '优化唤醒出流速度',
      description: '优化设备唤醒和出流速度',
      startDate: '2025-05-16',
      endDate: '2025-07-01',
      progress: 100,
      status: 'COMPLETED',
      priority: 'HIGH',
      assignedTo: 7,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-05-16T00:00:00Z',
      updatedAt: '2025-07-01T00:00:00Z'
    },
    {
      id: 7,
      projectId: 2,
      name: '产测优化',
      description: '优化生产测试流程',
      startDate: '2025-05-16',
      endDate: '2025-08-15',
      progress: 100,
      status: 'COMPLETED',
      priority: 'HIGH',
      assignedTo: 7,
      createdBy: 1,
      blockReason: null,
      createdAt: '2025-05-16T00:00:00Z',
      updatedAt: '2025-08-15T00:00:00Z'
    }
  ];

  // 保存数据到文件
  saveData(ROLES_FILE, roles);
  saveData(USERS_FILE, users);
  saveData(PROJECTS_FILE, projects);
  saveData(TASKS_FILE, tasks);
  
  console.log('✅ 默认数据初始化完成');
};

// 数据库工具函数
export class DatabaseUtils {
  // 执行查询并返回单行结果
  static async getOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    // 简化实现，直接返回null
    return null;
  }

  // 执行查询并返回多行结果
  static async getAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    // 简化实现，直接返回空数组
    return [];
  }

  // 执行插入、更新、删除操作
  static async run(sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> {
    // 简化实现
    return { lastID: 0, changes: 0 };
  }

  // 执行事务
  static async transaction<T>(callback: () => Promise<T>): Promise<T> {
    return await callback();
  }

  // 检查表是否存在
  static async tableExists(tableName: string): Promise<boolean> {
    return true;
  }

  // 获取表结构信息
  static async getTableSchema(tableName: string): Promise<any[]> {
    return [];
  }

  // 备份数据库
  static async backupDatabase(backupPath: string): Promise<void> {
    // 创建备份目录
    const backupDir = path.dirname(backupPath);
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    // 复制所有数据文件到备份目录
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDataDir = path.join(backupDir, `backup-${timestamp}`);
    fs.mkdirSync(backupDataDir, { recursive: true });
    
    fs.copyFileSync(USERS_FILE, path.join(backupDataDir, 'users.json'));
    fs.copyFileSync(PROJECTS_FILE, path.join(backupDataDir, 'projects.json'));
    fs.copyFileSync(TASKS_FILE, path.join(backupDataDir, 'tasks.json'));
    fs.copyFileSync(ROLES_FILE, path.join(backupDataDir, 'roles.json'));
    
    console.log(`✅ 数据备份完成: ${backupDataDir}`);
  }
}

// 获取数据
export const getUsers = (): any[] => loadData(USERS_FILE);
export const getProjects = (): any[] => loadData(PROJECTS_FILE);
export const getTasks = (): any[] => loadData(TASKS_FILE);
export const getRoles = (): any[] => loadData(ROLES_FILE);
export const getTaskProgressRecords = (): any[] => loadData(TASK_PROGRESS_RECORDS_FILE);

// 设置数据
export const setUsers = (newUsers: any[]): void => saveData(USERS_FILE, newUsers);
export const setProjects = (newProjects: any[]): void => saveData(PROJECTS_FILE, newProjects);
export const setTasks = (newTasks: any[]): void => saveData(TASKS_FILE, newTasks);
export const setRoles = (newRoles: any[]): void => saveData(ROLES_FILE, newRoles);
export const setTaskProgressRecords = (newRecords: any[]): void => saveData(TASK_PROGRESS_RECORDS_FILE, newRecords);

// 关闭数据库连接
export const closeDatabase = async (): Promise<void> => {
  console.log('✅ JSON文件数据库连接已关闭');
};

// 导出数据库实例
export default null;

