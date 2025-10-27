import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Modal,
  Form,
  Space,
  Tag,
  Dropdown,
  message,
  Popconfirm,
} from 'antd';
import {
  PlusOutlined,
  MoreOutlined,
  CopyOutlined,
  EditOutlined,
  DeleteOutlined,
  DownOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../store/authStore';
import { projectService, ProjectBranch, CreateBranchData, UpdateBranchData } from '../../services/projectService';

interface BranchManagementProps {
  projectId: number;
  branches: ProjectBranch[];
  onBranchesChange: (branches: ProjectBranch[]) => void;
}

export const BranchManagement: React.FC<BranchManagementProps> = ({
  projectId,
  branches,
  onBranchesChange,
}) => {
  const { user } = useAuthStore();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<ProjectBranch | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [form] = Form.useForm();

  // 所有用户都可以进行分支操作
  const canEdit = true;

  const handleAddBranch = async (values: CreateBranchData) => {
    try {
      const result = await projectService.createBranch(projectId, values);

      if (result.success) {
        onBranchesChange([...branches, result.data]);
        setIsAddModalOpen(false);
        form.resetFields();
        message.success('分支添加成功');
      } else {
        message.error(result.message || '添加分支失败');
      }
    } catch (error: any) {
      message.error(error.message || '添加分支失败');
    }
  };

  const handleEditBranch = async (values: UpdateBranchData) => {
    if (!editingBranch) return;

    try {
      const result = await projectService.updateBranch(projectId, editingBranch.id, values);

      if (result.success) {
        const updatedBranches = branches.map(branch =>
          branch.id === editingBranch.id ? result.data : branch
        );
        onBranchesChange(updatedBranches);
        setIsEditModalOpen(false);
        setEditingBranch(null);
        form.resetFields();
        message.success('分支更新成功');
      } else {
        message.error(result.message || '更新分支失败');
      }
    } catch (error: any) {
      message.error(error.message || '更新分支失败');
    }
  };

  const handleDeleteBranch = async (branchId: number) => {
    try {
      await projectService.deleteBranch(projectId, branchId);
      
      const updatedBranches = branches.filter(branch => branch.id !== branchId);
      onBranchesChange(updatedBranches);
      message.success('分支删除成功');
    } catch (error: any) {
      message.error(error.message || '删除分支失败');
    }
  };

  const confirmDeleteBranch = (branch: ProjectBranch) => {
    Modal.confirm({
      title: '确认删除分支',
      content: (
        <div>
          <p>确定要删除分支 <strong>{branch.name}</strong> 吗？</p>
          <p style={{ color: '#ff4d4f', fontSize: '12px' }}>
            ⚠️ 此操作不可撤销，请谨慎操作！
          </p>
        </div>
      ),
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => handleDeleteBranch(branch.id),
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      message.success(`${label}已复制到剪贴板`);
    }).catch(() => {
      message.error('复制失败');
    });
  };

  const toggleRowExpansion = (branchId: number) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(branchId)) {
      newExpandedRows.delete(branchId);
    } else {
      newExpandedRows.add(branchId);
    }
    setExpandedRows(newExpandedRows);
  };

  const openEditModal = (branch: ProjectBranch) => {
    setEditingBranch(branch);
    form.setFieldsValue({
      name: branch.name,
      gitUrl: branch.gitUrl,
      buildCommand: branch.buildCommand,
      description: branch.description || '',
    });
    setIsEditModalOpen(true);
  };

  const columns = [
    {
      title: '分支名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: ProjectBranch) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={expandedRows.has(record.id) ? <DownOutlined /> : <RightOutlined />}
            onClick={() => toggleRowExpansion(record.id)}
          />
          <span>{text}</span>
          {record.description && (
            <Tag color="blue">{record.description}</Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Git仓库',
      dataIndex: 'gitUrl',
      key: 'gitUrl',
      render: (text: string) => (
        <Space>
          <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {text}
          </span>
          <Button
            type="text"
            size="small"
            icon={<CopyOutlined />}
            onClick={() => copyToClipboard(text, 'Git仓库地址')}
          />
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ProjectBranch) => {
        const items = [
          {
            key: 'copy',
            label: '复制编译命令',
            icon: <CopyOutlined />,
            onClick: () => copyToClipboard(record.buildCommand, '编译命令'),
          },
        ];

        if (canEdit) {
          items.unshift(
            {
              key: 'edit',
              label: '编辑',
              icon: <EditOutlined />,
              onClick: () => openEditModal(record),
            },
            {
              key: 'delete',
              label: '删除',
              icon: <DeleteOutlined />,
              onClick: () => confirmDeleteBranch(record),
            }
          );
        }

        return (
          <Dropdown menu={{ items }} trigger={['click']}>
            <Button type="text" size="small" icon={<MoreOutlined />} />
          </Dropdown>
        );
      },
    },
  ];

  const expandedRowRender = (record: ProjectBranch) => (
    <div style={{ padding: '16px 0' }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>
          <strong>编译命令：</strong>
          <div style={{ marginTop: 8 }}>
            <Input.TextArea
              value={record.buildCommand}
              readOnly
              style={{ fontFamily: 'monospace' }}
              rows={3}
            />
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              onClick={() => copyToClipboard(record.buildCommand, '编译命令')}
              style={{ marginTop: 8 }}
            >
              复制
            </Button>
          </div>
        </div>
      </Space>
    </div>
  );

  return (
    <Card
      title="项目分支"
      extra={
        canEdit && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsAddModalOpen(true)}
          >
            添加分支
          </Button>
        )
      }
    >
      <Table
        columns={columns}
        dataSource={branches}
        rowKey="id"
        expandable={{
          expandedRowKeys: Array.from(expandedRows),
          onExpandedRowsChange: (expandedKeys) => {
            setExpandedRows(new Set(expandedKeys as number[]));
          },
          expandedRowRender,
        }}
        locale={{
          emptyText: '暂无分支信息',
        }}
      />

      {/* 添加分支模态框 */}
      <Modal
        title="添加分支"
        open={isAddModalOpen}
        onCancel={() => setIsAddModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddBranch}
        >
          <Form.Item
            name="name"
            label="分支名称"
            rules={[{ required: true, message: '请输入分支名称' }]}
          >
            <Input placeholder="例如: main, develop" />
          </Form.Item>
          <Form.Item
            name="gitUrl"
            label="Git仓库地址"
            rules={[{ required: true, message: '请输入Git仓库地址' }]}
          >
            <Input placeholder="https://gitlab.com/company/project.git" />
          </Form.Item>
          <Form.Item
            name="buildCommand"
            label="编译命令"
            rules={[{ required: true, message: '请输入编译命令' }]}
          >
            <Input placeholder="例如: npm run build" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="分支描述信息" rows={3} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={() => setIsAddModalOpen(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                添加
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑分支模态框 */}
      <Modal
        title="编辑分支"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleEditBranch}
        >
          <Form.Item
            name="name"
            label="分支名称"
            rules={[{ required: true, message: '请输入分支名称' }]}
          >
            <Input placeholder="例如: main, develop" />
          </Form.Item>
          <Form.Item
            name="gitUrl"
            label="Git仓库地址"
            rules={[{ required: true, message: '请输入Git仓库地址' }]}
          >
            <Input placeholder="https://gitlab.com/company/project.git" />
          </Form.Item>
          <Form.Item
            name="buildCommand"
            label="编译命令"
            rules={[{ required: true, message: '请输入编译命令' }]}
          >
            <Input placeholder="例如: npm run build" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="分支描述信息" rows={3} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={() => setIsEditModalOpen(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};