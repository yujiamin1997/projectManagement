# 项目管理系统设计文档

## 概述

项目管理系统是一个基于Web的全栈应用，用于管理项目进度、任务分配和团队协作。系统采用前后端分离架构，提供直观的甘特图视图来展示项目进度。

## 系统架构

### 整体架构图

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   前端 (React)   │    │   后端 (Node.js) │    │   数据存储层     │
│                 │    │                 │    │                 │
│ - React 18      │◄──►│ - Express.js    │◄──►│ - 内存存储       │
│ - TypeScript    │    │ - TypeScript    │    │ - MySQL (计划)   │
│ - Ant Design    │    │ - JWT 认证      │    │ - 日志文件       │
│ - D3.js 甘特图   │    │ - Winston 日志  │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 技术栈

#### 前端技术栈
- **框架**: React 18 + TypeScript
- **UI组件库**: Ant Design
- **状态管理**: React Hooks + Context API
- **图表库**: D3.js (甘特图)
- **HTTP客户端**: Axios
- **构建工具**: Create React App

#### 后端技术栈
- **框架**: Node.js + Express.js
- **语言**: TypeScript
- **认证**: JWT (JSON Web Tokens)
- **日志**: Winston + Morgan
- **验证**: Joi
- **安全**: Helmet + CORS + Rate Limiting

## 数据存储设计

### 当前存储方式

#### 1. 内存存储 (当前实现)
```typescript
// 数据存储在服务端内存中
let users: any[] = [...];
let projects: any[] = [...];
let tasks: any[] = [...];
let roles: any[] = [...];
```

**特点**:
- ✅ 开发简单，启动快速
- ✅ 无需数据库配置
- ❌ 数据不持久化，重启后丢失
- ❌ 不支持多实例部署
- ❌ 内存占用随数据增长

#### 2. 文件存储 (日志)
```typescript
// 日志文件存储在 server/logs/ 目录
- combined.log  // 所有日志
- error.log     // 错误日志
- info.log      // 信息日志
- warn.log      // 警告日志
```

#### 3. 数据库存储 (计划中)
```sql
-- MySQL 数据库设计
CREATE DATABASE project_manager;

-- 主要表结构
- users                    -- 用户表
- roles                    -- 角色表
- user_roles              -- 用户角色关联表
- projects                -- 项目表
- tasks                   -- 任务表
- project_progress_history -- 进度历史表
```

### 数据结构设计

#### 用户数据结构
```typescript
interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  password: string; // 明文存储，生产环境需要加密
  roles: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

#### 项目数据结构
```typescript
interface Project {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED' | 'PAUSED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  creator: User;
  pm: User; // 项目经理
  pl: User; // 项目负责人
  taskCount: number;
  completedTasks: number;
  totalProgress: number;
  createdAt: string;
  updatedAt: string;
}
```

#### 任务数据结构
```typescript
interface Task {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  progress: number; // 0-100
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  project: Project;
  assignee: User;
  creator: User;
  blockReason?: string;
  createdAt: string;
  updatedAt: string;
}
```

## API 设计

### 认证接口
```
POST /api/auth/login     - 用户登录
POST /api/auth/register  - 用户注册
GET  /api/auth/me        - 获取当前用户信息
POST /api/auth/logout    - 用户登出
```

### 用户管理接口
```
GET    /api/users         - 获取用户列表
POST   /api/users         - 创建用户
PUT    /api/users/:id     - 更新用户
DELETE /api/users/:id     - 删除用户
GET    /api/users/roles   - 获取角色列表
```

### 项目管理接口
```
GET    /api/projects           - 获取项目列表
POST   /api/projects           - 创建项目
GET    /api/projects/:id       - 获取项目详情
PUT    /api/projects/:id       - 更新项目
DELETE /api/projects/:id       - 删除项目
GET    /api/projects/gantt     - 获取所有项目甘特图数据
GET    /api/projects/:id/gantt - 获取单个项目甘特图数据
```

### 任务管理接口
```
GET    /api/tasks              - 获取任务列表
POST   /api/tasks              - 创建任务
GET    /api/tasks/:id          - 获取任务详情
PUT    /api/tasks/:id          - 更新任务
DELETE /api/tasks/:id          - 删除任务
PUT    /api/tasks/:id/progress - 更新任务进度
```

## 安全设计

### 认证机制
- **JWT Token**: 无状态认证
- **Token过期时间**: 7天
- **密码策略**: 明文存储 (需要改进)

### 权限控制
```typescript
// 角色权限矩阵
const permissions = {
  admin: ['*'], // 所有权限
  project_manager: ['project:read', 'project:write', 'task:read', 'task:write'],
  developer: ['task:read', 'task:write'],
  pl: ['project:read', 'task:read', 'task:write']
};
```

### 安全中间件
- **Helmet**: HTTP安全头
- **CORS**: 跨域请求控制
- **Rate Limiting**: 请求频率限制
- **Input Validation**: 输入验证

## 日志系统设计

### 日志类型
1. **请求日志**: 记录所有HTTP请求
2. **业务日志**: 记录业务操作
3. **错误日志**: 记录错误详情
4. **性能日志**: 记录响应时间

### 日志格式
```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "info",
  "message": "HTTP Request",
  "service": "project-manager-api",
  "method": "POST",
  "url": "/api/auth/login",
  "ip": "127.0.0.1",
  "userAgent": "Mozilla/5.0...",
  "userId": 1,
  "username": "admin",
  "statusCode": 200,
  "responseTime": "156ms"
}
```

### 日志文件
- `logs/combined.log` - 所有日志
- `logs/error.log` - 错误日志
- `logs/info.log` - 信息日志
- `logs/warn.log` - 警告日志

## 部署架构

### 开发环境
```
┌─────────────────┐    ┌─────────────────┐
│   前端开发服务器  │    │   后端开发服务器  │
│   Port: 3000    │◄──►│   Port: 5000    │
│   React Dev     │    │   Node.js Dev   │
└─────────────────┘    └─────────────────┘
```

### 生产环境 (计划)
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Nginx 反向代理  │    │   Node.js 应用   │    │   MySQL 数据库   │
│   Port: 80/443  │◄──►│   Port: 5000    │◄──►│   Port: 3306    │
│   SSL 证书      │    │   PM2 进程管理   │    │   数据持久化     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 性能优化

### 前端优化
- **代码分割**: React.lazy()
- **组件缓存**: React.memo()
- **虚拟滚动**: 大列表优化
- **图片优化**: WebP格式

### 后端优化
- **连接池**: 数据库连接复用
- **缓存策略**: Redis缓存
- **压缩**: Gzip压缩
- **CDN**: 静态资源分发

## 监控和运维

### 应用监控
- **健康检查**: `/health` 端点
- **性能监控**: 响应时间统计
- **错误监控**: 错误率统计
- **日志分析**: 日志查看器

### 运维工具
- **日志查看器**: `node log-viewer.js`
- **进程管理**: PM2
- **容器化**: Docker
- **CI/CD**: GitHub Actions

## 数据迁移计划

### 从内存存储到数据库存储

#### 阶段1: 数据库准备
1. 安装MySQL数据库
2. 执行初始化脚本
3. 配置数据库连接

#### 阶段2: 数据迁移
1. 创建数据迁移脚本
2. 备份现有内存数据
3. 导入到数据库

#### 阶段3: 代码重构
1. 替换内存存储为数据库查询
2. 添加数据访问层(DAO)
3. 实现事务管理

#### 阶段4: 测试验证
1. 功能测试
2. 性能测试
3. 数据一致性验证

## 扩展计划

### 短期目标 (1-3个月)
- [ ] 实现数据库存储
- [ ] 添加用户权限管理
- [ ] 完善错误处理
- [ ] 添加单元测试

### 中期目标 (3-6个月)
- [ ] 实现实时通知
- [ ] 添加文件上传功能
- [ ] 实现数据导出
- [ ] 添加移动端支持

### 长期目标 (6-12个月)
- [ ] 微服务架构
- [ ] 多租户支持
- [ ] 高级报表功能
- [ ] AI智能分析

## 风险评估

### 技术风险
- **数据丢失**: 内存存储重启后数据丢失
- **性能瓶颈**: 单实例部署性能限制
- **安全漏洞**: 密码明文存储

### 业务风险
- **用户增长**: 内存限制无法支持大量用户
- **数据一致性**: 多用户并发操作冲突
- **系统可用性**: 单点故障风险

### 缓解措施
- **数据备份**: 定期导出数据
- **监控告警**: 实时监控系统状态
- **安全加固**: 密码加密、HTTPS
- **负载均衡**: 多实例部署

## 总结

当前系统采用内存存储方式，适合开发和演示环境。为了支持生产环境，需要迁移到数据库存储，并完善安全、监控和运维功能。系统架构清晰，技术栈成熟，具有良好的扩展性。

