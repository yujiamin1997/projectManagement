# 项目进度管理系统 - 部署指南

## 本地开发环境部署

### 环境要求
- Node.js >= 16.0.0
- MySQL >= 8.0
- Git

### 1. 克隆项目
```bash
git clone <repository-url>
cd project-manager
```

### 2. 安装依赖
```bash
npm run install:all
```

### 3. 数据库配置
1. 创建MySQL数据库
```sql
CREATE DATABASE project_manager;
```

2. 配置环境变量
```bash
# 复制环境变量模板
cp server/.env.example server/.env
```

3. 编辑 `server/.env` 文件：
```env
DATABASE_URL="mysql://username:password@localhost:3306/project_manager"
JWT_SECRET="your_jwt_secret_key"
PORT=5000
NODE_ENV=development
```

### 4. 数据库迁移
```bash
cd server
npx prisma migrate dev
npx prisma db seed
```

### 5. 启动开发服务器
```bash
# 在项目根目录
npm run dev
```

访问地址：
- 前端: http://localhost:3000
- 后端API: http://localhost:5000

## Docker 部署

### 1. 使用 Docker Compose
```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 2. 单独部署服务

#### 数据库服务
```bash
docker run -d \
  --name mysql-db \
  -e MYSQL_ROOT_PASSWORD=rootpassword \
  -e MYSQL_DATABASE=project_manager \
  -p 3306:3306 \
  mysql:8.0
```

#### 后端服务
```bash
cd server
docker build -t project-manager-api .
docker run -d \
  --name project-manager-api \
  -p 5000:5000 \
  --link mysql-db:mysql \
  project-manager-api
```

#### 前端服务
```bash
cd client
docker build -t project-manager-web .
docker run -d \
  --name project-manager-web \
  -p 3000:80 \
  project-manager-web
```

## 生产环境部署

### 1. 服务器要求
- Ubuntu 20.04+ / CentOS 8+
- 2GB+ RAM
- 20GB+ 磁盘空间
- Docker & Docker Compose

### 2. 部署步骤
```bash
# 1. 克隆项目
git clone <repository-url>
cd project-manager

# 2. 配置生产环境变量
cp .env.production.example .env.production

# 3. 使用生产配置启动
docker-compose -f docker-compose.prod.yml up -d

# 4. 配置Nginx反向代理
sudo cp nginx/project-manager.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/project-manager.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 3. SSL证书配置
```bash
# 使用 Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## 监控和维护

### 1. 日志查看
```bash
# Docker Compose 日志
docker-compose logs -f

# 特定服务日志
docker-compose logs -f api
docker-compose logs -f web
```

### 2. 数据库备份
```bash
# 创建备份
docker exec mysql-db mysqldump -u root -p project_manager > backup_$(date +%Y%m%d).sql

# 恢复备份
docker exec -i mysql-db mysql -u root -p project_manager < backup_20240101.sql
```

### 3. 性能监控
- 使用 `docker stats` 查看资源使用情况
- 配置 Prometheus + Grafana 进行详细监控

## 故障排除

### 常见问题
1. **端口冲突**: 检查端口占用 `netstat -tulpn | grep :3000`
2. **数据库连接失败**: 检查数据库服务状态和连接配置
3. **权限问题**: 确保Docker有足够权限访问文件系统

### 日志位置
- 应用日志: `/var/log/project-manager/`
- Nginx日志: `/var/log/nginx/`
- Docker日志: `docker logs <container-name>`
