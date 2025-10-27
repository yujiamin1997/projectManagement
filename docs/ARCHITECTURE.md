# 系统架构设计文档

## 概述

项目管理系统采用前后端分离的架构设计，前端使用React技术栈，后端使用Node.js技术栈，数据存储当前使用内存存储，计划迁移到MySQL数据库。

## 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户界面层                                │
├─────────────────────────────────────────────────────────────────┤
│  Web浏览器  │  React应用  │  Ant Design  │  D3.js甘特图  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                        API网关层                                │
├─────────────────────────────────────────────────────────────────┤
│  Nginx反向代理  │  SSL终止  │  负载均衡  │  静态资源服务  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       应用服务层                                │
├─────────────────────────────────────────────────────────────────┤
│  Express.js  │  TypeScript  │  JWT认证  │  中间件  │  路由  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       业务逻辑层                                │
├─────────────────────────────────────────────────────────────────┤
│  用户服务  │  项目服务  │  任务服务  │  权限服务  │  日志服务  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       数据存储层                                │
├─────────────────────────────────────────────────────────────────┤
│  内存存储(当前)  │  MySQL(计划)  │  日志文件  │  缓存(Redis)  │
└─────────────────────────────────────────────────────────────────┘
```

## 前端架构

### 技术栈
- **框架**: React 18 + TypeScript
- **UI组件库**: Ant Design 5.x
- **状态管理**: React Hooks + Context API
- **图表库**: D3.js (甘特图)
- **HTTP客户端**: Axios
- **构建工具**: Create React App
- **样式**: CSS Modules + Ant Design

### 目录结构
```
client/src/
├── components/          # 公共组件
│   ├── GanttChart.tsx   # 甘特图组件
│   └── MainLayout.tsx   # 主布局组件
├── pages/               # 页面组件
│   ├── DashboardPage.tsx
│   ├── HomePage.tsx
│   ├── LoginPage.tsx
│   ├── MainPage.tsx
│   ├── ProjectDetailPage.tsx
│   ├── ProjectPage.tsx
│   ├── RegisterPage.tsx
│   └── UserManagementPage.tsx
├── services/            # API服务
│   ├── api.ts
│   ├── authService.ts
│   ├── projectService.ts
│   ├── taskService.ts
│   └── userService.ts
├── store/               # 状态管理
│   ├── authStore.ts
│   └── projectStore.ts
├── types/               # 类型定义
│   └── index.ts
├── utils/               # 工具函数
│   └── index.ts
└── router/              # 路由配置
    └── index.tsx
```

### 组件设计

#### 甘特图组件
```typescript
interface GanttChartProps {
  data: GanttData[];
  onTaskUpdate?: (taskId: number, progress: number) => void;
  onTaskSelect?: (task: Task) => void;
}

const GanttChart: React.FC<GanttChartProps> = ({ data, onTaskUpdate, onTaskSelect }) => {
  // D3.js 甘特图实现
  // 支持拖拽、缩放、进度更新
};
```

#### 主布局组件
```typescript
interface MainLayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, user, onLogout }) => {
  // Ant Design Layout 实现
  // 包含侧边栏、头部、内容区域
};
```

### 状态管理

#### 认证状态
```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<{
  state: AuthState;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  register: (userData: RegisterData) => Promise<void>;
}>();
```

#### 项目状态
```typescript
interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
}

const ProjectContext = createContext<{
  state: ProjectState;
  loadProjects: () => Promise<void>;
  loadProject: (id: number) => Promise<void>;
  updateTaskProgress: (taskId: number, progress: number) => Promise<void>;
}>();
```

## 后端架构

### 技术栈
- **运行时**: Node.js 18+
- **框架**: Express.js 4.x
- **语言**: TypeScript 5.x
- **认证**: JWT (JSON Web Tokens)
- **日志**: Winston + Morgan
- **验证**: Joi
- **安全**: Helmet + CORS + Rate Limiting
- **进程管理**: PM2

### 目录结构
```
server/src/
├── controllers/         # 控制器层
│   ├── authController.ts
│   ├── projectController.ts
│   ├── taskController.ts
│   └── userController.ts
├── services/            # 业务逻辑层
│   ├── projectService.ts
│   ├── taskService.ts
│   └── userService.ts
├── routes/              # 路由层
│   ├── auth.ts
│   ├── projects.ts
│   ├── tasks.ts
│   └── users.ts
├── middleware/          # 中间件
│   ├── errorHandler.ts
│   ├── notFoundHandler.ts
│   ├── requestLogger.ts
│   └── validation.ts
├── lib/                 # 工具库
│   ├── logger.ts
│   └── mockData.ts
├── types/               # 类型定义
│   └── express.d.ts
└── index.ts             # 应用入口
```

### 分层架构

#### 控制器层 (Controllers)
```typescript
export class ProjectController {
  static getProjects = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page, limit, search, status, priority } = req.query;
    
    const result = await ProjectService.getProjects({
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      search: search as string,
      status: status as string,
      priority: priority as string
    });

    res.json({
      success: true,
      data: result
    });
  });
}
```

#### 服务层 (Services)
```typescript
export class ProjectService {
  static async getProjects(query: ProjectQuery): Promise<ProjectListResult> {
    // 业务逻辑处理
    // 数据验证
    // 调用数据访问层
  }
  
  static async createProject(data: CreateProjectData): Promise<Project> {
    // 项目创建逻辑
    // 权限检查
    // 数据持久化
  }
}
```

#### 路由层 (Routes)
```typescript
const router = express.Router();

router.get('/', ProjectController.getProjects);
router.post('/', ProjectController.createProject);
router.get('/:id', ProjectController.getProjectById);
router.put('/:id', ProjectController.updateProject);
router.delete('/:id', ProjectController.deleteProject);

export default router;
```

### 中间件架构

#### 请求日志中间件
```typescript
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // 记录请求开始
  console.log(`📥 ${req.method} ${req.originalUrl} - ${new Date().toLocaleString()}`);
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logRequest(req, res, responseTime);
  });

  next();
};
```

#### 错误处理中间件
```typescript
export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 详细错误日志记录
  logError('Application Error', err, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user?.id,
    username: req.user?.username,
  });

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || '服务器内部错误',
    code: err.statusCode || 500,
  });
};
```

## 数据流架构

### 请求处理流程
```
1. 客户端请求 → 2. Nginx反向代理 → 3. Express应用
                ↓
4. 中间件处理 → 5. 路由匹配 → 6. 控制器处理
                ↓
7. 服务层业务逻辑 → 8. 数据访问层 → 9. 数据存储
                ↓
10. 响应数据 ← 11. 数据格式化 ← 12. 错误处理
```

### 数据流向
```
前端组件 → API服务 → HTTP请求 → 后端路由 → 控制器 → 服务层 → 数据存储
    ↑                                                                      ↓
    ← 响应数据 ← JSON格式化 ← 业务逻辑处理 ← 数据查询 ← 数据访问层 ←
```

## 安全架构

### 认证授权
```typescript
// JWT Token 生成
const token = jwt.sign(
  { userId: user.id, username: user.username },
  JWT_SECRET,
  { expiresIn: '7d' }
);

// 权限验证中间件
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: '访问令牌缺失' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: '无效的访问令牌' });
  }
};
```

### 权限控制
```typescript
// 角色权限矩阵
const permissions = {
  admin: ['*'], // 所有权限
  project_manager: [
    'project:read', 'project:write', 
    'task:read', 'task:write'
  ],
  developer: ['task:read', 'task:write'],
  pl: ['project:read', 'task:read', 'task:write']
};

// 权限检查中间件
const checkPermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user || !hasPermission(user.roles, permission)) {
      return res.status(403).json({ success: false, message: '权限不足' });
    }
    next();
  };
};
```

### 安全中间件
```typescript
// 安全头设置
app.use(helmet());

// 跨域配置
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// 请求频率限制
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 1000, // 限制每个IP 15分钟内最多100个请求
  message: {
    success: false,
    message: '请求过于频繁，请稍后再试',
    code: 429
  }
});
app.use('/api/', limiter);
```

## 部署架构

### 开发环境
```
┌─────────────────┐    ┌─────────────────┐
│   前端开发服务器  │    │   后端开发服务器  │
│   Port: 3000    │◄──►│   Port: 5000    │
│   React Dev     │    │   Node.js Dev   │
│   Hot Reload    │    │   Nodemon       │
└─────────────────┘    └─────────────────┘
```

### 生产环境
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Nginx 反向代理  │    │   Node.js 应用   │    │   MySQL 数据库   │
│   Port: 80/443  │◄──►│   Port: 5000    │◄──►│   Port: 3306    │
│   SSL 证书      │    │   PM2 进程管理   │    │   数据持久化     │
│   静态资源服务   │    │   集群模式       │    │   主从复制       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Docker容器化
```dockerfile
# 前端 Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```dockerfile
# 后端 Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

### 容器编排
```yaml
# docker-compose.yml
version: '3.8'
services:
  frontend:
    build: ./client
    ports:
      - "80:80"
    depends_on:
      - backend

  backend:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=mysql://root:password@db:3306/project_manager
    depends_on:
      - db

  db:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=password
      - MYSQL_DATABASE=project_manager
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

volumes:
  mysql_data:
```

## 监控架构

### 应用监控
```typescript
// 健康检查端点
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务器运行正常',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.version
  });
});
```

### 日志监控
```typescript
// 日志配置
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console()
  ]
});
```

### 性能监控
```typescript
// 性能监控中间件
const performanceMonitor = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, url } = req;
    const { statusCode } = res;
    
    // 记录慢请求
    if (duration > 1000) {
      logger.warn('Slow request detected', {
        method,
        url,
        statusCode,
        duration: `${duration}ms`
      });
    }
    
    // 记录性能指标
    logger.info('Request performance', {
      method,
      url,
      statusCode,
      duration: `${duration}ms`
    });
  });
  
  next();
};
```

## 扩展架构

### 微服务架构 (未来)
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   用户服务       │    │   项目服务       │    │   任务服务       │
│   Port: 5001    │    │   Port: 5002    │    │   Port: 5003    │
│   - 认证授权     │    │   - 项目管理     │    │   - 任务管理     │
│   - 用户管理     │    │   - 进度跟踪     │    │   - 状态更新     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   API 网关       │
                    │   Port: 5000    │
                    │   - 路由转发     │
                    │   - 负载均衡     │
                    │   - 认证统一     │
                    └─────────────────┘
```

### 缓存架构
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   应用层         │    │   缓存层         │    │   数据库层       │
│   Express.js     │◄──►│   Redis         │◄──►│   MySQL         │
│   - 业务逻辑     │    │   - 会话存储     │    │   - 数据持久化   │
│   - API接口      │    │   - 数据缓存     │    │   - 事务处理     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 总结

当前系统采用前后端分离的架构，具有良好的可维护性和扩展性。前端使用React技术栈，后端使用Node.js技术栈，数据存储当前使用内存存储，计划迁移到MySQL数据库。

### 架构优势
- **前后端分离**: 职责清晰，开发效率高
- **技术栈成熟**: React + Node.js 生态完善
- **可扩展性**: 支持水平扩展和微服务架构
- **安全性**: 多层安全防护机制

### 改进方向
- **数据持久化**: 迁移到MySQL数据库
- **缓存优化**: 引入Redis缓存
- **监控完善**: 添加APM监控
- **容器化**: Docker容器化部署
- **CI/CD**: 自动化部署流程

