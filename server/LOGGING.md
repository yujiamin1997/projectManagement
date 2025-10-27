# 服务端日志系统使用说明

## 概述

本项目已集成完整的日志系统，可以方便地观察服务端运行状态，包括请求日志、错误日志、业务日志和性能监控。

## 功能特性

### 🔍 日志类型
- **请求日志**: 记录所有HTTP请求的详细信息
- **认证日志**: 记录用户登录/登出操作
- **业务日志**: 记录业务逻辑操作
- **错误日志**: 记录错误详情和堆栈信息
- **性能监控**: 记录响应时间和性能指标

### 📁 日志文件
- `logs/combined.log` - 所有日志的综合文件
- `logs/error.log` - 仅错误日志
- `logs/info.log` - 信息日志 (simple-server.js)
- `logs/warn.log` - 警告日志 (simple-server.js)

## 使用方法

### 1. 启动服务器

#### TypeScript版本 (推荐)
```bash
cd server
npm run dev
```

#### JavaScript版本
```bash
cd server
node simple-server.js
```

### 2. 查看日志

#### 使用日志查看器 (推荐)
```bash
cd server
node log-viewer.js
```

交互式菜单选项：
- `1` - 查看日志文件列表
- `2` - 实时查看日志
- `3` - 搜索日志
- `4` - 显示统计信息
- `5` - 清空日志文件
- `0` - 退出

#### 命令行模式
```bash
# 列出日志文件
node log-viewer.js list

# 查看指定日志文件 (显示最后50行)
node log-viewer.js tail 1

# 搜索日志
node log-viewer.js search "登录"

# 显示统计信息
node log-viewer.js stats

# 清空日志文件
node log-viewer.js clear
```

#### 直接查看日志文件
```bash
# 查看所有日志
tail -f logs/combined.log

# 查看错误日志
tail -f logs/error.log

# 搜索特定内容
grep "登录" logs/combined.log
```

## 日志格式

### 控制台输出格式
```
📥 POST /api/auth/login - 2024-01-15 10:30:45
👤 IP: 127.0.0.1
🌐 User-Agent: Mozilla/5.0...
👨‍💼 用户: admin (ID: 1)
📦 请求体: {
  "username": "admin",
  "password": "admin123"
}

🔐 用户登录请求:
👤 用户名: admin
🌐 IP: 127.0.0.1
🌍 User-Agent: Mozilla/5.0...

✅ 用户登录成功: admin (ID: 1)

📤 200 POST /api/auth/login - 156ms
```

### 日志文件格式
```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "info",
  "message": "HTTP Request",
  "service": "project-manager-api",
  "method": "POST",
  "url": "/api/auth/login",
  "ip": "127.0.0.1",
  "userAgent": "Mozilla/5.0...",
  "userId": 1,
  "username": "admin",
  "statusCode": 200,
  "responseTime": "156ms"
}
```

## 配置选项

### 环境变量
```bash
# 日志级别 (error, warn, info, debug)
LOG_LEVEL=info

# 环境模式
NODE_ENV=development
```

### 日志级别说明
- `error` - 仅错误日志
- `warn` - 警告和错误日志
- `info` - 信息、警告和错误日志 (默认)
- `debug` - 所有日志

## 监控建议

### 1. 实时监控
```bash
# 监控所有请求
tail -f logs/combined.log | grep "HTTP Request"

# 监控错误
tail -f logs/error.log

# 监控特定用户
tail -f logs/combined.log | grep "admin"
```

### 2. 性能监控
```bash
# 查看慢请求 (>1000ms)
grep "responseTime.*[1-9][0-9][0-9][0-9]ms" logs/combined.log

# 统计响应时间
grep "HTTP Request" logs/combined.log | awk '{print $NF}' | sort -n
```

### 3. 错误分析
```bash
# 统计错误类型
grep "ERROR" logs/error.log | awk '{print $3}' | sort | uniq -c

# 查看最近错误
tail -100 logs/error.log
```

## 日志轮转

日志文件会自动轮转，当文件大小超过5MB时会创建新文件，最多保留5个历史文件。

## 注意事项

1. **日志文件大小**: 定期清理或归档日志文件
2. **敏感信息**: 日志中不包含密码等敏感信息
3. **性能影响**: 日志记录对性能影响很小，可放心使用
4. **磁盘空间**: 注意监控日志目录的磁盘使用情况

## 故障排除

### 常见问题

1. **日志目录不存在**
   ```bash
   mkdir -p logs
   ```

2. **权限问题**
   ```bash
   chmod 755 logs/
   chmod 644 logs/*.log
   ```

3. **日志文件过大**
   ```bash
   # 清空日志文件
   node log-viewer.js clear
   
   # 或手动清空
   > logs/combined.log
   > logs/error.log
   ```

4. **查看日志时乱码**
   ```bash
   # 使用UTF-8编码查看
   cat logs/combined.log | iconv -f utf-8
   ```

## 扩展功能

### 自定义日志
```javascript
import { logInfo, logError, logBusiness } from '@/lib/logger';

// 记录业务操作
logBusiness('User Action', userId, { action: 'update_profile' });

// 记录自定义信息
logInfo('Custom Message', { data: 'value' });

// 记录错误
logError('Operation Failed', error, { context: 'additional_info' });
```

### 集成外部日志服务
可以轻松集成到外部日志服务，如：
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- Datadog
- New Relic

## 联系支持

如有问题或建议，请联系开发团队。

