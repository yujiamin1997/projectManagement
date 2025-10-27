// 项目详情页面组件
import React, { useState, useEffect } from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  Typography,
  Row,
  Col,
  Progress,
  Table,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  message,
  Popconfirm,
  Tabs,
  Tooltip,
  Statistic,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  CalendarOutlined,
  UserOutlined,
  CheckCircleOutlined,
  BranchesOutlined,
  LinkOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { userService } from '../services/userService';
import { taskProgressService } from '../services/taskProgressService';
import { Project, Task, TaskForm, TaskProgressForm, User } from '../types';
import { getStatusColor, getPriorityColor, getStatusText, getPriorityText, isProjectManager } from '../utils';
import { useAuthStore } from '../store/authStore';
import GanttChart from '../components/GanttChart';
import { BranchManagement } from '../components/ProjectDetail/BranchManagement';
import { WeCILinks } from '../components/ProjectDetail/WeCILinks';
import ProgressHistory from '../components/ProgressHistory';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [progressModalVisible, setProgressModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskForm] = Form.useForm();
  const [progressForm] = Form.useForm();
  const { user } = useAuthStore();

  useEffect(() => {
    if (id) {
      loadProjectDetail();
      loadUsers();
    }
  }, [id]);

  const loadProjectDetail = async () => {
    try {
      setLoading(true);
      const [projectResponse, tasksResponse] = await Promise.all([
        projectService.getProjectById(parseInt(id!)),
        taskService.getTasks({ projectId: parseInt(id!), isProjectDetail: true })
      ]);
      setProject(projectResponse.project);
      setTasks(tasksResponse.tasks);
    } catch (error) {
      message.error('加载项目详情失败');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await userService.getUsers({ limit: 1000 });
      // Map users to ensure 'fullName' is 'string | null' as required by local 'User' type
      const mappedUsers = response.users
        .filter(u => u && u.id) // 过滤掉无效的用户
        .map(u => ({
          ...u,
          fullName: u.fullName === undefined ? null : u.fullName,
          roles: Array.isArray(u.roles) ? u.roles.map((r: any) => r.name) : [], // Ensure roles is string[]
        }));
      setUsers(mappedUsers);
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  const handleCreateTask = () => {
    setEditingTask(null);
    taskForm.resetFields();
    setTaskModalVisible(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    taskForm.setFieldsValue({
      ...task,
      startDate: task.startDate ? dayjs(task.startDate) : null,
      endDate: task.endDate ? dayjs(task.endDate) : null,
    });
    setTaskModalVisible(true);
  };

  const handleUpdateProgress = (task: Task) => {
    setEditingTask(task);
    progressForm.setFieldsValue({
      progress: task.progress,
      status: task.status,
    });
    setProgressModalVisible(true);
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId);
      message.success('任务删除成功');
      loadProjectDetail();
    } catch (error) {
      message.error('任务删除失败');
    }
  };

  const handleTaskModalOk = async () => {
    try {
      const values = await taskForm.validateFields();
      const formData: TaskForm = {
        projectId: parseInt(id!),
        ...values,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
      };

      if (editingTask) {
        await taskService.updateTask(editingTask.id, formData);
        message.success('任务更新成功');
      } else {
        // 修复: 确保 formData 包含 projectId
        await taskService.createTask({
          ...formData,
          projectId: parseInt(id!),
        });
        message.success('任务创建成功');
      }

      setTaskModalVisible(false);
      loadProjectDetail();
    } catch (error) {
      message.error(editingTask ? '任务更新失败' : '任务创建失败');
    }
  };

  const handleProgressModalOk = async () => {
    try {
      const values = await progressForm.validateFields();
      const formData: TaskProgressForm = {
        ...values,
      };

      const oldProgress = editingTask!.progress;
      const newProgress = values.progress;

      // 如果进度有变化，创建进度记录（同时会更新任务进度）
      if (oldProgress !== newProgress) {
        const progressRecordData = {
          taskId: editingTask!.id,
          oldProgress: oldProgress,
          newProgress: newProgress,
          description: values.notes || `进度从 ${oldProgress}% 更新到 ${newProgress}%`
        };
        
        console.log('📝 准备创建进度记录:', progressRecordData);
        const record = await taskProgressService.createProgressRecord(progressRecordData);
        console.log(`✅ 进度记录创建成功：任务 ${editingTask!.name}，进度 ${oldProgress}% → ${newProgress}%，记录ID: ${record.id}`);
      } else {
        console.log(`ℹ️ 进度未变化 (${oldProgress}%)，跳过进度记录创建`);
      }
      
      message.success('任务进度更新成功');
      setProgressModalVisible(false);
      loadProjectDetail();
    } catch (error) {
      message.error('任务进度更新失败');
    }
  };

  const taskColumns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: string) => (
        <Tag color={getPriorityColor(priority)}>
          {getPriorityText(priority)}
        </Tag>
      ),
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      render: (progress: number) => (
        <Progress percent={progress} size="small" />
      ),
    },
    {
      title: '责任人',
      dataIndex: 'assignee',
      key: 'assignee',
      render: (assignee: Task['assignee']) => assignee?.fullName || assignee?.username || '未分配',
    },
    {
      title: '开始日期',
      dataIndex: 'startDate',
      key: 'startDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
    },
    {
      title: '结束日期',
      dataIndex: 'endDate',
      key: 'endDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (record: Task) => {
        const canUpdateProgress = user?.roles?.some((role: any) => 
          role.name === 'admin' || 
          (record.assignee && record.assignee.id === user.id)
        );
        
        return (
          <Space>
            {canUpdateProgress && (
              <Tooltip title="更新进度">
                <Button
                  type="text"
                  icon={<CheckCircleOutlined />}
                  onClick={() => handleUpdateProgress(record)}
                />
              </Tooltip>
            )}
            <Tooltip title="查看进度历史">
              <Button
                type="text"
                icon={<HistoryOutlined />}
                onClick={() => setSelectedTask(record)}
              />
            </Tooltip>
            {isProjectManager(user?.roles || []) && (
              <>
                <Tooltip title="编辑">
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => handleEditTask(record)}
                  />
                </Tooltip>
                <Tooltip title="删除">
                  <Popconfirm
                    title="确定要删除这个任务吗？"
                    onConfirm={() => handleDeleteTask(record.id)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Tooltip>
              </>
            )}
          </Space>
        );
      },
    },
  ];

  if (loading) {
    return <div>加载中...</div>;
  }

  if (!project) {
    return <div>项目不存在</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <Button onClick={() => navigate('/projects')}>返回项目列表</Button>
      </div>

      <Card style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <div>
            <Title level={2} style={{ margin: 0 }}>{project.name}</Title>
            <Text type="secondary">{project.description}</Text>
          </div>
          {isProjectManager(user?.roles || []) && (
            <Space>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateTask}>
                新建任务
              </Button>
            </Space>
          )}
        </div>

        <Descriptions column={2} bordered>
          <Descriptions.Item label="状态">
            <Tag color={getStatusColor(project.status)}>
              {getStatusText(project.status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="优先级">
            <Tag color={getPriorityColor(project.priority)}>
              {getPriorityText(project.priority)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="开始日期">
            {project.startDate ? dayjs(project.startDate).format('YYYY-MM-DD') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="结束日期">
            {project.endDate ? dayjs(project.endDate).format('YYYY-MM-DD') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="创建者">
            {project.creator.fullName || project.creator.username}
          </Descriptions.Item>
          <Descriptions.Item label="项目经理">
            {project.pm?.fullName || project.pm?.username || '未分配'}
          </Descriptions.Item>
          <Descriptions.Item label="软件PL">
            {project.pl?.fullName || project.pl?.username || '未分配'}
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {dayjs(project.createdAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
        </Descriptions>

        <Row gutter={[16, 16]} style={{ marginTop: '24px' }}>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="总任务数"
                value={project.taskCount}
                prefix={<CalendarOutlined />}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="已完成任务"
                value={project.completedTasks}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <div>
                <Text strong>项目进度</Text>
                <Progress
                  percent={project.totalProgress}
                  status={project.totalProgress === 100 ? 'success' : 'active'}
                />
              </div>
            </Card>
          </Col>
        </Row>
      </Card>

      <Card>
        <Tabs defaultActiveKey="tasks">
          <TabPane tab="任务列表" key="tasks">
            <Table
              columns={taskColumns}
              dataSource={tasks}
              rowKey="id"
              pagination={false}
            />
          </TabPane>
          <TabPane tab="甘特图" key="gantt">
            <GanttChart projectId={parseInt(id!)} />
          </TabPane>
          <TabPane 
            tab={
              <span>
                <BranchesOutlined />
                分支管理
              </span>
            } 
            key="branches"
          >
            <BranchManagement
              projectId={parseInt(id!)}
              branches={project?.branches || []}
              onBranchesChange={(branches) => {
                if (project) {
                  setProject({ ...project, branches });
                }
              }}
            />
          </TabPane>
          <TabPane 
            tab={
              <span>
                <LinkOutlined />
                WeCI链接
              </span>
            } 
            key="weci"
          >
            <WeCILinks
              projectId={parseInt(id!)}
              weciLinks={project?.weciLinks || []}
              onWeCILinksChange={(weciLinks) => {
                if (project) {
                  setProject({ ...project, weciLinks });
                }
              }}
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* 任务创建/编辑模态框 */}
      <Modal
        title={editingTask ? '编辑任务' : '新建任务'}
        open={taskModalVisible}
        onOk={handleTaskModalOk}
        onCancel={() => setTaskModalVisible(false)}
        width={600}
        destroyOnClose
      >
        <Form
          form={taskForm}
          layout="vertical"
          initialValues={{
            priority: 'MEDIUM',
          }}
        >
          <Form.Item
            name="name"
            label="任务名称"
            rules={[
              { required: true, message: '请输入任务名称' },
              { max: 200, message: '任务名称不能超过200个字符' }
            ]}
          >
            <Input placeholder="请输入任务名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="任务描述"
            rules={[
              { max: 1000, message: '任务描述不能超过1000个字符' }
            ]}
          >
            <Input.TextArea rows={4} placeholder="请输入任务描述" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="startDate"
                label="开始日期"
              >
                <DatePicker style={{ width: '100%' }} placeholder="选择开始日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="endDate"
                label="结束日期"
              >
                <DatePicker style={{ width: '100%' }} placeholder="选择结束日期" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="priority"
                label="优先级"
                rules={[{ required: true, message: '请选择优先级' }]}
              >
                <Select placeholder="选择优先级">
                  <Option value="LOW">低</Option>
                  <Option value="MEDIUM">中</Option>
                  <Option value="HIGH">高</Option>
                  <Option value="URGENT">紧急</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="assignedTo"
                label="责任人"
              >
                <Select placeholder="选择负责人" allowClear>
                  {users.map(user => (
                    <Option key={user.id} value={user.id}>
                      {user.fullName || user.username}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* 任务进度更新模态框 */}
      <Modal
        title={`更新任务进度 - ${editingTask?.name}`}
        open={progressModalVisible}
        onOk={handleProgressModalOk}
        onCancel={() => setProgressModalVisible(false)}
        width={800}
        destroyOnClose
      >
        {editingTask && (
          <div>
            {/* 任务基本信息展示 */}
            <Card size="small" style={{ marginBottom: '16px' }}>
              <Title level={5}>任务基本信息</Title>
              <Row gutter={[16, 8]}>
                <Col span={12}>
                  <Text strong>任务名称：</Text>
                  <Text>{editingTask.name}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>项目：</Text>
                  <Text>{editingTask.project.name}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>任务描述：</Text>
                  <Text>{editingTask.description || '无描述'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>优先级：</Text>
                  <Tag color={getPriorityColor(editingTask.priority)}>
                    {getPriorityText(editingTask.priority)}
                  </Tag>
                </Col>
                <Col span={12}>
                  <Text strong>开始时间：</Text>
                  <Text>{editingTask.startDate ? dayjs(editingTask.startDate).format('YYYY-MM-DD') : '未设置'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>结束时间：</Text>
                  <Text>{editingTask.endDate ? dayjs(editingTask.endDate).format('YYYY-MM-DD') : '未设置'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>责任人：</Text>
                  <Text>{editingTask.assignee?.fullName || editingTask.assignee?.username || '未分配'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>当前进度：</Text>
                  <Text>{editingTask.progress}%</Text>
                </Col>
                <Col span={12}>
                  <Text strong>当前状态：</Text>
                  <Tag color={getStatusColor(editingTask.status)}>
                    {getStatusText(editingTask.status)}
                  </Tag>
                </Col>
                <Col span={12}>
                  <Text strong>创建时间：</Text>
                  <Text>{dayjs(editingTask.createdAt).format('YYYY-MM-DD HH:mm')}</Text>
                </Col>
              </Row>
            </Card>

            {/* 权限控制：根据用户角色显示不同的编辑权限 */}
            {(() => {
              const userRoles = user?.roles || [];
              const isDeveloper = userRoles.some((role: any) => role.name === 'developer');
              const isAdmin = userRoles.some((role: any) => role.name === 'admin');
              
              return (
                <Form
                  form={progressForm}
                  layout="vertical"
                >
                  {/* 开发人员只能修改进度和状态 */}
                  {isDeveloper && !isAdmin ? (
                    <>
                      <Form.Item
                        name="progress"
                        label="进度百分比"
                        rules={[
                          { required: true, message: '请输入进度百分比' },
                          { type: 'number', min: 0, max: 100, message: '进度必须在0-100之间' }
                        ]}
                      >
                        <Input type="number" placeholder="请输入进度百分比" />
                      </Form.Item>

                      <Form.Item
                        name="status"
                        label="任务状态"
                        rules={[{ required: true, message: '请选择任务状态' }]}
                      >
                        <Select placeholder="选择任务状态">
                          <Option value="TODO">待办</Option>
                          <Option value="IN_PROGRESS">进行中</Option>
                          <Option value="COMPLETED">已完成</Option>
                          <Option value="BLOCKED">阻塞</Option>
                        </Select>
                      </Form.Item>

                      <Form.Item
                        name="notes"
                        label="进度详情"
                        rules={[
                          { max: 500, message: '进度详情不能超过500个字符' }
                        ]}
                      >
                        <Input.TextArea 
                          rows={3} 
                          placeholder="请描述本次进度更新的详细情况" 
                          showCount
                          maxLength={500}
                        />
                      </Form.Item>
                    </>
                  ) : (
                    /* 管理员和其他角色可以修改所有内容 */
                    <>
                      <Form.Item
                        name="progress"
                        label="进度百分比"
                        rules={[
                          { required: true, message: '请输入进度百分比' },
                          { type: 'number', min: 0, max: 100, message: '进度必须在0-100之间' }
                        ]}
                      >
                        <Input type="number" placeholder="请输入进度百分比" />
                      </Form.Item>

                      <Form.Item
                        name="status"
                        label="任务状态"
                        rules={[{ required: true, message: '请选择任务状态' }]}
                      >
                        <Select placeholder="选择任务状态">
                          <Option value="TODO">待办</Option>
                          <Option value="IN_PROGRESS">进行中</Option>
                          <Option value="COMPLETED">已完成</Option>
                          <Option value="BLOCKED">阻塞</Option>
                        </Select>
                      </Form.Item>

                      <Form.Item
                        name="notes"
                        label="进度详情"
                        rules={[
                          { max: 500, message: '进度详情不能超过500个字符' }
                        ]}
                      >
                        <Input.TextArea 
                          rows={3} 
                          placeholder="请描述本次进度更新的详细情况" 
                          showCount
                          maxLength={500}
                        />
                      </Form.Item>
                    </>
                  )}
                </Form>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* 进度历史模态框 */}
      <Modal
        title={`${selectedTask?.name} - 进度历史`}
        open={!!selectedTask}
        onCancel={() => setSelectedTask(null)}
        footer={null}
        width={800}
        destroyOnClose
      >
        {selectedTask && (
          <ProgressHistory
            taskId={selectedTask.id}
            taskName={selectedTask.name}
            currentProgress={selectedTask.progress}
            onProgressUpdate={(newProgress) => {
              // 更新任务列表中的进度
              setTasks(prevTasks => 
                prevTasks.map(task => 
                  task.id === selectedTask.id 
                    ? { ...task, progress: newProgress }
                    : task
                )
              );
              // 更新选中的任务
              setSelectedTask(prev => prev ? { ...prev, progress: newProgress } : null);
            }}
          />
        )}
      </Modal>
    </div>
  );
};

export default ProjectDetailPage;
