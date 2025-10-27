# 数据存储设计文档

## 概述

本文档详细描述了项目管理系统的数据存储方案，包括当前实现和未来规划。

## 当前数据存储方式

### 1. 内存存储 (当前实现)

#### 存储位置
```typescript
// 服务端内存中的数据结构
server/src/services/userService.ts     - 用户数据
server/src/services/projectService.ts  - 项目数据
server/src/services/taskService.ts     - 任务数据
server/simple-server.js                - 简化版数据
```

#### 数据结构

##### 用户数据
```typescript
let users: any[] = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@example.com',
    fullName: '管理员',
    password: 'admin123', // 明文密码
    roles: ['admin'],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  // ... 更多用户
];
```

##### 项目数据
```typescript
let projects: any[] = [
  {
    id: 1,
    name: 'VDP开赛河项目',
    description: '华橙第一代可视对讲套装',
    startDate: '2025-08-01',
    endDate: '2026-01-01',
    status: 'ACTIVE',
    priority: 'HIGH',
    creator: { id: 1, username: 'admin', fullName: '管理员' },
    pm: { id: 4, username: 'liuchangjiang', fullName: '刘长江' },
    pl: { id: 5, username: 'zhuzhiwen', fullName: '祝智文' },
    taskCount: 5,
    completedTasks: 2,
    totalProgress: 88,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  // ... 更多项目
];
```

##### 任务数据
```typescript
let tasks: any[] = [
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
  // ... 更多任务
];
```

#### 内存存储特点

**优点**:
- ✅ 开发简单，无需数据库配置
- ✅ 启动快速，响应迅速
- ✅ 适合演示和测试环境
- ✅ 无需额外依赖

**缺点**:
- ❌ 数据不持久化，重启后丢失
- ❌ 不支持多实例部署
- ❌ 内存占用随数据增长
- ❌ 无法处理大量数据
- ❌ 不支持事务和并发控制

### 2. 文件存储 (日志)

#### 存储位置
```
server/logs/
├── combined.log  # 所有日志 (5MB轮转)
├── error.log     # 错误日志 (5MB轮转)
├── info.log      # 信息日志 (5MB轮转)
└── warn.log      # 警告日志 (5MB轮转)
```

#### 日志格式
```json
{
  "timestamp": "2025-10-17T09:58:11.123Z",
  "level": "info",
  "message": "HTTP Request",
  "service": "project-manager-api",
  "method": "GET",
  "url": "/api/projects",
  "ip": "::1",
  "userAgent": "Mozilla/5.0...",
  "userId": 1,
  "username": "admin",
  "statusCode": 200,
  "responseTime": "4ms",
  "contentLength": "1045"
}
```

#### 日志轮转策略
- **文件大小**: 5MB自动轮转
- **保留文件**: 最多5个历史文件
- **压缩**: 自动压缩历史文件

## 数据库存储设计 (计划中)

### 1. 数据库选择

#### MySQL 8.0
- **原因**: 成熟稳定，支持JSON字段，性能优秀
- **版本**: MySQL 8.0+
- **字符集**: utf8mb4
- **排序规则**: utf8mb4_unicode_ci

#### 连接配置
```typescript
// 环境变量配置
DATABASE_URL="mysql://root:password@localhost:3306/project_manager"
DB_HOST=localhost
DB_PORT=3306
DB_NAME=project_manager
DB_USER=root
DB_PASSWORD=password
```

### 2. 数据库表设计

#### 用户表 (users)
```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 角色表 (roles)
```sql
CREATE TABLE roles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  permissions JSON,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 用户角色关联表 (user_roles)
```sql
CREATE TABLE user_roles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  assigned_by INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_role (user_id, role_id)
);
```

#### 项目表 (projects)
```sql
CREATE TABLE projects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  status ENUM('PLANNING', 'ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED') DEFAULT 'PLANNING',
  priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
  created_by INT NOT NULL,
  pm_id INT, -- 项目经理ID
  pl_id INT, -- 项目负责人ID
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (pm_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (pl_id) REFERENCES users(id) ON DELETE SET NULL
);
```

#### 任务表 (tasks)
```sql
CREATE TABLE tasks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  project_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  progress INT DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status ENUM('TODO', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED') DEFAULT 'TODO',
  priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
  assigned_to INT,
  created_by INT NOT NULL,
  block_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 项目进度历史表 (project_progress_history)
```sql
CREATE TABLE project_progress_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  project_id INT NOT NULL,
  task_id INT,
  progress_percentage INT NOT NULL CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  updated_by INT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE
);
```

### 3. 索引设计

#### 性能优化索引
```sql
-- 用户表索引
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active);

-- 项目表索引
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_created_by ON projects(created_by);
CREATE INDEX idx_projects_dates ON projects(start_date, end_date);
CREATE INDEX idx_projects_pm ON projects(pm_id);
CREATE INDEX idx_projects_pl ON projects(pl_id);

-- 任务表索引
CREATE INDEX idx_tasks_project_id ON tasks(project_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_dates ON tasks(start_date, end_date);

-- 进度历史表索引
CREATE INDEX idx_progress_project_id ON project_progress_history(project_id);
CREATE INDEX idx_progress_updated_at ON project_progress_history(updated_at);
CREATE INDEX idx_progress_task_id ON project_progress_history(task_id);
```

### 4. 初始数据

#### 角色数据
```sql
INSERT INTO roles (name, display_name, permissions, description) VALUES
('admin', '管理员', '{"users": ["create", "read", "update", "delete"], "roles": ["assign"], "projects": ["read"]}', '系统管理员，负责用户权限分配'),
('project_manager', '项目经理', '{"projects": ["create", "read", "update"], "tasks": ["create", "read", "update"]}', '项目经理，负责项目信息录入和管理'),
('developer', '开发人员', '{"projects": ["read"], "tasks": ["read", "update_progress"]}', '开发人员，负责更新项目进度'),
('dev_manager', '开发经理', '{"projects": ["create", "read", "update", "delete"], "tasks": ["create", "read", "update", "delete"]}', '开发经理，可以查看所有项目，更改项目进度，录入项目信息'),
('pl', '项目负责人', '{"projects": ["read"], "tasks": ["read", "update"]}', '项目负责人，负责项目整体管理');
```

#### 默认管理员用户
```sql
INSERT INTO users (username, password_hash, email, full_name, is_active) VALUES
('admin', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj8J7QvQvQvQ', 'admin@example.com', '管理员', TRUE);

INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES
(1, 1, 1); -- 管理员角色
```

## 数据访问层设计

### 1. ORM选择

#### Prisma (推荐)
```typescript
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  email     String   @unique
  fullName  String?
  password  String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  // 关系
  createdProjects Project[] @relation("ProjectCreator")
  assignedTasks   Task[]    @relation("TaskAssignee")
  // ... 其他关系
}
```

### 2. 数据访问层接口

#### 用户数据访问
```typescript
interface UserRepository {
  findById(id: number): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(query: UserQuery): Promise<User[]>;
  create(userData: CreateUserData): Promise<User>;
  update(id: number, userData: UpdateUserData): Promise<User>;
  delete(id: number): Promise<void>;
}
```

#### 项目数据访问
```typescript
interface ProjectRepository {
  findById(id: number): Promise<Project | null>;
  findAll(query: ProjectQuery): Promise<Project[]>;
  create(projectData: CreateProjectData): Promise<Project>;
  update(id: number, projectData: UpdateProjectData): Promise<Project>;
  delete(id: number): Promise<void>;
  getGanttData(projectId?: number): Promise<GanttData[]>;
}
```

## 数据迁移方案

### 1. 迁移策略

#### 阶段1: 数据库准备
1. 安装MySQL数据库
2. 执行初始化脚本
3. 配置数据库连接
4. 测试数据库连接

#### 阶段2: 代码重构
1. 安装Prisma ORM
2. 定义数据模型
3. 生成Prisma客户端
4. 替换内存存储为数据库查询

#### 阶段3: 数据迁移
1. 创建数据迁移脚本
2. 备份现有内存数据
3. 导入到数据库
4. 验证数据完整性

#### 阶段4: 测试验证
1. 功能测试
2. 性能测试
3. 数据一致性验证
4. 回滚方案测试

### 2. 迁移脚本示例

#### 数据导出脚本
```typescript
// scripts/export-memory-data.ts
import { users, projects, tasks } from '../src/services';

async function exportData() {
  const data = {
    users,
    projects,
    tasks,
    exportedAt: new Date().toISOString()
  };
  
  await fs.writeFile('backup.json', JSON.stringify(data, null, 2));
  console.log('数据导出完成');
}
```

#### 数据导入脚本
```typescript
// scripts/import-to-database.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function importData() {
  const backupData = JSON.parse(await fs.readFile('backup.json', 'utf8'));
  
  // 导入用户数据
  for (const user of backupData.users) {
    await prisma.user.create({
      data: {
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        password: user.password,
        isActive: user.isActive
      }
    });
  }
  
  // 导入项目数据
  for (const project of backupData.projects) {
    await prisma.project.create({
      data: {
        name: project.name,
        description: project.description,
        startDate: new Date(project.startDate),
        endDate: new Date(project.endDate),
        status: project.status,
        priority: project.priority
      }
    });
  }
  
  console.log('数据导入完成');
}
```

## 性能优化

### 1. 查询优化

#### 索引优化
- 为常用查询字段创建索引
- 复合索引优化多条件查询
- 定期分析查询性能

#### 查询优化
```sql
-- 使用EXPLAIN分析查询性能
EXPLAIN SELECT * FROM projects p 
JOIN users u ON p.created_by = u.id 
WHERE p.status = 'ACTIVE';

-- 优化后的查询
SELECT p.*, u.username as creator_name 
FROM projects p 
JOIN users u ON p.created_by = u.id 
WHERE p.status = 'ACTIVE' 
AND p.created_at >= '2024-01-01';
```

### 2. 缓存策略

#### Redis缓存
```typescript
// 缓存用户信息
const userCache = new Map<string, User>();

async function getUserById(id: number): Promise<User> {
  const cacheKey = `user:${id}`;
  
  // 检查缓存
  if (userCache.has(cacheKey)) {
    return userCache.get(cacheKey);
  }
  
  // 查询数据库
  const user = await prisma.user.findUnique({ where: { id } });
  
  // 存入缓存
  userCache.set(cacheKey, user);
  
  return user;
}
```

### 3. 连接池配置

#### 数据库连接池
```typescript
// 数据库连接配置
const dbConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  pool: {
    min: 2,
    max: 10,
    acquireTimeoutMillis: 30000,
    idleTimeoutMillis: 30000
  }
};
```

## 备份和恢复

### 1. 备份策略

#### 自动备份
```bash
#!/bin/bash
# 每日备份脚本
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backup"
DB_NAME="project_manager"

# 创建备份目录
mkdir -p $BACKUP_DIR

# 数据库备份
mysqldump -u root -p$DB_PASSWORD $DB_NAME > $BACKUP_DIR/db_backup_$DATE.sql

# 压缩备份文件
gzip $BACKUP_DIR/db_backup_$DATE.sql

# 删除7天前的备份
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete

echo "备份完成: db_backup_$DATE.sql.gz"
```

#### 增量备份
```sql
-- 启用二进制日志
SET GLOBAL log_bin = ON;
SET GLOBAL binlog_format = 'ROW';

-- 备份二进制日志
mysqlbinlog --start-datetime="2024-01-01 00:00:00" \
  --stop-datetime="2024-01-02 00:00:00" \
  mysql-bin.000001 > incremental_backup.sql
```

### 2. 恢复策略

#### 完整恢复
```bash
#!/bin/bash
# 数据库恢复脚本
BACKUP_FILE=$1
DB_NAME="project_manager"

if [ -z "$BACKUP_FILE" ]; then
  echo "用法: $0 <备份文件>"
  exit 1
fi

# 解压备份文件
gunzip $BACKUP_FILE

# 恢复数据库
mysql -u root -p$DB_PASSWORD $DB_NAME < ${BACKUP_FILE%.gz}

echo "数据库恢复完成"
```

## 监控和告警

### 1. 数据库监控

#### 性能监控
```sql
-- 查询慢查询日志
SELECT * FROM mysql.slow_log 
WHERE start_time >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
ORDER BY start_time DESC;

-- 监控连接数
SHOW STATUS LIKE 'Threads_connected';
SHOW STATUS LIKE 'Max_used_connections';

-- 监控查询缓存
SHOW STATUS LIKE 'Qcache%';
```

#### 空间监控
```sql
-- 查看数据库大小
SELECT 
  table_schema AS 'Database',
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables 
GROUP BY table_schema;

-- 查看表大小
SELECT 
  table_name AS 'Table',
  ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)'
FROM information_schema.tables 
WHERE table_schema = 'project_manager'
ORDER BY (data_length + index_length) DESC;
```

### 2. 告警配置

#### 磁盘空间告警
```bash
#!/bin/bash
# 磁盘空间检查脚本
THRESHOLD=80
USAGE=$(df /var/lib/mysql | awk 'NR==2 {print $5}' | sed 's/%//')

if [ $USAGE -gt $THRESHOLD ]; then
  echo "警告: 数据库磁盘使用率超过 $THRESHOLD%"
  # 发送告警邮件或短信
fi
```

## 总结

当前系统使用内存存储，适合开发和演示环境。为了支持生产环境，需要迁移到MySQL数据库，并实现完整的数据访问层、缓存策略、备份恢复和监控告警功能。

### 迁移优先级
1. **高优先级**: 数据库设计和初始化
2. **中优先级**: 数据访问层重构
3. **低优先级**: 性能优化和监控

### 风险评估
- **数据丢失风险**: 内存存储重启后数据丢失
- **性能风险**: 单实例部署性能限制
- **安全风险**: 密码明文存储

### 建议
1. 尽快实施数据库迁移
2. 实现密码加密存储
3. 添加数据备份机制
4. 建立监控告警系统

