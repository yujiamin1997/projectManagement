// 项目管理页面组件
import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Modal,
  Form,
  DatePicker,
  message,
  Popconfirm,
  Row,
  Col,
  Typography,
  Progress,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { Project, ProjectForm } from '../types';
import { getStatusColor, getPriorityColor, getStatusText, getPriorityText, isProjectManager } from '../utils';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const ProjectPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [searchParams, setSearchParams] = useState({
    search: '',
    status: '',
    priority: '',
  });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, [pagination.current, pagination.pageSize, searchParams]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const response = await projectService.getProjects({
        page: pagination.current,
        limit: pagination.pageSize,
        ...searchParams,
      });
      setProjects(response.projects);
      setPagination(prev => ({
        ...prev,
        total: response.pagination.total,
      }));
    } catch (error) {
      message.error('加载项目列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await userService.getUsers();
      // 过滤掉无效的用户
      const validUsers = response.users.filter(u => u && u.id);
      setUsers(validUsers);
    } catch (error) {
      message.error('加载用户列表失败');
    }
  };

  const handleSearch = (value: string) => {
    setSearchParams(prev => ({ ...prev, search: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleStatusChange = (value: string) => {
    setSearchParams(prev => ({ ...prev, status: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handlePriorityChange = (value: string) => {
    setSearchParams(prev => ({ ...prev, priority: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleCreateProject = () => {
    setEditingProject(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    form.setFieldsValue({
      ...project,
      startDate: project.startDate ? dayjs(project.startDate) : null,
      endDate: project.endDate ? dayjs(project.endDate) : null,
      pmId: project.pm?.id,
      plId: project.pl?.id,
    });
    setModalVisible(true);
  };

  const handleDeleteProject = async (id: number) => {
    try {
      await projectService.deleteProject(id);
      message.success('项目删除成功');
      loadProjects();
    } catch (error) {
      message.error('项目删除失败');
    }
  };

  const handleViewProject = (id: number) => {
    navigate(`/projects/${id}`);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const formData: ProjectForm = {
        ...values,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
      };

      if (editingProject) {
        await projectService.updateProject(editingProject.id, formData);
        message.success('项目更新成功');
      } else {
        await projectService.createProject(formData);
        message.success('项目创建成功');
      }

      setModalVisible(false);
      loadProjects();
      
      // 触发全局事件，通知其他页面刷新数据
      window.dispatchEvent(new CustomEvent('projectUpdated'));
    } catch (error) {
      message.error(editingProject ? '项目更新失败' : '项目创建失败');
    }
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Project) => (
        <Button type="link" onClick={() => handleViewProject(record.id)}>
          {text}
        </Button>
      ),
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
      key: 'progress',
      render: (record: Project) => (
        <div style={{ width: 100 }}>
          <Progress
            percent={record.totalProgress}
            size="small"
            status={record.totalProgress === 100 ? 'success' : 'active'}
          />
          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
            {record.completedTasks}/{record.taskCount}
          </div>
        </div>
      ),
    },
    {
      title: '创建者',
      dataIndex: 'creator',
      key: 'creator',
      render: (creator: Project['creator']) => creator.fullName || creator.username,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '操作',
      key: 'action',
      render: (record: Project) => (
        <Space>
          <Tooltip title="查看详情">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleViewProject(record.id)}
            />
          </Tooltip>
          {isProjectManager(user?.roles || []) && (
            <>
              <Tooltip title="编辑">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => handleEditProject(record)}
                />
              </Tooltip>
              <Tooltip title="删除">
                <Popconfirm
                  title="确定要删除这个项目吗？"
                  onConfirm={() => handleDeleteProject(record.id)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button type="text" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <Title level={2} style={{ margin: 0 }}>项目管理</Title>
        {isProjectManager(user?.roles || []) && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateProject}>
            新建项目
          </Button>
        )}
      </div>

      <Card>
        <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
          <Col xs={24} sm={8} md={6}>
            <Input
              placeholder="搜索项目名称或描述"
              prefix={<SearchOutlined />}
              onChange={(e) => handleSearch(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Select
              placeholder="选择状态"
              style={{ width: '100%' }}
              onChange={handleStatusChange}
              allowClear
            >
              <Option value="PLANNING">规划中</Option>
              <Option value="ACTIVE">进行中</Option>
              <Option value="COMPLETED">已完成</Option>
              <Option value="PAUSED">已暂停</Option>
              <Option value="CANCELLED">已取消</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Select
              placeholder="选择优先级"
              style={{ width: '100%' }}
              onChange={handlePriorityChange}
              allowClear
            >
              <Option value="LOW">低</Option>
              <Option value="MEDIUM">中</Option>
              <Option value="HIGH">高</Option>
              <Option value="URGENT">紧急</Option>
            </Select>
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={projects}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({
                ...prev,
                current: page,
                pageSize: pageSize || 10,
              }));
            },
          }}
        />
      </Card>

      <Modal
        title={editingProject ? '编辑项目' : '新建项目'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
        width={600}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            priority: 'MEDIUM',
          }}
        >
          <Form.Item
            name="name"
            label="项目名称"
            rules={[
              { required: true, message: '请输入项目名称' },
              { max: 200, message: '项目名称不能超过200个字符' }
            ]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="项目描述"
            rules={[
              { max: 1000, message: '项目描述不能超过1000个字符' }
            ]}
          >
            <Input.TextArea rows={4} placeholder="请输入项目描述" />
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

          <Form.Item
            name="pmId"
            label="项目经理"
            rules={[{ required: true, message: '请选择项目经理' }]}
          >
            <Select placeholder="请选择项目经理">
              {users.map(user => (
                <Option key={user.id} value={user.id}>
                  {user.fullName || user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="plId"
            label="软件PL"
            rules={[{ required: true, message: '请选择软件PL' }]}
          >
            <Select placeholder="请选择软件PL">
              {users.map(user => (
                <Option key={user.id} value={user.id}>
                  {user.fullName || user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>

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

          {editingProject && (
            <Form.Item
              name="status"
              label="状态"
            >
              <Select placeholder="选择状态">
                <Option value="PLANNING">规划中</Option>
                <Option value="ACTIVE">进行中</Option>
                <Option value="COMPLETED">已完成</Option>
                <Option value="PAUSED">已暂停</Option>
                <Option value="CANCELLED">已取消</Option>
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectPage;
