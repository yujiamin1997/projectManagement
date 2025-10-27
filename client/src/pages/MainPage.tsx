// 主页面组件 - 包含Tab切换功能
import React, { useState } from 'react';
import { Tabs } from 'antd';
import { DashboardOutlined, BarChartOutlined } from '@ant-design/icons';
import DashboardPage from './DashboardPage';
import HomePage from './HomePage';

const MainPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('gantt');

  const tabItems = [
    {
      key: 'gantt',
      label: (
        <span>
          <BarChartOutlined />
          项目看板
        </span>
      ),
      children: <HomePage activeTab={activeTab} />,
    },
    {
      key: 'dashboard',
      label: (
        <span>
          <DashboardOutlined />
          仪表盘
        </span>
      ),
      children: <DashboardPage />,
    },
  ];

  return (
    <Tabs
      activeKey={activeTab}
      onChange={setActiveTab}
      items={tabItems}
      size="large"
      style={{ marginTop: '-24px' }}
    />
  );
};

export default MainPage;
