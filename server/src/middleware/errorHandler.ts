// 错误处理中间件
import { Request, Response, NextFunction } from 'express';
import { logError } from '../lib/logger';

export class AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = { ...err };
  error.message = err.message;

  // 详细错误日志记录
  console.error('\n❌ 错误详情:');
  console.error(`📍 路径: ${req.method} ${req.originalUrl}`);
  console.error(`👤 用户: ${req.user?.username || '匿名'}`);
  console.error(`🔢 状态码: ${error.statusCode || 500}`);
  console.error(`📝 错误信息: ${error.message}`);
  console.error(`📚 错误堆栈:`, err.stack);
  
  // 记录到日志文件
  logError('Application Error', err, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    username: req.user?.username,
    statusCode: error.statusCode || 500,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  // Prisma错误处理
  if (err.name === 'PrismaClientKnownRequestError') {
    const message = '数据库操作失败';
    error = { message, statusCode: 400 } as AppError;
  }

  // JWT错误处理
  if (err.name === 'JsonWebTokenError') {
    const message = '无效的访问令牌';
    error = { message, statusCode: 401 } as AppError;
  }

  if (err.name === 'TokenExpiredError') {
    const message = '访问令牌已过期';
    error = { message, statusCode: 401 } as AppError;
  }

  // 验证错误处理
  if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors).map((val: any) => val.message).join(', ');
    error = { message, statusCode: 400 } as AppError;
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || '服务器内部错误',
    code: error.statusCode || 500,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = new Error(`未找到路径 ${req.originalUrl}`) as AppError;
  error.statusCode = 404;
  next(error);
};

export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
