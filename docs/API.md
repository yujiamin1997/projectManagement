# 项目进度管理系统 - API 设计文档

## 基础信息
- 基础URL: `http://localhost:5000/api`
- 认证方式: JWT Bearer Token
- 数据格式: JSON

## 认证相关 API

### 用户注册
```
POST /auth/register
```
**请求体:**
```json
{
  "username": "string",
  "password": "string",
  "email": "string",
  "fullName": "string"
}
```

### 用户登录
```
POST /auth/login
```
**请求体:**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token",
    "user": {
      "id": 1,
      "username": "string",
      "email": "string",
      "fullName": "string",
      "roles": ["role_name"]
    }
  }
}
```

## 用户管理 API

### 获取所有用户
```
GET /users
Authorization: Bearer <token>
```

### 分配用户角色
```
POST /users/:userId/roles
Authorization: Bearer <token>
```
**请求体:**
```json
{
  "roleId": 1
}
```

## 项目管理 API

### 获取项目列表
```
GET /projects
Authorization: Bearer <token>
Query Parameters:
- status: string (可选)
- page: number (可选)
- limit: number (可选)
```

### 创建项目
```
POST /projects
Authorization: Bearer <token>
```
**请求体:**
```json
{
  "name": "string",
  "description": "string",
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "priority": "medium"
}
```

### 获取项目详情
```
GET /projects/:id
Authorization: Bearer <token>
```

### 更新项目
```
PUT /projects/:id
Authorization: Bearer <token>
```

### 删除项目
```
DELETE /projects/:id
Authorization: Bearer <token>
```

## 任务管理 API

### 获取项目任务
```
GET /projects/:projectId/tasks
Authorization: Bearer <token>
```

### 创建任务
```
POST /projects/:projectId/tasks
Authorization: Bearer <token>
```
**请求体:**
```json
{
  "name": "string",
  "description": "string",
  "startDate": "2024-01-01",
  "endDate": "2024-01-15",
  "assignedTo": 1,
  "priority": "medium"
}
```

### 更新任务进度
```
PUT /tasks/:id/progress
Authorization: Bearer <token>
```
**请求体:**
```json
{
  "progress": 50,
  "status": "in_progress",
  "notes": "string"
}
```

## 甘特图数据 API

### 获取甘特图数据
```
GET /projects/:id/gantt
Authorization: Bearer <token>
```

**响应:**
```json
{
  "success": true,
  "data": {
    "project": {
      "id": 1,
      "name": "项目名称",
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "tasks": [
      {
        "id": 1,
        "name": "任务名称",
        "startDate": "2024-01-01",
        "endDate": "2024-01-15",
        "progress": 50,
        "status": "in_progress",
        "assignedTo": "用户名"
      }
    ]
  }
}
```

## 错误响应格式
```json
{
  "success": false,
  "message": "错误描述",
  "code": 400,
  "errors": [
    {
      "field": "fieldName",
      "message": "字段错误信息"
    }
  ]
}
```

## HTTP 状态码
- 200: 成功
- 201: 创建成功
- 400: 请求参数错误
- 401: 未授权
- 403: 权限不足
- 404: 资源不存在
- 500: 服务器内部错误
