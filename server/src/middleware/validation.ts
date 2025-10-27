// 请求验证中间件
import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

// 验证请求体的中间件
export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      console.log(`❌ 请求参数验证失败:`, error.details);
      res.status(400).json({
        success: false,
        message: '请求参数验证失败',
        details: error.details.map(detail => detail.message),
        code: 400
      });
      return;
    }
    
    next();
  };
};

// 验证查询参数的中间件
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.query);
    
    if (error) {
      console.log(`❌ 查询参数验证失败:`, error.details);
      res.status(400).json({
        success: false,
        message: '查询参数验证失败',
        details: error.details.map(detail => detail.message),
        code: 400
      });
      return;
    }
    
    next();
  };
};

// 验证路径参数的中间件
export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.params);
    
    if (error) {
      console.log(`❌ 路径参数验证失败:`, error.details);
      res.status(400).json({
        success: false,
        message: '路径参数验证失败',
        details: error.details.map(detail => detail.message),
        code: 400
      });
      return;
    }
    
    next();
  };
};

// 验证模式定义
export const validationSchemas = {
  // 用户注册
  register: Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(128).required(),
    fullName: Joi.string().min(1).max(100).required(),
  }),

  // 用户登录
  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
  }),

  // 创建项目
  createProject: Joi.object({
    name: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000).optional(),
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').required(),
    pmId: Joi.number().integer().positive().optional(),
    plId: Joi.number().integer().positive().optional(),
    teamMembers: Joi.array().items(Joi.number().integer().positive()).optional(),
  }),

  // 更新项目
  updateProject: Joi.object({
    name: Joi.string().min(1).max(200).optional(),
    description: Joi.string().max(1000).optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').optional(),
    pmId: Joi.number().integer().positive().optional(),
    plId: Joi.number().integer().positive().optional(),
    teamMembers: Joi.array().items(Joi.number().integer().positive()).optional(),
  }),

  // 创建任务
  createTask: Joi.object({
    name: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000).optional(),
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').required(),
    projectId: Joi.number().integer().positive().required(),
    assignedTo: Joi.number().integer().positive().optional(),
    createdBy: Joi.number().integer().positive().required(),
  }),

  // 更新任务
  updateTask: Joi.object({
    name: Joi.string().min(1).max(200).optional(),
    description: Joi.string().max(1000).optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').optional(),
    projectId: Joi.number().integer().positive().optional(),
    assignedTo: Joi.number().integer().positive().optional(),
  }),

  // 更新任务进度
  updateTaskProgress: Joi.object({
    progress: Joi.number().integer().min(0).max(100).required(),
    status: Joi.string().valid('TODO', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED').required(),
    notes: Joi.string().max(500).optional(),
  }),

  // 创建用户
  createUser: Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(128).required(),
    fullName: Joi.string().min(1).max(100).required(),
    roles: Joi.array().items(Joi.string()).required(),
  }),

  // 更新用户
  updateUser: Joi.object({
    username: Joi.string().min(3).max(50).optional(),
    email: Joi.string().email().optional(),
    fullName: Joi.string().min(1).max(100).optional(),
    roles: Joi.array().items(Joi.string()).optional(),
  }),

  // 分配角色
  assignRole: Joi.object({
    roleId: Joi.number().integer().positive().required()
  }),

  // 修改密码
  changePassword: Joi.object({
    oldPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).max(128).required()
  }),

  // 分支验证
  branch: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    gitUrl: Joi.string().uri().required(),
    buildCommand: Joi.string().max(1000).required(),
    description: Joi.string().max(200).optional()
  }),

  // WeCI链接验证
  weciLink: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    url: Joi.string().uri().required(),
    description: Joi.string().max(200).optional()
  }),

  // 创建进度记录验证
  createProgressRecord: Joi.object({
    taskId: Joi.number().integer().positive().required(),
    oldProgress: Joi.number().integer().min(0).max(100).required(),
    newProgress: Joi.number().integer().min(0).max(100).required(),
    description: Joi.string().min(1).max(500).required()
  })
};

// 分支验证中间件
export const validateBranch = validateRequest(validationSchemas.branch);

// WeCI链接验证中间件
export const validateWeCILink = validateRequest(validationSchemas.weciLink);

// 进度记录验证中间件
export const validateProgressRecord = validateRequest(validationSchemas.createProgressRecord);
