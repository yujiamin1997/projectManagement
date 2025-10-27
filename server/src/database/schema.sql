-- SQLite数据库表结构设计
-- 项目管理系统数据库初始化脚本

-- 启用外键约束
PRAGMA foreign_keys = ON;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    password TEXT NOT NULL,
    roles TEXT NOT NULL DEFAULT '[]', -- JSON数组存储角色
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 角色表
CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    permissions TEXT NOT NULL DEFAULT '[]', -- JSON数组存储权限
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 项目表
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    status TEXT DEFAULT 'PLANNING' CHECK (status IN ('PLANNING', 'ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED')),
    priority TEXT DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    created_by INTEGER NOT NULL,
    pm_id INTEGER, -- 项目经理ID
    pl_id INTEGER, -- 项目负责人ID
    task_count INTEGER DEFAULT 0,
    completed_tasks INTEGER DEFAULT 0,
    total_progress INTEGER DEFAULT 0 CHECK (total_progress >= 0 AND total_progress <= 100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pm_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (pl_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 任务表
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    status TEXT DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED')),
    priority TEXT DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    assigned_to INTEGER,
    created_by INTEGER NOT NULL,
    block_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 项目进度历史表
CREATE TABLE IF NOT EXISTS project_progress_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    task_id INTEGER,
    progress_percentage INTEGER NOT NULL CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    updated_by INTEGER NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_created_by ON projects(created_by);
CREATE INDEX IF NOT EXISTS idx_projects_dates ON projects(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_projects_pm ON projects(pm_id);
CREATE INDEX IF NOT EXISTS idx_projects_pl ON projects(pl_id);

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_dates ON tasks(start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_progress_project_id ON project_progress_history(project_id);
CREATE INDEX IF NOT EXISTS idx_progress_created_at ON project_progress_history(created_at);
CREATE INDEX IF NOT EXISTS idx_progress_task_id ON project_progress_history(task_id);

-- 插入初始角色数据
INSERT OR IGNORE INTO roles (id, name, display_name, permissions, description) VALUES
(1, 'admin', '管理员', '["*"]', '系统管理员，拥有所有权限'),
(2, 'project_manager', '项目经理', '["project:read", "project:write", "task:read", "task:write"]', '项目经理，可以管理项目和任务'),
(3, 'dev_manager', '开发经理', '["project:read", "task:read", "task:write"]', '开发经理，可以管理开发任务'),
(4, 'developer', '开发人员', '["task:read", "task:write"]', '开发人员，可以查看和更新任务'),
(5, 'pl', '项目负责人', '["project:read", "task:read", "task:write"]', '项目负责人，负责项目整体管理');

-- 插入默认管理员用户
INSERT OR IGNORE INTO users (id, username, email, full_name, password, roles, is_active) VALUES
(1, 'admin', 'admin@example.com', '管理员', 'admin123', '["admin"]', 1);

-- 创建触发器自动更新updated_at字段
CREATE TRIGGER IF NOT EXISTS update_users_updated_at 
    AFTER UPDATE ON users
    BEGIN
        UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_projects_updated_at 
    AFTER UPDATE ON projects
    BEGIN
        UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_tasks_updated_at 
    AFTER UPDATE ON tasks
    BEGIN
        UPDATE tasks SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- 创建触发器自动更新项目进度
CREATE TRIGGER IF NOT EXISTS update_project_progress_after_task_update
    AFTER UPDATE ON tasks
    BEGIN
        UPDATE projects SET 
            completed_tasks = (
                SELECT COUNT(*) FROM tasks 
                WHERE project_id = NEW.project_id AND status = 'COMPLETED'
            ),
            total_progress = (
                SELECT CASE 
                    WHEN COUNT(*) = 0 THEN 0
                    ELSE ROUND(AVG(progress))
                END
                FROM tasks 
                WHERE project_id = NEW.project_id
            )
        WHERE id = NEW.project_id;
    END;

