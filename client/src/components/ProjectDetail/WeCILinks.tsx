import React, { useState } from 'react';
import {
  Card,
  Button,
  Input,
  Modal,
  Form,
  Space,
  Tag,
  Dropdown,
  message,
  List,
} from 'antd';
import {
  PlusOutlined,
  MoreOutlined,
  LinkOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../store/authStore';

interface WeCILink {
  id: number;
  name: string;
  url: string;
  description?: string;
}

interface WeCILinksProps {
  projectId: number;
  weciLinks: WeCILink[];
  onWeCILinksChange: (weciLinks: WeCILink[]) => void;
}

export const WeCILinks: React.FC<WeCILinksProps> = ({
  projectId,
  weciLinks,
  onWeCILinksChange,
}) => {
  const { user } = useAuthStore();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingWeCILink, setEditingWeCILink] = useState<WeCILink | null>(null);
  const [form] = Form.useForm();

  // 检查用户权限
  const canEdit = user?.roles?.includes('admin') || 
                 user?.roles?.includes('project_manager') ||
                 user?.roles?.includes('project_leader');

  const handleAddWeCILink = async (values: any) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/weci`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(values),
      });

      const result = await response.json();

      if (result.success) {
        onWeCILinksChange([...weciLinks, result.data]);
        setIsAddModalOpen(false);
        form.resetFields();
        message.success('WeCI链接添加成功');
      } else {
        message.error(result.message || '添加WeCI链接失败');
      }
    } catch (error) {
      message.error('添加WeCI链接失败');
    }
  };

  const handleEditWeCILink = async (values: any) => {
    if (!editingWeCILink) return;

    try {
      const response = await fetch(`/api/projects/${projectId}/weci/${editingWeCILink.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(values),
      });

      const result = await response.json();

      if (result.success) {
        const updatedWeCILinks = weciLinks.map(weciLink =>
          weciLink.id === editingWeCILink.id ? result.data : weciLink
        );
        onWeCILinksChange(updatedWeCILinks);
        setIsEditModalOpen(false);
        setEditingWeCILink(null);
        form.resetFields();
        message.success('WeCI链接更新成功');
      } else {
        message.error(result.message || '更新WeCI链接失败');
      }
    } catch (error) {
      message.error('更新WeCI链接失败');
    }
  };

  const handleDeleteWeCILink = async (weciId: number) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/weci/${weciId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        const updatedWeCILinks = weciLinks.filter(weciLink => weciLink.id !== weciId);
        onWeCILinksChange(updatedWeCILinks);
        message.success('WeCI链接删除成功');
      } else {
        message.error(result.message || '删除WeCI链接失败');
      }
    } catch (error) {
      message.error('删除WeCI链接失败');
    }
  };

  const openEditModal = (weciLink: WeCILink) => {
    setEditingWeCILink(weciLink);
    form.setFieldsValue({
      name: weciLink.name,
      url: weciLink.url,
      description: weciLink.description || '',
    });
    setIsEditModalOpen(true);
  };

  const openWeCILink = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <Card
      title="WeCI链接"
      extra={
        canEdit && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsAddModalOpen(true)}
          >
            添加链接
          </Button>
        )
      }
    >
      <List
        dataSource={weciLinks}
        locale={{ emptyText: '暂无WeCI链接' }}
        renderItem={(weciLink) => (
          <List.Item
            actions={[
              <Button
                key="open"
                type="text"
                size="small"
                icon={<LinkOutlined />}
                onClick={() => openWeCILink(weciLink.url)}
              >
                打开
              </Button>,
              ...(canEdit ? [
                <Dropdown
                  key="actions"
                  menu={{
                    items: [
                      {
                        key: 'edit',
                        label: '编辑',
                        icon: <EditOutlined />,
                        onClick: () => openEditModal(weciLink),
                      },
                      {
                        key: 'delete',
                        label: '删除',
                        icon: <DeleteOutlined />,
                        danger: true,
                        onClick: () => handleDeleteWeCILink(weciLink.id),
                      },
                    ],
                  }}
                  trigger={['click']}
                >
                  <Button type="text" size="small" icon={<MoreOutlined />} />
                </Dropdown>,
              ] : []),
            ]}
          >
            <List.Item.Meta
              title={
                <Space>
                  <span>{weciLink.name}</span>
                  {weciLink.description && (
                    <Tag color="blue">{weciLink.description}</Tag>
                  )}
                </Space>
              }
              description={
                <span style={{ fontSize: '12px', color: '#666' }}>
                  {weciLink.url}
                </span>
              }
            />
          </List.Item>
        )}
      />

      {/* 添加WeCI链接模态框 */}
      <Modal
        title="添加WeCI链接"
        open={isAddModalOpen}
        onCancel={() => setIsAddModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddWeCILink}
        >
          <Form.Item
            name="name"
            label="链接名称"
            rules={[{ required: true, message: '请输入链接名称' }]}
          >
            <Input placeholder="例如: 主CI流水线" />
          </Form.Item>
          <Form.Item
            name="url"
            label="链接地址"
            rules={[{ required: true, message: '请输入链接地址' }]}
          >
            <Input placeholder="https://weci.company.com/pipeline/project/main" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="链接描述信息" rows={3} />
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

      {/* 编辑WeCI链接模态框 */}
      <Modal
        title="编辑WeCI链接"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleEditWeCILink}
        >
          <Form.Item
            name="name"
            label="链接名称"
            rules={[{ required: true, message: '请输入链接名称' }]}
          >
            <Input placeholder="例如: 主CI流水线" />
          </Form.Item>
          <Form.Item
            name="url"
            label="链接地址"
            rules={[{ required: true, message: '请输入链接地址' }]}
          >
            <Input placeholder="https://weci.company.com/pipeline/project/main" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="链接描述信息" rows={3} />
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

