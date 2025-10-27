# 数据持久化存储方案设计

## 当前数据存储分析

### 数据结构概览
- **用户数据**: 3个用户 + 5个角色
- **项目数据**: 2个项目
- **任务数据**: 7个任务
- **数据量**: 约50KB (当前)，预计增长到10MB (1000用户+100项目+5000任务)

### 当前问题
- ❌ 服务器重启后数据丢失
- ❌ 无法支持多实例部署
- ❌ 内存占用随数据增长
- ❌ 无事务和并发控制
- ❌ 无数据备份机制

## 方案一：JSON文件存储

### 实现方案
```typescript
// 文件存储结构
server/data/
├── users.json
├── projects.json
├── tasks.json
├── roles.json
└── backup/
    ├── users_20241017.json
    ├── projects_20241017.json
    └── tasks_20241017.json
```

### 核心实现
```typescript
// 文件存储服务
class FileStorageService {
  private dataDir = path.join(process.cwd(), 'data');
  
  async saveData(filename: string, data: any): Promise<void> {
    const filePath = path.join(this.dataDir, `${filename}.json`);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  }
  
  async loadData(filename: string): Promise<any> {
    const filePath = path.join(this.dataDir, `${filename}.json`);
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  }
  
  async backupData(): Promise<void> {
    const timestamp = new Date().toISOString().split('T')[0];
    const backupDir = path.join(this.dataDir, 'backup');
    
    for (const filename of ['users', 'projects', 'tasks', 'roles']) {
      const source = path.join(this.dataDir, `${filename}.json`);
      const target = path.join(backupDir, `${filename}_${timestamp}.json`);
      await fs.copyFile(source, target);
    }
  }
}
```

### 优势
- ✅ **实现简单**: 无需额外依赖
- ✅ **数据持久化**: 重启后数据不丢失
- ✅ **易于备份**: 直接复制文件
- ✅ **可读性强**: JSON格式易于查看和调试
- ✅ **成本低**: 无需数据库服务器
- ✅ **快速部署**: 适合小型项目

### 劣势
- ❌ **并发问题**: 多用户同时写入可能冲突
- ❌ **性能限制**: 大文件读写性能差
- ❌ **无事务支持**: 无法保证数据一致性
- ❌ **查询能力弱**: 无法进行复杂查询
- ❌ **扩展性差**: 不适合大规模数据

### 适用场景
- 小型项目 (< 1000用户)
- 单实例部署
- 对性能要求不高
- 需要快速实现

## 方案二：SQLite数据库

### 实现方案
```typescript
// SQLite配置
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./data/project_manager.db');

// 数据库初始化
const initDB = () => {
  db.serialize(() => {
    // 创建表结构
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT,
      password TEXT NOT NULL,
      roles TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      start_date DATE,
      end_date DATE,
      status TEXT DEFAULT 'PLANNING',
      priority TEXT DEFAULT 'MEDIUM',
      created_by INTEGER,
      pm_id INTEGER,
      pl_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      start_date DATE,
      end_date DATE,
      progress INTEGER DEFAULT 0,
      status TEXT DEFAULT 'TODO',
      priority TEXT DEFAULT 'MEDIUM',
      assigned_to INTEGER,
      created_by INTEGER,
      block_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (assigned_to) REFERENCES users(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`);
  });
};
```

### 优势
- ✅ **零配置**: 无需数据库服务器
- ✅ **ACID支持**: 支持事务和并发控制
- ✅ **SQL查询**: 支持复杂查询和索引
- ✅ **性能优秀**: 适合中小型应用
- ✅ **跨平台**: 支持Windows/Linux/macOS
- ✅ **备份简单**: 单文件备份
- ✅ **成本低**: 开源免费

### 劣势
- ❌ **并发限制**: 写入并发性能有限
- ❌ **扩展性**: 不适合大规模分布式部署
- ❌ **功能限制**: 不支持存储过程、触发器
- ❌ **网络访问**: 不支持远程连接
- ❌ **数据类型**: 数据类型支持有限

### 适用场景
- 中小型项目 (< 10000用户)
- 单机部署
- 需要SQL查询能力
- 对性能有一定要求

## 方案三：MySQL数据库

### 实现方案
```typescript
// MySQL配置
import mysql from 'mysql2/promise';

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'project_manager',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// 数据访问层
class UserRepository {
  async findById(id: number): Promise<User | null> {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }
  
  async create(userData: CreateUserData): Promise<User> {
    const [result] = await pool.execute(
      'INSERT INTO users (username, email, full_name, password, roles) VALUES (?, ?, ?, ?, ?)',
      [userData.username, userData.email, userData.fullName, userData.password, JSON.stringify(userData.roles)]
    );
    return this.findById(result.insertId);
  }
  
  async update(id: number, userData: UpdateUserData): Promise<User> {
    await pool.execute(
      'UPDATE users SET username = ?, email = ?, full_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [userData.username, userData.email, userData.fullName, id]
    );
    return this.findById(id);
  }
}
```

### 优势
- ✅ **功能完整**: 支持复杂查询、存储过程、触发器
- ✅ **性能优秀**: 支持索引、查询优化
- ✅ **并发支持**: 支持高并发读写
- ✅ **事务支持**: 完整的ACID特性
- ✅ **扩展性强**: 支持主从复制、分库分表
- ✅ **生态成熟**: 丰富的工具和社区支持
- ✅ **数据安全**: 完善的备份和恢复机制

### 劣势
- ❌ **配置复杂**: 需要数据库服务器
- ❌ **资源占用**: 需要额外的服务器资源
- ❌ **维护成本**: 需要数据库管理员
- ❌ **成本较高**: 需要服务器和运维成本
- ❌ **部署复杂**: 需要安装和配置数据库

### 适用场景
- 中大型项目 (> 1000用户)
- 需要高并发支持
- 需要复杂查询
- 有专业运维团队

## 方案四：MongoDB数据库

### 实现方案
```typescript
// MongoDB配置
import { MongoClient, Db } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017');
const db: Db = client.db('project_manager');

// 数据模型
interface UserDocument {
  _id?: ObjectId;
  username: string;
  email: string;
  fullName: string;
  password: string;
  roles: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 数据访问层
class UserRepository {
  private collection = db.collection<UserDocument>('users');
  
  async findById(id: string): Promise<UserDocument | null> {
    return await this.collection.findOne({ _id: new ObjectId(id) });
  }
  
  async create(userData: CreateUserData): Promise<UserDocument> {
    const user: UserDocument = {
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      password: userData.password,
      roles: userData.roles,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const result = await this.collection.insertOne(user);
    return this.findById(result.insertedId.toString());
  }
  
  async update(id: string, userData: UpdateUserData): Promise<UserDocument> {
    await this.collection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          ...userData, 
          updatedAt: new Date() 
        } 
      }
    );
    return this.findById(id);
  }
}
```

### 优势
- ✅ **文档存储**: 适合JSON数据结构
- ✅ **灵活模式**: 无需预定义表结构
- ✅ **水平扩展**: 支持分片和集群
- ✅ **查询灵活**: 支持复杂查询和聚合
- ✅ **性能优秀**: 适合读写密集型应用
- ✅ **开发效率**: 与JavaScript/TypeScript集成好

### 劣势
- ❌ **ACID限制**: 事务支持有限
- ❌ **内存占用**: 需要较多内存
- ❌ **学习成本**: 需要学习NoSQL概念
- ❌ **数据一致性**: 最终一致性模型
- ❌ **运维复杂**: 需要专业运维知识

### 适用场景
- 需要灵活数据模型
- 大量JSON数据存储
- 需要水平扩展
- 开发团队熟悉NoSQL

## 方案五：Redis + 持久化

### 实现方案
```typescript
// Redis配置
import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  db: 0,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3
});

// 数据存储服务
class RedisStorageService {
  async saveUser(user: User): Promise<void> {
    await redis.hset(`user:${user.id}`, user);
    await redis.sadd('users', user.id);
  }
  
  async getUser(id: number): Promise<User | null> {
    const userData = await redis.hgetall(`user:${id}`);
    return Object.keys(userData).length > 0 ? userData as User : null;
  }
  
  async getAllUsers(): Promise<User[]> {
    const userIds = await redis.smembers('users');
    const users = await Promise.all(
      userIds.map(id => this.getUser(parseInt(id)))
    );
    return users.filter(user => user !== null);
  }
  
  async saveProject(project: Project): Promise<void> {
    await redis.hset(`project:${project.id}`, project);
    await redis.sadd('projects', project.id);
  }
  
  async getProject(id: number): Promise<Project | null> {
    const projectData = await redis.hgetall(`project:${id}`);
    return Object.keys(projectData).length > 0 ? projectData as Project : null;
  }
}
```

### 优势
- ✅ **性能极高**: 内存存储，响应速度快
- ✅ **数据结构丰富**: 支持多种数据结构
- ✅ **持久化支持**: 支持RDB和AOF持久化
- ✅ **高可用**: 支持主从复制和哨兵模式
- ✅ **缓存友好**: 天然支持缓存场景
- ✅ **简单易用**: API简单直观

### 劣势
- ❌ **内存限制**: 受限于内存大小
- ❌ **查询能力**: 不支持复杂SQL查询
- ❌ **事务限制**: 事务支持有限
- ❌ **数据关系**: 不适合复杂关系数据
- ❌ **成本较高**: 需要大量内存

### 适用场景
- 高性能要求
- 缓存场景
- 简单数据结构
- 有充足内存资源

## 方案六：混合存储方案

### 实现方案
```typescript
// 混合存储架构
class HybridStorageService {
  private redis: Redis; // 缓存层
  private sqlite: Database; // 持久化层
  
  async getUser(id: number): Promise<User | null> {
    // 1. 先查缓存
    let user = await this.redis.hgetall(`user:${id}`);
    if (Object.keys(user).length > 0) {
      return user as User;
    }
    
    // 2. 查数据库
    user = await this.sqlite.get('SELECT * FROM users WHERE id = ?', [id]);
    if (user) {
      // 3. 写入缓存
      await this.redis.hset(`user:${id}`, user);
      return user;
    }
    
    return null;
  }
  
  async saveUser(user: User): Promise<void> {
    // 1. 保存到数据库
    await this.sqlite.run(
      'INSERT OR REPLACE INTO users (id, username, email, full_name, password, roles) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, user.username, user.email, user.fullName, user.password, JSON.stringify(user.roles)]
    );
    
    // 2. 更新缓存
    await this.redis.hset(`user:${user.id}`, user);
  }
}
```

### 优势
- ✅ **性能优秀**: 缓存 + 持久化
- ✅ **数据安全**: 双重保障
- ✅ **灵活配置**: 可根据需求调整
- ✅ **成本可控**: 可根据规模选择方案

### 劣势
- ❌ **复杂度高**: 需要维护两套系统
- ❌ **一致性**: 需要处理缓存一致性
- ❌ **运维复杂**: 需要更多运维知识

## 方案对比总结

| 方案 | 实现难度 | 性能 | 并发支持 | 数据安全 | 扩展性 | 成本 | 适用规模 |
|------|----------|------|----------|----------|--------|------|----------|
| JSON文件 | ⭐ | ⭐⭐ | ⭐ | ⭐⭐ | ⭐ | ⭐ | < 100用户 |
| SQLite | ⭐⭐ | ⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐⭐ | ⭐ | < 1000用户 |
| MySQL | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | > 1000用户 |
| MongoDB | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | > 1000用户 |
| Redis | ⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | 高性能场景 |
| 混合方案 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | 大型项目 |

## 推荐方案

### 短期方案 (1-3个月)
**推荐: SQLite数据库**
- 实现简单，无需额外服务器
- 支持事务和并发控制
- 性能满足当前需求
- 成本低，部署简单

### 中期方案 (3-6个月)
**推荐: MySQL数据库**
- 功能完整，性能优秀
- 支持高并发和复杂查询
- 扩展性强，适合业务增长
- 生态成熟，工具丰富

### 长期方案 (6-12个月)
**推荐: 混合存储方案**
- Redis缓存 + MySQL持久化
- 性能最优，数据安全
- 支持大规模部署
- 可根据业务需求灵活调整

## 实施建议

### 阶段一: SQLite迁移 (2周)
1. 设计SQLite表结构
2. 实现数据访问层
3. 数据迁移脚本
4. 测试验证

### 阶段二: MySQL升级 (4周)
1. 安装配置MySQL
2. 重构数据访问层
3. 性能优化
4. 监控告警

### 阶段三: 缓存优化 (2周)
1. 引入Redis缓存
2. 缓存策略设计
3. 一致性处理
4. 性能测试

## 决策建议

基于当前项目规模和需求，我建议：

1. **立即实施**: SQLite方案
   - 快速解决数据丢失问题
   - 实现简单，风险低
   - 为后续升级打好基础

2. **3个月后**: 升级到MySQL
   - 支持业务增长
   - 提供更好的性能和功能
   - 为分布式部署做准备

3. **6个月后**: 引入Redis缓存
   - 进一步提升性能
   - 支持高并发场景
   - 完善监控和运维

这样的渐进式方案既能快速解决当前问题，又能为未来发展留出空间，是最适合的选择。

