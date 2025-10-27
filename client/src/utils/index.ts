// 工具函数
import dayjs from 'dayjs';

// 格式化日期
export const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD');
};

// 格式化日期时间
export const formatDateTime = (date: string | Date | null | undefined): string => {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
};

// 获取状态颜色
export const getStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    PLANNING: 'blue',
    ACTIVE: 'green',
    COMPLETED: 'success',
    PAUSED: 'orange',
    CANCELLED: 'red',
    TODO: 'default',
    IN_PROGRESS: 'processing',
    BLOCKED: 'warning',
  };
  return statusColors[status] || 'default';
};

// 获取优先级颜色
export const getPriorityColor = (priority: string): string => {
  const priorityColors: Record<string, string> = {
    LOW: 'green',
    MEDIUM: 'blue',
    HIGH: 'orange',
    URGENT: 'red',
  };
  return priorityColors[priority] || 'default';
};

// 获取状态文本
export const getStatusText = (status: string): string => {
  const statusTexts: Record<string, string> = {
    PLANNING: '规划中',
    ACTIVE: '进行中',
    COMPLETED: '已完成',
    PAUSED: '已暂停',
    CANCELLED: '已取消',
    TODO: '待办',
    IN_PROGRESS: '进行中',
    BLOCKED: '阻塞',
  };
  return statusTexts[status] || status;
};

// 获取优先级文本
export const getPriorityText = (priority: string): string => {
  const priorityTexts: Record<string, string> = {
    LOW: '低',
    MEDIUM: '中',
    HIGH: '高',
    URGENT: '紧急',
  };
  return priorityTexts[priority] || priority;
};

// 计算进度百分比
export const calculateProgress = (completed: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
};

// 检查权限
export const hasPermission = (userRoles: string[], requiredRoles: string[]): boolean => {
  return requiredRoles.some(role => userRoles.includes(role));
};

// 检查是否为管理员
export const isAdmin = (userRoles: any[]): boolean => {
  console.log('userRoles', userRoles);
  // 处理对象数组格式的角色数据
  if (userRoles && userRoles.length > 0) {
    return userRoles.some(role => 
      typeof role === 'string' ? role === 'admin' : role.name === 'admin'
    );
  }
  return false;
};

// 检查是否为项目经理
export const isProjectManager = (userRoles: any[]): boolean => {
  if (userRoles && userRoles.length > 0) {
    return userRoles.some(role => {
      const roleName = typeof role === 'string' ? role : role.name;
      return roleName === 'project_manager' || roleName === 'dev_manager' || roleName === 'admin';
    });
  }
  return false;
};

// 检查是否为开发经理
export const isDevManager = (userRoles: any[]): boolean => {
  if (userRoles && userRoles.length > 0) {
    return userRoles.some(role => {
      const roleName = typeof role === 'string' ? role : role.name;
      return roleName === 'dev_manager' || roleName === 'admin';
    });
  }
  return false;
};

// 检查是否为开发人员
export const isDeveloper = (userRoles: any[]): boolean => {
  if (userRoles && userRoles.length > 0) {
    return userRoles.some(role => {
      const roleName = typeof role === 'string' ? role : role.name;
      return roleName === 'developer';
    });
  }
  return false;
};

// 检查是否为技术负责人
export const isPL = (userRoles: any[]): boolean => {
  if (userRoles && userRoles.length > 0) {
    return userRoles.some(role => {
      const roleName = typeof role === 'string' ? role : role.name;
      return roleName === 'pl' || roleName === 'admin';
    });
  }
  return false;
};

// 防抖函数
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// 节流函数
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};
