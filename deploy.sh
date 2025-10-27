# 部署脚本
#!/bin/bash

# 项目进度管理系统部署脚本

set -e

echo "🚀 开始部署项目进度管理系统..."

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

# 检查环境变量文件
if [ ! -f .env.production ]; then
    echo "⚠️  未找到 .env.production 文件，正在创建..."
    cp env.production.example .env.production
    echo "📝 请编辑 .env.production 文件，设置正确的环境变量"
    echo "🔧 特别是数据库密码和JWT密钥"
    read -p "按回车键继续..."
fi

# 停止现有服务
echo "🛑 停止现有服务..."
docker-compose -f docker-compose.prod.yml down

# 清理旧镜像（可选）
read -p "是否清理旧镜像？(y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 清理旧镜像..."
    docker system prune -f
fi

# 构建并启动服务
echo "🔨 构建并启动服务..."
docker-compose -f docker-compose.prod.yml up -d --build

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 30

# 检查服务状态
echo "🔍 检查服务状态..."
docker-compose -f docker-compose.prod.yml ps

# 运行数据库迁移
echo "🗄️  运行数据库迁移..."
docker-compose -f docker-compose.prod.yml exec api npx prisma migrate deploy

# 运行数据库种子
echo "🌱 运行数据库种子..."
docker-compose -f docker-compose.prod.yml exec api npx prisma db seed

# 检查服务健康状态
echo "🏥 检查服务健康状态..."
sleep 10

# 检查 API 健康状态
if curl -f http://localhost/api/health > /dev/null 2>&1; then
    echo "✅ API 服务运行正常"
else
    echo "❌ API 服务可能有问题，请检查日志"
fi

# 检查前端服务
if curl -f http://localhost > /dev/null 2>&1; then
    echo "✅ 前端服务运行正常"
else
    echo "❌ 前端服务可能有问题，请检查日志"
fi

echo "🎉 部署完成！"
echo "📱 前端地址: http://localhost"
echo "🔗 API地址: http://localhost/api"
echo "📊 默认管理员账号: admin / admin123"
echo ""
echo "📋 常用命令:"
echo "  查看日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "  停止服务: docker-compose -f docker-compose.prod.yml down"
echo "  重启服务: docker-compose -f docker-compose.prod.yml restart"
echo "  进入容器: docker-compose -f docker-compose.prod.yml exec api sh"
