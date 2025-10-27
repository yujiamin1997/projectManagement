// 模拟数据，用于测试
export const mockUsers = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@example.com',
    fullName: '管理员',
    passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj8J7QvQvQvQ', // password: admin123
    isActive: true,
    userRoles: [
      { role: { name: 'admin' } }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 2,
    username: 'manager',
    email: 'manager@example.com',
    fullName: '项目经理',
    passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj8J7QvQvQvQ', // password: manager123
    isActive: true,
    userRoles: [
      { role: { name: 'project_manager' } }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 3,
    username: 'developer',
    email: 'dev@example.com',
    fullName: '开发人员',
    passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj8J7QvQvQvQ', // password: dev123
    isActive: true,
    userRoles: [
      { role: { name: 'developer' } }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }
];

export const mockProjects = [
  {
    id: 1,
    name: '项目管理系统',
    description: '开发一个完整的项目管理系统',
    startDate: '2024-01-01',
    endDate: '2024-06-30',
    status: 'ACTIVE',
    priority: 'HIGH',
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    taskCount: 5,
    completedTasks: 2,
    totalProgress: 40,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z'
  },
  {
    id: 2,
    name: '用户管理模块',
    description: '实现用户注册、登录、权限管理功能',
    startDate: '2024-01-15',
    endDate: '2024-03-15',
    status: 'ACTIVE',
    priority: 'MEDIUM',
    creator: { id: 2, username: 'manager', fullName: '项目经理' },
    taskCount: 3,
    completedTasks: 1,
    totalProgress: 33,
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-20T00:00:00Z'
  }
];

export const mockTasks = [
  {
    id: 1,
    name: '数据库设计',
    description: '设计项目数据库结构',
    startDate: '2024-01-01',
    endDate: '2024-01-10',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 1, name: '项目管理系统', status: 'ACTIVE' },
    assignee: { id: 3, username: 'developer', fullName: '开发人员' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-10T00:00:00Z'
  },
  {
    id: 2,
    name: '用户认证系统',
    description: '实现用户登录注册功能',
    startDate: '2024-01-11',
    endDate: '2024-01-25',
    progress: 80,
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    project: { id: 1, name: '项目管理系统', status: 'ACTIVE' },
    assignee: { id: 3, username: 'developer', fullName: '开发人员' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    createdAt: '2024-01-11T00:00:00Z',
    updatedAt: '2024-01-20T00:00:00Z'
  },
  {
    id: 3,
    name: '项目管理界面',
    description: '开发项目管理的前端界面',
    startDate: '2024-01-26',
    endDate: '2024-02-15',
    progress: 0,
    status: 'TODO',
    priority: 'MEDIUM',
    project: { id: 1, name: '项目管理系统', status: 'ACTIVE' },
    assignee: { id: 3, username: 'developer', fullName: '开发人员' },
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    createdAt: '2024-01-26T00:00:00Z',
    updatedAt: '2024-01-26T00:00:00Z'
  },
  {
    id: 4,
    name: '用户注册功能',
    description: '实现用户注册功能',
    startDate: '2024-01-15',
    endDate: '2024-01-30',
    progress: 100,
    status: 'COMPLETED',
    priority: 'HIGH',
    project: { id: 2, name: '用户管理模块', status: 'ACTIVE' },
    assignee: { id: 3, username: 'developer', fullName: '开发人员' },
    creator: { id: 2, username: 'manager', fullName: '项目经理' },
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-30T00:00:00Z'
  },
  {
    id: 5,
    name: '权限管理系统',
    description: '实现基于角色的权限控制',
    startDate: '2024-02-01',
    endDate: '2024-02-28',
    progress: 30,
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    project: { id: 2, name: '用户管理模块', status: 'ACTIVE' },
    assignee: { id: 3, username: 'developer', fullName: '开发人员' },
    creator: { id: 2, username: 'manager', fullName: '项目经理' },
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-02-10T00:00:00Z'
  }
];
