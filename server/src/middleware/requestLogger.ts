// 请求日志中间件
import { Request, Response, NextFunction } from 'express';
import { logRequest } from '../lib/logger';

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // 记录请求开始
  console.log(`\n📥 ${req.method} ${req.originalUrl} - ${new Date().toLocaleString()}`);
  console.log(`👤 IP: ${req.ip || req.connection.remoteAddress}`);
  console.log(`🌐 User-Agent: ${req.get('User-Agent')}`);
  
  if (req.user) {
    console.log(`👨‍💼 用户: ${req.user.username} (ID: ${req.user.id})`);
  }
  
  if (req.body && Object.keys(req.body).length > 0) {
    console.log(`📦 请求体:`, JSON.stringify(req.body, null, 2));
  }
  
  if (req.query && Object.keys(req.query).length > 0) {
    console.log(`🔍 查询参数:`, JSON.stringify(req.query, null, 2));
  }

  // 监听响应完成事件
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    
    // 使用颜色编码状态码
    let statusColor = '';
    if (res.statusCode >= 200 && res.statusCode < 300) {
      statusColor = '\x1b[32m'; // 绿色
    } else if (res.statusCode >= 300 && res.statusCode < 400) {
      statusColor = '\x1b[33m'; // 黄色
    } else if (res.statusCode >= 400) {
      statusColor = '\x1b[31m'; // 红色
    }
    
    console.log(`📤 ${statusColor}${res.statusCode}\x1b[0m ${req.method} ${req.originalUrl} - ${responseTime}ms`);
    
    // 记录到日志文件
    logRequest(req, res, responseTime);
  });

  next();
};
