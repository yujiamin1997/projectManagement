// 404 错误处理中间件
import { Request, Response } from 'express';

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `路径 ${req.originalUrl} 不存在`,
    code: 404,
    timestamp: new Date().toISOString()
  });
};
