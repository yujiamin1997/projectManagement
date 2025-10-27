// 日志配置
import winston from 'winston';
import path from 'path';

// 创建日志格式
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    
    // 如果有额外的元数据，添加到日志中
    if (Object.keys(meta).length > 0) {
      log += `\n${JSON.stringify(meta, null, 2)}`;
    }
    
    // 如果有错误堆栈，添加到日志中
    if (stack) {
      log += `\n${stack}`;
    }
    
    return log;
  })
);

// 创建控制台格式（用于开发环境）
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let log = `${timestamp} ${level}: ${message}`;
    
    // 如果有额外的元数据，添加到日志中
    if (Object.keys(meta).length > 0) {
      log += `\n${JSON.stringify(meta, null, 2)}`;
    }
    
    return log;
  })
);

// 创建logger实例
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'project-manager-api' },
  transports: [
    // 错误日志文件
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // 所有日志文件
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// 在开发环境中添加控制台输出
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// 创建专门的日志方法
export const logInfo = (message: string, meta?: any) => {
  logger.info(message, meta);
};

export const logError = (message: string, error?: Error | any, meta?: any) => {
  logger.error(message, { error: error?.message || error, stack: error?.stack, ...meta });
};

export const logWarn = (message: string, meta?: any) => {
  logger.warn(message, meta);
};

export const logDebug = (message: string, meta?: any) => {
  logger.debug(message, meta);
};

// 请求日志方法
export const logRequest = (req: any, res: any, responseTime?: number) => {
  const meta = {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    username: req.user?.username,
    statusCode: res.statusCode,
    responseTime: responseTime ? `${responseTime}ms` : undefined,
    contentLength: res.get('Content-Length'),
  };
  
  if (res.statusCode >= 400) {
    logger.warn('HTTP Request', meta);
  } else {
    logger.info('HTTP Request', meta);
  }
};

// 数据库操作日志
export const logDatabase = (operation: string, table: string, data?: any, error?: Error) => {
  const meta = {
    operation,
    table,
    data: data ? JSON.stringify(data) : undefined,
    error: error?.message,
  };
  
  if (error) {
    logger.error('Database Operation Failed', meta);
  } else {
    logger.info('Database Operation', meta);
  }
};

// 业务逻辑日志
export const logBusiness = (action: string, userId?: number, data?: any) => {
  logger.info('Business Action', {
    action,
    userId,
    data: data ? JSON.stringify(data) : undefined,
  });
};

export default logger;
