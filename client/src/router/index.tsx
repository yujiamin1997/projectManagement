// 路由配置
import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import MainPage from '../pages/MainPage';
import ProjectPage from '../pages/ProjectPage';
import ProjectDetailPage from '../pages/ProjectDetailPage';
import UserManagementPage from '../pages/UserManagementPage';
import ProgressManagementPage from '../pages/ProgressManagementPage';
import { useAuthStore } from '../store/authStore';
import { isDeveloper } from '../utils';

// 受保护的路由组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user, token } = useAuthStore();
  
  // 调试信息
  console.log('ProtectedRoute - 认证状态:', { isAuthenticated, hasUser: !!user, hasToken: !!token });
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// 进度管理权限控制组件
const ProgressManagementRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();
  
  // 开发人员禁止访问进度管理页面
  if (isDeveloper(user?.roles || [])) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <h2>权限不足</h2>
        <p>开发人员无法访问进度管理页面</p>
      </div>
    );
  }
  
  return <>{children}</>;
};

// 公开路由组件（已登录用户重定向到首页）
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user, token } = useAuthStore();
  
  // 调试信息
  console.log('PublicRoute - 认证状态:', { isAuthenticated, hasUser: !!user, hasToken: !!token });
  
  return isAuthenticated ? <Navigate to="/" replace /> : <>{children}</>;
};

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicRoute>
        <RegisterPage />
      </PublicRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <MainPage />,
      },
      {
        path: 'projects',
        element: <ProjectPage />,
      },
      {
        path: 'projects/:id',
        element: <ProjectDetailPage />,
      },
      {
        path: 'users',
        element: <UserManagementPage />,
      },
      {
        path: 'progress',
        element: (
          <ProgressManagementRoute>
            <ProgressManagementPage />
          </ProgressManagementRoute>
        ),
      },
      {
        path: 'profile',
        element: <div>个人资料页面（待实现）</div>,
      },
      {
        path: 'settings',
        element: <div>设置页面（待实现）</div>,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
