// 主应用入口文件
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// 类型定义
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        email: string;
        fullName?: string;
        roles: string[];
      };
    }
  }
}

import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import { logInfo, logError } from './lib/logger';
import { initDatabase } from './database/jsonDatabase';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import projectRoutes from './routes/projects';
import taskRoutes from './routes/tasks';
import weciRoutes from './routes/weci';
import taskProgressRoutes from './routes/taskProgress';

// 加载环境变量
dotenv.config();

// 确保日志目录存在
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const app = express();
const PORT = process.env.PORT || 5000;

// 安全中间件
app.use(helmet());

// 跨域配置
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// 限流配置
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15分钟
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'), // 限制每个IP 15分钟内最多100个请求
  message: {
    success: false,
    message: '请求过于频繁，请稍后再试',
    code: 429
  }
});
app.use('/api/', limiter);

// 请求日志中间件
app.use(requestLogger);

// 解析JSON请求体
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务器运行正常',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/projects', projectRoutes);  // 项目路由包含分支管理
app.use('/api', weciRoutes);
app.use('/api', taskProgressRoutes);

// 404处理
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务器
const startServer = async () => {
  try {
    // 初始化数据库
    console.log('🔄 正在初始化数据库...');
    await initDatabase();
    console.log('✅ 数据库初始化完成');

    // 内存数据库已自动初始化数据

    // 启动HTTP服务器
    app.listen(PORT, () => {
      console.log(`\n🚀 服务器启动成功!`);
      console.log(`📊 环境: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API地址: http://localhost:${PORT}/api`);
      console.log(`💚 健康检查: http://localhost:${PORT}/health`);
      console.log(`📝 日志目录: ${logsDir}`);
      console.log(`🗄️  数据库: JSON文件存储 (${path.join(process.cwd(), 'data')})`);
      console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
      console.log(`\n🔍 日志功能已启用:`);
      console.log(`   - 请求日志: 记录所有HTTP请求`);
      console.log(`   - 错误日志: 记录错误详情`);
      console.log(`   - 业务日志: 记录业务操作`);
      console.log(`   - 性能监控: 记录响应时间`);
      console.log(`\n📋 日志文件:`);
      console.log(`   - ${path.join(logsDir, 'combined.log')} (所有日志)`);
      console.log(`   - ${path.join(logsDir, 'error.log')} (错误日志)`);
      console.log(`\n${'='.repeat(50)}\n`);
      
      // 记录启动日志
      logInfo('Server started', {
        port: PORT,
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
        database: 'JSON Files'
      });
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    logError('Server startup failed', error);
    process.exit(1);
  }
};

// 启动应用
startServer();

export default app;
