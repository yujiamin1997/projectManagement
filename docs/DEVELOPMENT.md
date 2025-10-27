# 项目进度管理系统 - 开发规范

## 代码规范

### 前端规范
- 使用 TypeScript 严格模式
- 组件使用函数式组件 + Hooks
- 使用 ESLint + Prettier 格式化代码
- 组件命名使用 PascalCase
- 文件命名使用 kebab-case

### 后端规范
- 使用 TypeScript 严格模式
- API 路由使用 RESTful 规范
- 使用 Prisma 进行数据库操作
- 错误处理使用统一格式
- 日志使用 winston

## 数据库规范
- 表名使用复数形式 (users, projects, tasks)
- 字段名使用 snake_case
- 主键统一使用 id
- 时间字段统一使用 created_at, updated_at

## Git 提交规范
```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
test: 测试相关
chore: 构建过程或辅助工具的变动
```

## API 设计规范
- 使用 RESTful API 设计
- 统一返回格式：
```json
{
  "success": true,
  "data": {},
  "message": "操作成功",
  "code": 200
}
```

## 安全规范
- 密码使用 bcrypt 加密
- JWT token 设置合理过期时间
- 输入数据验证和清理
- SQL 注入防护
- XSS 攻击防护
