// 仪表盘页面组件
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Progress, List, Typography, Tag, Space, Spin } from 'antd';
import { ProjectOutlined, CheckCircleOutlined, ClockCircleOutlined, TeamOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { Project, Task } from '../types';
import { getStatusColor, getPriorityColor, getStatusText, getPriorityText } from '../utils';

const { Title, Text } = Typography;

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
  });
  const { user } = useAuthStore();

  useEffect(() => {
    loadDashboardData();
  }, []);

  // 监听项目更新事件
  useEffect(() => {
    const handleProjectUpdate = () => {
      loadDashboardData();
    };

    window.addEventListener('projectUpdated', handleProjectUpdate);
    
    return () => {
      window.removeEventListener('projectUpdated', handleProjectUpdate);
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // 并行加载项目列表和任务列表
      const [projectsResponse, tasksResponse] = await Promise.all([
        projectService.getProjects({ limit: 10 }),
        taskService.getTasks({ limit: 10 })
      ]);

      setProjects(projectsResponse.projects);
      setTasks(tasksResponse.tasks);

      // 计算统计数据
      const totalProjects = projectsResponse.pagination.total;
      const activeProjects = projectsResponse.projects.filter(p => p.status === 'ACTIVE').length;
      const totalTasks = tasksResponse.pagination.total;
      const completedTasks = tasksResponse.tasks.filter(t => t.status === 'COMPLETED').length;

      setStats({
        totalProjects,
        activeProjects,
        totalTasks,
        completedTasks,
      });
    } catch (error) {
      console.error('加载仪表盘数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>仪表盘</Title>
      <Text type="secondary">欢迎回来，{user?.fullName || user?.username}</Text>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginTop: '24px' }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总项目数"
              value={stats.totalProjects}
              prefix={<ProjectOutlined style={{ color: '#1890ff' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="进行中项目"
              value={stats.activeProjects}
              prefix={<ClockCircleOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总任务数"
              value={stats.totalTasks}
              prefix={<CheckCircleOutlined style={{ color: '#faad14' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="已完成任务"
              value={stats.completedTasks}
              prefix={<TeamOutlined style={{ color: '#722ed1' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* 项目列表 */}
      <Row gutter={[16, 16]} style={{ marginTop: '24px' }}>
        <Col xs={24} lg={12}>
          <Card title="最近项目" extra={<Text type="secondary">共 {stats.totalProjects} 个项目</Text>}>
            <List
              dataSource={projects}
              renderItem={(project) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Space>
                        <Text strong>{project.name}</Text>
                        <Tag color={getStatusColor(project.status)}>
                          {getStatusText(project.status)}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">{project.description}</Text>
                        <Progress
                          percent={project.totalProgress}
                          size="small"
                          status={project.totalProgress === 100 ? 'success' : 'active'}
                        />
                        <Text type="secondary">
                          {project.completedTasks}/{project.taskCount} 个任务已完成
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* 任务列表 */}
        <Col xs={24} lg={12}>
          <Card title="最近任务" extra={<Text type="secondary">共 {stats.totalTasks} 个任务</Text>}>
            <List
              dataSource={tasks}
              renderItem={(task) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Space>
                        <Text strong>{task.name}</Text>
                        <Tag color={getPriorityColor(task.priority)}>
                          {getPriorityText(task.priority)}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <Text type="secondary">项目：{task.project.name}</Text>
                        <Space>
                          <Tag color={getStatusColor(task.status)}>
                            {getStatusText(task.status)}
                          </Tag>
                          <Progress
                            percent={task.progress}
                            size="small"
                            status={task.progress === 100 ? 'success' : 'active'}
                          />
                        </Space>
                        {task.assignee && (
                          <Text type="secondary">分配给：{task.assignee.fullName || task.assignee.username}</Text>
                        )}
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
