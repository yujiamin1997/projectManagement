// Express 类型扩展
import { Request } from 'express';

// 用户接口
export interface User {
  id: number;
  username: string;
  email: string;
  fullName?: string;
  roles: string[];
}

// 扩展 Express Request 接口
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export {};
