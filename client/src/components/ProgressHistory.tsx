// 任务进度历史组件
import React, { useState, useEffect } from 'react';
import { Card, Timeline, Spin, message, Empty, Tag, Typography, Space, Button, Modal, Form, InputNumber, Input } from 'antd';
import { ClockCircleOutlined, UserOutlined, EditOutlined } from '@ant-design/icons';
import { taskProgressService, ProgressRecordWithDetails, CreateProgressRecordData } from '../services/taskProgressService';
import dayjs from 'dayjs';

const { Text, Title } = Typography;
const { TextArea } = Input;

interface ProgressHistoryProps {
  taskId: number;
  taskName: string;
  currentProgress: number;
  onProgressUpdate?: (newProgress: number) => void;
}

const ProgressHistory: React.FC<ProgressHistoryProps> = ({ 
  taskId, 
  taskName, 
  currentProgress, 
  onProgressUpdate 
}) => {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<ProgressRecordWithDetails[]>([]);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadProgressRecords();
  }, [taskId]);

  const loadProgressRecords = async () => {
    try {
      setLoading(true);
      const data = await taskProgressService.getTaskProgressRecords(taskId);
      setRecords(data);
    } catch (error) {
      message.error('加载进度历史失败');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgress = async () => {
    try {
      const values = await form.validateFields();
      const { oldProgress, newProgress, description } = values;
      
      await taskProgressService.createProgressRecord({
        taskId,
        oldProgress,
        newProgress,
        description
      });
      
      message.success('进度更新成功');
      setUpdateModalVisible(false);
      form.resetFields();
      loadProgressRecords();
      
      if (onProgressUpdate) {
        onProgressUpdate(newProgress);
      }
    } catch (error: any) {
      const errorMessage = error?.message || error?.response?.data?.message || '进度更新失败';
      message.error(errorMessage);
    }
  };

  const getProgressChangeColor = (oldProgress: number, newProgress: number) => {
    if (newProgress > oldProgress) return 'green';
    if (newProgress < oldProgress) return 'red';
    return 'blue';
  };

  const getProgressChangeIcon = (oldProgress: number, newProgress: number) => {
    if (newProgress > oldProgress) return '📈';
    if (newProgress < oldProgress) return '📉';
    return '📊';
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Spin size="large" />
        </div>
      </Card>
    );
  }

  return (
    <div>
      <Card 
        title={`${taskName} - 进度历史`}
        extra={
          <Button 
            type="primary" 
            icon={<EditOutlined />}
            onClick={() => {
              form.setFieldsValue({ oldProgress: currentProgress });
              setUpdateModalVisible(true);
            }}
          >
            更新进度
          </Button>
        }
      >
        {records.length === 0 ? (
          <Empty 
            description="暂无进度记录"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button 
              type="primary" 
              onClick={() => {
                form.setFieldsValue({ oldProgress: currentProgress });
                setUpdateModalVisible(true);
              }}
            >
              添加第一条记录
            </Button>
          </Empty>
        ) : (
          <Timeline>
            {records.map((record) => (
              <Timeline.Item
                key={record.id}
                color={getProgressChangeColor(record.oldProgress, record.newProgress)}
                dot={<ClockCircleOutlined />}
              >
                <Card size="small" style={{ marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <Space direction="vertical" size="small" style={{ width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Text strong>{getProgressChangeIcon(record.oldProgress, record.newProgress)}</Text>
                          <Tag color={getProgressChangeColor(record.oldProgress, record.newProgress)}>
                            {record.oldProgress}% → {record.newProgress}%
                          </Tag>
                          <Text type="secondary">
                            {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
                          </Text>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <UserOutlined />
                          <Text type="secondary">{record.user.fullName}</Text>
                        </div>
                        
                        <div style={{ marginTop: '4px' }}>
                          <Text>{record.description}</Text>
                        </div>
                      </Space>
                    </div>
                  </div>
                </Card>
              </Timeline.Item>
            ))}
          </Timeline>
        )}
      </Card>

      {/* 更新进度模态框 */}
      <Modal
        title="更新任务进度"
        open={updateModalVisible}
        onOk={handleUpdateProgress}
        onCancel={() => {
          setUpdateModalVisible(false);
          form.resetFields();
        }}
        okText="更新"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="oldProgress"
            label="当前进度"
            rules={[{ required: true, message: '请输入当前进度' }]}
          >
            <InputNumber 
              min={0} 
              max={100} 
              style={{ width: '100%' }} 
              disabled
            />
          </Form.Item>
          
          <Form.Item
            name="newProgress"
            label="新进度"
            rules={[
              { required: true, message: '请输入新进度' },
              { type: 'number', min: 0, max: 100, message: '进度必须在0-100之间' }
            ]}
          >
            <InputNumber 
              min={0} 
              max={100} 
              style={{ width: '100%' }} 
              placeholder="请输入新的进度百分比"
            />
          </Form.Item>
          
          <Form.Item
            name="description"
            label="进度详情"
            rules={[
              { required: true, message: '请输入进度详情' },
              { min: 1, max: 500, message: '详情长度必须在1-500字符之间' }
            ]}
          >
            <TextArea 
              rows={4} 
              placeholder="请描述本次进度更新的具体内容..."
              maxLength={500}
              showCount
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProgressHistory;
