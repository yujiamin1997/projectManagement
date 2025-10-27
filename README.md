# 项目进度管理系统

## 项目简介
一个基于Web的项目进度管理系统，支持多角色权限管理，提供甘特图可视化项目进度。

## 功能特性
- 🔐 用户注册/登录系统
- 👥 多角色权限管理（管理员、项目经理、开发人员、开发经理）
- 📊 项目信息管理
- 📈 项目进度跟踪
- 📅 甘特图可视化
- 🎯 任务分配和状态管理

## 技术栈
### 前端
- React 18 + TypeScript
- Ant Design
- React Router
- Zustand (状态管理)
- 甘特图组件库

### 后端
- Node.js + Express + TypeScript
- Prisma ORM
- JWT 认证
- MySQL 数据库

### 部署
- Docker
- Nginx

## 项目结构
```
project-manager/
├── client/          # 前端React应用
├── server/          # 后端Node.js API
├── database/        # 数据库相关文件
├── docker/          # Docker配置文件
└── docs/           # 项目文档
```

## 快速开始

### 环境要求
- Node.js >= 16.0.0
- MySQL >= 8.0
- Docker (可选)

### 安装依赖
```bash
npm run install:all
```

### 配置数据库
1. 创建MySQL数据库
2. 配置server/.env文件
3. 运行数据库迁移

### 启动开发环境
```bash
npm run dev
```

访问 http://localhost:3000

## 开发计划
- [x] 项目架构设计
- [ ] 基础框架搭建
- [ ] 用户认证系统
- [ ] 角色权限管理
- [ ] 项目管理功能
- [ ] 甘特图集成
- [ ] 部署配置

## 许可证
MIT License
