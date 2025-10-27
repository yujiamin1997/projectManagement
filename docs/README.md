# 项目管理系统文档

## 项目概述

项目管理系统是一个基于Web的全栈应用，用于管理项目进度、任务分配和团队协作。系统采用前后端分离架构，提供直观的甘特图视图来展示项目进度。

## 技术栈

### 前端
- **框架**: React 18 + TypeScript
- **UI组件库**: Ant Design 5.x
- **图表库**: D3.js (甘特图)
- **状态管理**: React Hooks + Context API
- **HTTP客户端**: Axios
- **构建工具**: Create React App

### 后端
- **运行时**: Node.js 18+
- **框架**: Express.js 4.x
- **语言**: TypeScript 5.x
- **认证**: JWT (JSON Web Tokens)
- **日志**: Winston + Morgan
- **验证**: Joi
- **安全**: Helmet + CORS + Rate Limiting

### 数据存储
- **当前**: 内存存储 (开发/演示)
- **计划**: MySQL 8.0 (生产环境)
- **日志**: 文件存储 (Winston)

## 项目结构

```
projectMgr/
├── client/                 # 前端应用
│   ├── src/
│   │   ├── components/     # 公共组件
│   │   ├── pages/         # 页面组件
│   │   ├── services/      # API服务
│   │   ├── store/         # 状态管理
│   │   ├── types/         # 类型定义
│   │   ├── utils/         # 工具函数
│   │   └── router/        # 路由配置
│   ├── package.json
│   └── tsconfig.json
├── server/                 # 后端应用
│   ├── src/
│   │   ├── controllers/   # 控制器层
│   │   ├── services/      # 业务逻辑层
│   │   ├── routes/        # 路由层
│   │   ├── middleware/    # 中间件
│   │   ├── lib/           # 工具库
│   │   └── types/         # 类型定义
│   ├── logs/              # 日志文件
│   ├── package.json
│   └── tsconfig.json
├── database/               # 数据库脚本
│   └── init.sql
├── docs/                   # 项目文档
│   ├── API.md             # API文档
│   ├── DATABASE.md        # 数据库设计
│   ├── DEPLOYMENT.md      # 部署文档
│   ├── DEVELOPMENT.md     # 开发文档
│   ├── SYSTEM_DESIGN.md   # 系统设计
│   ├── DATA_STORAGE.md    # 数据存储设计
│   ├── ARCHITECTURE.md    # 架构设计
│   └── README.md          # 文档索引
├── docker-compose.yml     # Docker编排
├── package.json           # 根项目配置
└── README.md              # 项目说明
```

## 快速开始

### 环境要求
- Node.js 18+
- npm 或 yarn
- MySQL 8.0+ (可选，当前使用内存存储)

### 安装依赖
```bash
# 安装根项目依赖
npm install

# 安装前端依赖
cd client && npm install

# 安装后端依赖
cd server && npm install
```

### 启动开发环境
```bash
# 启动完整应用 (前端 + 后端)
npm run dev

# 或分别启动
npm run dev:client  # 启动前端 (端口 3000)
npm run dev:server  # 启动后端 (端口 5000)
```

### 访问应用
- **前端**: http://localhost:3000
- **后端API**: http://localhost:5000/api
- **健康检查**: http://localhost:5000/health

## 功能特性

### 已实现功能
- ✅ 用户认证 (登录/注册)
- ✅ 项目管理 (CRUD操作)
- ✅ 任务管理 (进度跟踪)
- ✅ 甘特图视图 (D3.js)
- ✅ 权限控制 (基于角色)
- ✅ 日志系统 (Winston)
- ✅ 错误处理 (统一错误处理)
- ✅ 请求监控 (性能监控)

### 计划功能
- 🔄 数据库存储 (MySQL)
- 🔄 文件上传
- 🔄 实时通知
- 🔄 数据导出
- 🔄 移动端支持

## 数据存储

### 当前存储方式
- **内存存储**: 数据存储在服务端内存中
- **文件日志**: 操作日志存储在文件中
- **特点**: 重启后数据丢失，适合开发演示

### 数据结构
```typescript
// 用户数据
interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roles: string[];
  isActive: boolean;
}

// 项目数据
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
}

// 任务数据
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
}
```

## API接口

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `GET /api/auth/me` - 获取当前用户信息
- `POST /api/auth/logout` - 用户登出

### 用户管理
- `GET /api/users` - 获取用户列表
- `POST /api/users` - 创建用户
- `PUT /api/users/:id` - 更新用户
- `DELETE /api/users/:id` - 删除用户

### 项目管理
- `GET /api/projects` - 获取项目列表
- `POST /api/projects` - 创建项目
- `GET /api/projects/:id` - 获取项目详情
- `PUT /api/projects/:id` - 更新项目
- `DELETE /api/projects/:id` - 删除项目
- `GET /api/projects/gantt` - 获取甘特图数据

### 任务管理
- `GET /api/tasks` - 获取任务列表
- `POST /api/tasks` - 创建任务
- `PUT /api/tasks/:id` - 更新任务
- `PUT /api/tasks/:id/progress` - 更新任务进度

## 权限系统

### 角色定义
- **admin**: 系统管理员，拥有所有权限
- **project_manager**: 项目经理，可以管理项目和任务
- **developer**: 开发人员，可以查看和更新任务
- **pl**: 项目负责人，负责项目整体管理

### 权限矩阵
```typescript
const permissions = {
  admin: ['*'], // 所有权限
  project_manager: [
    'project:read', 'project:write', 
    'task:read', 'task:write'
  ],
  developer: ['task:read', 'task:write'],
  pl: ['project:read', 'task:read', 'task:write']
};
```

## 日志系统

### 日志类型
- **请求日志**: 记录所有HTTP请求
- **业务日志**: 记录业务操作
- **错误日志**: 记录错误详情
- **性能日志**: 记录响应时间

### 日志文件
- `server/logs/combined.log` - 所有日志
- `server/logs/error.log` - 错误日志
- `server/logs/info.log` - 信息日志
- `server/logs/warn.log` - 警告日志

### 日志查看
```bash
# 使用日志查看器
cd server
node log-viewer.js

# 命令行查看
node log-viewer.js list    # 列出日志文件
node log-viewer.js tail 1  # 查看日志文件
node log-viewer.js search "登录"  # 搜索日志
```

## 部署指南

### 开发环境
```bash
# 启动开发服务器
npm run dev

# 或分别启动
npm run dev:client  # 前端开发服务器
npm run dev:server  # 后端开发服务器
```

### 生产环境
```bash
# 构建应用
npm run build

# 启动生产服务器
npm start
```

### Docker部署
```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

## 开发指南

### 代码规范
- 使用TypeScript进行类型检查
- 遵循ESLint规则
- 使用Prettier格式化代码
- 编写单元测试

### 提交规范
```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式
refactor: 重构
test: 测试
chore: 构建过程或辅助工具的变动
```

### 分支策略
- `main`: 主分支，生产环境代码
- `develop`: 开发分支，集成开发功能
- `feature/*`: 功能分支
- `hotfix/*`: 热修复分支

## 测试

### 运行测试
```bash
# 前端测试
cd client && npm test

# 后端测试
cd server && npm test

# 端到端测试
npm run test:e2e
```

### 测试覆盖率
```bash
# 生成测试覆盖率报告
npm run test:coverage
```

## 监控和运维

### 健康检查
- **端点**: `/health`
- **返回**: 服务器状态、运行时间、内存使用等

### 性能监控
- 请求响应时间监控
- 内存使用监控
- 错误率监控
- 慢查询监控

### 日志监控
- 实时日志查看
- 错误日志告警
- 性能日志分析

## 故障排除

### 常见问题

#### 1. 端口占用
```bash
# 查看端口占用
netstat -ano | findstr :5000

# 终止进程
taskkill /F /PID <PID>
```

#### 2. 依赖安装失败
```bash
# 清除缓存
npm cache clean --force

# 删除node_modules重新安装
rm -rf node_modules package-lock.json
npm install
```

#### 3. TypeScript编译错误
```bash
# 检查TypeScript配置
npx tsc --noEmit

# 重新生成类型定义
npm run build
```

### 日志分析
```bash
# 查看错误日志
tail -f server/logs/error.log

# 搜索特定错误
grep "ERROR" server/logs/combined.log

# 分析性能问题
grep "Slow request" server/logs/combined.log
```

## 贡献指南

### 开发流程
1. Fork项目
2. 创建功能分支
3. 提交代码
4. 创建Pull Request
5. 代码审查
6. 合并代码

### 代码审查
- 代码质量检查
- 功能测试
- 性能测试
- 安全审查

## 许可证

本项目采用MIT许可证，详见LICENSE文件。

## 联系方式

- **项目维护者**: 开发团队
- **问题反馈**: GitHub Issues
- **功能建议**: GitHub Discussions

## 更新日志

### v1.0.0 (2024-01-15)
- 初始版本发布
- 基础功能实现
- 甘特图视图
- 用户权限管理

### 计划版本
- v1.1.0: 数据库存储支持
- v1.2.0: 文件上传功能
- v1.3.0: 实时通知
- v2.0.0: 微服务架构

---

## 文档导航

- [API文档](./API.md) - 详细的API接口文档
- [数据库设计](./DATABASE.md) - 数据库表结构和设计
- [部署文档](./DEPLOYMENT.md) - 部署和运维指南
- [开发文档](./DEVELOPMENT.md) - 开发环境搭建和开发指南
- [系统设计](./SYSTEM_DESIGN.md) - 系统整体设计文档
- [数据存储设计](./DATA_STORAGE.md) - 数据存储方案设计
- [架构设计](./ARCHITECTURE.md) - 系统架构设计文档

