// 首页组件 - 显示甘特图
import React, { useState, useEffect, useRef } from 'react';
import { Card, Spin, message, Typography, Table, Tag, Space, Tooltip, Switch, Modal, Form, InputNumber, Select, Button, Input, Row, Col } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { projectService, GanttData } from '../services/projectService';
import { taskService } from '../services/taskService';
import { taskProgressService } from '../services/taskProgressService';
import { Project, Task } from '../types';
import dayjs from 'dayjs';
import minMax from 'dayjs/plugin/minMax';
import isBetween from 'dayjs/plugin/isBetween';
import { getStatusColor, getPriorityColor, getStatusText, getPriorityText, isAdmin, isDevManager } from '../utils';
import { useAuthStore } from '../store/authStore';

dayjs.extend(minMax);
dayjs.extend(isBetween);

const { Title, Text } = Typography;

// 定义任务记录类型
interface TaskRecord {
  index: number;
  key: string;
  projectId: number;
  projectName: string;
  id: number;
  name: string;
  startDate?: string;
  endDate?: string;
  progress: number;
  status: string;
  assignee?: {
    id: number;
    username: string;
    fullName?: string;
  };
  isProject?: boolean; // 标识是否为项目行
  taskCount?: number; // 项目包含的任务数量
  blockReason?: string; // 阻塞原因
  pm?: string; // 项目经理
  pl?: string; // 软件PL
}


interface HomePageProps {
  activeTab: string;
}

const HomePage: React.FC<HomePageProps> = ({ activeTab }) => {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [ganttData, setGanttData] = useState<GanttData[]>([]);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [currentTask, setCurrentTask] = useState<TaskRecord | null>(null);
  const [taskForm] = Form.useForm();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 管理员和开发经理默认隐藏任务
  const userRoles = user?.roles || [];
  const [hideTasks, setHideTasks] = useState(isAdmin(userRoles) || isDevManager(userRoles));

  useEffect(() => {
    loadHomeData();
  }, []);

  // 监听activeTab变化，当切换到甘特图时刷新数据
  useEffect(() => {
    if (activeTab === 'gantt') {
      loadHomeData();
    }
  }, [activeTab]);

  // 监听项目更新事件
  useEffect(() => {
    const handleProjectUpdate = () => {
      if (activeTab === 'gantt') {
        loadHomeData();
      }
    };

    window.addEventListener('projectUpdated', handleProjectUpdate);
    
    return () => {
      window.removeEventListener('projectUpdated', handleProjectUpdate);
    };
  }, [activeTab]);

  // 自动滚动到当前日期前三天
  useEffect(() => {
    if (!loading && ganttData.length > 0 && activeTab === 'gantt' && containerRef.current) {
      // 计算当前日期前三天在表格中的位置
      const currentDate = dayjs();
      const targetDate = currentDate.subtract(3, 'day');
      
      // 获取所有任务日期来计算最小日期（与渲染逻辑保持一致）
      const allDates = ganttData
        .flatMap(project => project.tasks)
        .map(task => [task.startDate, task.endDate])
        .flat()
        .filter(date => date)
        .map(date => dayjs(date));

      // 添加当前日期和前三天（与渲染逻辑保持一致）
      allDates.push(currentDate);
      allDates.push(targetDate);
      
      const minDate = allDates.length > 0 ? dayjs.min(allDates) : dayjs();
      
      if (minDate) {
        const targetDayIndex = targetDate.diff(minDate, 'day');
        
        if (targetDayIndex >= 0) {
          // 计算滚动位置
          const fixedColumnsWidth = 50 + 120 + 60 + 60 + 180 + 80 + 60 + 80 + 80; // 冻结列总宽度
          const dayColumnWidth = 50; // 每个日期列宽度
          const scrollLeft = Math.max(0, fixedColumnsWidth + (targetDayIndex * dayColumnWidth) - 200); // 200px偏移量
          
          console.log('滚动计算:', {
            currentDate: currentDate.format('YYYY-MM-DD'),
            targetDate: targetDate.format('YYYY-MM-DD'),
            minDate: minDate.format('YYYY-MM-DD'),
            targetDayIndex,
            fixedColumnsWidth,
            dayColumnWidth,
            scrollLeft,
            calculation: `${fixedColumnsWidth} + (${targetDayIndex} * ${dayColumnWidth}) - 200 = ${scrollLeft}`
          });
          
          // 延迟滚动以确保表格已渲染
          setTimeout(() => {
            if (containerRef.current) {
              // 查找Ant Design Table的内部滚动容器
              const tableScrollContainer = containerRef.current.querySelector('.ant-table-body') as HTMLElement;
              
              if (tableScrollContainer) {
                console.log('Table内部容器滚动前状态:', {
                  scrollLeft: tableScrollContainer.scrollLeft,
                  scrollWidth: tableScrollContainer.scrollWidth,
                  clientWidth: tableScrollContainer.clientWidth,
                  maxScrollLeft: tableScrollContainer.scrollWidth - tableScrollContainer.clientWidth
                });
                
                // 分析表格结构
                const tableHeader = containerRef.current.querySelector('.ant-table-thead');
                const tableBody = containerRef.current.querySelector('.ant-table-tbody');
                const firstRow = tableBody?.querySelector('tr');
                const firstCell = firstRow?.querySelector('td');
                
                console.log('表格结构分析:', {
                  hasHeader: !!tableHeader,
                  hasBody: !!tableBody,
                  hasFirstRow: !!firstRow,
                  hasFirstCell: !!firstCell,
                  firstCellWidth: firstCell?.clientWidth,
                  firstCellOffsetLeft: firstCell?.offsetLeft
                });
                
                // 分析日期列位置
                const allColumns = containerRef.current.querySelectorAll('th, td');
                const headerColumns = containerRef.current.querySelectorAll('th');
                
                // 查找日期列（通过文本内容匹配）
                const dateHeaderColumns = Array.from(headerColumns).filter(col => {
                  const text = col.textContent || '';
                  return text.includes('/') && text.length <= 10; // 日期格式如 "10/15"
                });
                
                // 计算目标日期（当前日期-3天）
                const currentDate = dayjs();
                const targetDate = currentDate.subtract(3, 'day');
                const targetDateStr = targetDate.format('MM/DD');
                
                // 分析目标日期前后的列
                const targetIndex = dateHeaderColumns.findIndex(col => col.textContent?.includes(targetDateStr));
                const nearbyHeaders = targetIndex >= 0 ? 
                  Array.from(dateHeaderColumns).slice(Math.max(0, targetIndex - 5), targetIndex + 6) : [];
                
                console.log('日期列分析:', {
                  allColumnCount: allColumns.length,
                  headerColumnCount: headerColumns.length,
                  dateHeaderCount: dateHeaderColumns.length,
                  firstDateHeader: dateHeaderColumns[0]?.textContent,
                  firstDateHeaderWidth: (dateHeaderColumns[0] as HTMLElement)?.clientWidth,
                  firstDateHeaderOffsetLeft: (dateHeaderColumns[0] as HTMLElement)?.offsetLeft,
                  targetDateHeader: dateHeaderColumns.find(col => col.textContent?.includes(targetDateStr))?.textContent,
                  targetDateHeaderIndex: targetIndex
                });
                
                console.log('目标日期附近的列:', nearbyHeaders.map((col, index) => ({
                  relativeIndex: index - 5,
                  text: col.textContent,
                  offsetLeft: (col as HTMLElement).offsetLeft,
                  width: (col as HTMLElement).clientWidth,
                  isTarget: col.textContent?.includes(targetDateStr)
                })));
                
                // 基于实际日期列位置重新计算滚动位置
                let actualScrollLeft = scrollLeft;
                
                if (dateHeaderColumns.length > 0) {
                  const targetDateIndex = dateHeaderColumns.findIndex(col => col.textContent?.includes(targetDateStr));
                  if (targetDateIndex >= 0) {
                    const targetDateColumn = dateHeaderColumns[targetDateIndex] as HTMLElement;
                    actualScrollLeft = Math.max(0, targetDateColumn.offsetLeft - 200 - fixedColumnsWidth);
                    
                    console.log('基于实际日期列重新计算:', {
                      targetDateIndex,
                      targetDateColumnOffsetLeft: targetDateColumn.offsetLeft,
                      recalculatedScrollLeft: actualScrollLeft,
                      originalScrollLeft: scrollLeft
                    });
                  }
                }
                
                console.log('滚动位置对比:', {
                  calculatedScrollLeft: scrollLeft,
                  actualScrollLeft,
                  difference: actualScrollLeft - scrollLeft
                });
                
                // 直接滚动Table内部容器
                tableScrollContainer.scrollLeft = actualScrollLeft;
                
                console.log('Table内部容器滚动后状态:', {
                  scrollLeft: tableScrollContainer.scrollLeft,
                  targetScrollLeft: actualScrollLeft,
                  success: tableScrollContainer.scrollLeft === actualScrollLeft
                });
                
                // 分析滚动后可见的列
                setTimeout(() => {
                  const visibleHeaders = Array.from(dateHeaderColumns).filter(col => {
                    const element = col as HTMLElement;
                    const rect = element.getBoundingClientRect();
                    const containerRect = tableScrollContainer.getBoundingClientRect();
                    return rect.left >= containerRect.left && rect.right <= containerRect.right;
                  });
                  
                  console.log('滚动后可见的日期列:', visibleHeaders.map(col => ({
                    text: col.textContent,
                    offsetLeft: (col as HTMLElement).offsetLeft,
                    width: (col as HTMLElement).clientWidth
                  })));
                  
                  // 检查目标日期是否可见
                  const targetVisible = visibleHeaders.find(col => col.textContent?.includes(targetDateStr));
                  console.log('目标日期是否可见:', {
                    targetVisible: !!targetVisible,
                    targetText: targetVisible?.textContent,
                    currentScrollLeft: tableScrollContainer.scrollLeft
                  });
                }, 100);
                
              } else {
                console.log('未找到Table内部滚动容器');
              }
            } else {
              console.log('containerRef.current 为空');
            }
          }, 500);
        }
      }
    }
  }, [loading, ganttData, activeTab]);


  const loadHomeData = async () => {
    try {
      setLoading(true);
      
      // 获取用户有权限的所有项目
      const projectsResponse = await projectService.getProjects({ limit: 100 });
      setProjects(projectsResponse.projects);

      // 获取所有项目的甘特图数据
      const ganttResponse = await projectService.getGanttData();
      setGanttData(ganttResponse);
      
    } catch (error) {
      console.error('加载首页数据失败:', error);
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };


  const handleTaskClick = (projectId: number) => {
    navigate(`/projects/${projectId}`);
  };

  const handleTaskProgressClick = (task: TaskRecord) => {
    // 权限控制：检查用户是否有权限更新该任务
    const user = useAuthStore.getState().user;
    
    if (user) {
      const userRoles = user.roles || [];
      
      // 管理员可以更新任何任务
      if (userRoles.some((role: any) => role.name === 'admin')) {
        console.log(`🔑 管理员 ${user.username} 可以更新任务 ${task.name}`);
      } else {
        // 其他用户只能更新分配给自己的任务
        // 需要从任务数据中获取分配信息
        const taskData = ganttData.find(g => 
          g.tasks.some(t => t.id === task.id)
        );
        
        if (taskData) {
          const actualTask = taskData.tasks.find(t => t.id === task.id);
          if (actualTask && actualTask.assignee && actualTask.assignee.id !== user.id) {
            message.warning('您只能更新分配给自己的任务');
            return;
          }
        }
        
        console.log(`✅ 用户 ${user.username} 可以更新任务 ${task.name}`);
      }
    }
    
    // 获取完整的任务信息
    const taskData = ganttData.find(g => 
      g.tasks.some(t => t.id === task.id)
    );
    
    if (taskData) {
      const actualTask = taskData.tasks.find(t => t.id === task.id);
      if (actualTask) {
        setCurrentTask({
          ...task,
          assignee: actualTask.assignee,
          blockReason: actualTask.blockReason
        });
        
        // 设置表单初始值
        taskForm.setFieldsValue({
          progress: task.progress,
          status: task.status,
          blockReason: actualTask.blockReason || '',
        });
        setTaskModalVisible(true);
      }
    }
  };

  const handleTaskUpdate = async () => {
    if (!currentTask) return;
    
    try {
      const values = await taskForm.validateFields();
      const oldProgress = currentTask.progress;
      const newProgress = values.progress;
      
      // 如果进度有变化，创建进度记录（同时会更新任务进度）
      if (oldProgress !== newProgress) {
        const progressRecordData = {
          taskId: currentTask.id,
          oldProgress: oldProgress,
          newProgress: newProgress,
          description: values.progressNotes || values.blockReason || `进度从 ${oldProgress}% 更新到 ${newProgress}%`
        };
        
        console.log('📝 准备创建进度记录:', progressRecordData);
        const record = await taskProgressService.createProgressRecord(progressRecordData);
        console.log(`✅ 进度记录创建成功：任务 ${currentTask.name}，进度 ${oldProgress}% → ${newProgress}%，记录ID: ${record.id}`);
      } else {
        console.log(`ℹ️ 进度未变化 (${oldProgress}%)，跳过进度记录创建`);
      }
      
      message.success('任务更新成功');
      setTaskModalVisible(false);
      loadHomeData(); // 重新加载数据
    } catch (error: any) {
      console.error('任务更新失败:', error);
      const errorMessage = error?.message || error?.response?.data?.message || '任务更新失败';
      message.error(errorMessage);
    }
  };

  // 重构数据结构：项目行 + 任务行
  const allTasks: TaskRecord[] = [];
  let rowIndex = 1;

  ganttData.forEach(gantt => {
    // 检查gantt和project是否存在
    if (!gantt || !gantt.project || !gantt.project.id) {
      console.warn('Invalid gantt data:', gantt);
      return;
    }

    // 添加项目行
    allTasks.push({
      index: rowIndex++,
      key: `project-${gantt.project.id}`,
      projectId: gantt.project.id,
      projectName: gantt.project.name,
      id: gantt.project.id,
      name: gantt.project.name,
      startDate: gantt.project.startDate,
      endDate: gantt.project.endDate,
      progress: gantt.tasks.length > 0 
        ? Math.round(gantt.tasks.reduce((sum, task) => sum + task.progress, 0) / gantt.tasks.length)
        : 0,
      status: gantt.project.status,
      assignee: undefined, // 项目行没有assignee
      isProject: true,
      taskCount: gantt.tasks.length,
      pm: gantt.project.pm?.fullName || '未分配',
      pl: gantt.project.pl?.fullName || '未分配',
    });

    // 添加任务行（如果任务隐藏开关关闭）
    if (!hideTasks && gantt.tasks && gantt.tasks.length > 0) {
      gantt.tasks.forEach(task => {
        // 检查task是否存在
        if (!task || !task.id) {
          console.warn('Invalid task data:', task);
          return;
        }

        allTasks.push({
          index: rowIndex++,
          key: `task-${task.id}`,
          projectId: gantt.project.id,
          projectName: gantt.project.name,
          id: task.id,
          name: task.name,
          startDate: task.startDate,
          endDate: task.endDate,
          progress: task.progress,
          status: task.status,
          assignee: task.assignee,
          isProject: false,
          blockReason: task.blockReason,
          pm: gantt.project.pm?.fullName || '未分配',
          pl: gantt.project.pl?.fullName || '未分配',
        });
      });
    }
  });

  // 计算时间范围
  const allDates = allTasks
    .map(task => [task.startDate, task.endDate])
    .flat()
    .filter(date => date)
    .map(date => dayjs(date));

  // 添加当前日期，确保当前日期在显示范围内
  const currentDate = dayjs();
  allDates.push(currentDate);
  
  // 添加当前日期前三天，确保从当前日期前三天开始显示
  const startDate = currentDate.subtract(3, 'day');
  allDates.push(startDate);

  const minDate = allDates.length > 0 ? dayjs.min(allDates) : dayjs();
  const maxDate = allDates.length > 0 ? dayjs.max(allDates) : dayjs().add(1, 'month');

  if (!minDate || !maxDate) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Title level={4}>暂无数据</Title>
      </div>
    );
  }

  const totalDays = maxDate.diff(minDate, 'day') + 1;

  // 生成日期列
  const dateColumns: ColumnsType<TaskRecord> = [];
  
  for (let i = 0; i < totalDays; i++) {
    const date = minDate.add(i, 'day');
    const isToday = date.isSame(currentDate, 'day');
    
    dateColumns.push({
      title: (
        <div style={{ 
          textAlign: 'center', 
          fontSize: '12px',
          backgroundColor: isToday ? '#ff4d4f' : 'transparent',
          color: isToday ? 'white' : 'inherit',
          borderRadius: '4px',
          padding: '2px',
          fontWeight: isToday ? 'bold' : 'normal'
        }}>
          <div>{date.format('MM/DD')}</div>
          <div style={{ fontSize: '10px', color: isToday ? 'rgba(255,255,255,0.8)' : '#999' }}>
            {['日', '一', '二', '三', '四', '五', '六'][date.day()]}
          </div>
        </div>
      ),
      dataIndex: `day_${i}`,
      key: `day_${i}`,
      width: 30,
      align: 'center' as const,
      onCell: (record: TaskRecord) => ({
        style: {
          padding: 0,
          position: 'relative' as const,
          backgroundColor: isToday ? 'rgba(255, 77, 79, 0.1)' : 'transparent',
          borderLeft: isToday ? '3px solid #ff4d4f' : 'none',
          borderRight: isToday ? '3px solid #ff4d4f' : 'none',
        }
      }),
      render: (value: any, record: TaskRecord) => {
        const taskStart = record.startDate ? dayjs(record.startDate) : null;
        const taskEnd = record.endDate ? dayjs(record.endDate) : null;
        
        if (!taskStart || !taskEnd) return null;
        
        const currentDate = minDate.add(i, 'day');
        const isInRange = currentDate.isBetween(taskStart, taskEnd, 'day', '[]');
        
        if (isInRange) {
          const progress = record.progress || 0;
          const status = record.status;
          
          // 判断是否是任务开始或结束日期
          const isStartDate = currentDate.isSame(taskStart, 'day');
          const isEndDate = currentDate.isSame(taskEnd, 'day');
          
          // 计算当前日期在任务中的相对位置
          const taskDuration = taskEnd.diff(taskStart, 'day') + 1;
          const currentDayInTask = currentDate.diff(taskStart, 'day') + 1;
          const currentProgress = (currentDayInTask / taskDuration) * 100;
          
          let backgroundColor = '';
          let backgroundImage = '';
          
          if (record.isProject) {
            // 项目行的进度显示逻辑
            if (status === 'COMPLETED') {
              backgroundColor = '#52c41a';
            } else if (status === 'BLOCKED' || status === 'CANCELLED') {
              backgroundColor = '#ff4d4f';
            } else if (status === 'ACTIVE' || status === 'IN_PROGRESS') {
              // 进行中的项目需要区分已完成和未完成部分
              if (currentProgress <= progress) {
                // 已完成部分
                backgroundColor = '#52c41a';
              } else {
                // 未完成部分
                backgroundColor = '#d9d9d9';
              }
            } else {
              // 待办状态（PLANNING等）
              backgroundColor = '#d9d9d9';
            }
          } else {
            // 任务行的进度显示逻辑
            if (status === 'COMPLETED') {
              backgroundColor = '#52c41a';
            } else if (status === 'BLOCKED') {
              backgroundColor = '#ff4d4f';
            } else if (status === 'IN_PROGRESS') {
              // 进行中的任务需要区分已完成和未完成部分
              if (currentProgress <= progress) {
                // 已完成部分
                backgroundColor = '#52c41a';
              } else {
                // 未完成部分
                backgroundColor = '#d9d9d9';
              }
            } else {
              // 待办状态
              backgroundColor = '#d9d9d9';
            }
          }
          
          // 构建 Tooltip 内容
          let tooltipContent = `${record.name} - ${progress}%`;
          if (status === 'BLOCKED' && record.blockReason) {
            tooltipContent += `\n阻塞原因：${record.blockReason}`;
          }

          return (
            <Tooltip title={tooltipContent}>
              <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: backgroundColor,
                    borderRadius: '2px',
                }}
              />
            </Tooltip>
          );
        }
        
        return null;
      },
    });
  }

  const columns: ColumnsType<TaskRecord> = [
    {
      title: '序号',
      dataIndex: 'index',
      key: 'index',
      width: 50,
      align: 'center' as const,
      fixed: 'left',
      onCell: (record: TaskRecord, index?: number) => {
        // 实现项目行的序号合并
        if (record.isProject) {
          const rowSpan = record.taskCount && !hideTasks ? record.taskCount + 1 : 1;
          return { rowSpan };
        }
        return { rowSpan: 0 };
      },
    },
    {
      title: '项目',
      dataIndex: 'projectName',
      key: 'projectName',
      width: 120,
      fixed: 'left',
      onCell: (record: TaskRecord, index?: number) => {
        // 实现项目行的项目名合并
        if (record.isProject) {
          const rowSpan = record.taskCount && !hideTasks ? record.taskCount + 1 : 1;
          return { rowSpan };
        }
        return { rowSpan: 0 };
      },
      render: (text: string, record: TaskRecord) => {
        if (record.isProject) {
          return (
            <a 
              onClick={() => handleTaskClick(record.projectId)}
              style={{ cursor: 'pointer', color: '#1890ff', fontWeight: 'bold' }}
            >
              {text}
            </a>
          );
        }
        return (
          <span style={{ color: '#1890ff', fontWeight: 'normal' }}>
            {text}
          </span>
        );
      },
    },
    {
      title: 'PM',
      dataIndex: 'pm',
      key: 'pm',
      width: 60,
      fixed: 'left',
      onCell: (record: TaskRecord, index?: number) => {
        // 实现项目行的PM合并
        if (record.isProject) {
          const rowSpan = record.taskCount && !hideTasks ? record.taskCount + 1 : 1;
          return { rowSpan };
        }
        return { rowSpan: 0 };
      },
      render: (text: string, record: TaskRecord) => {
        if (record.isProject) {
          return (
            <span style={{ fontWeight: 'bold', fontSize: '12px' }}>
              {text}
            </span>
          );
        }
        return (
          <span style={{ fontWeight: 'normal', fontSize: '12px' }}>
            {text}
          </span>
        );
      },
    },
    {
      title: 'PL',
      dataIndex: 'pl',
      key: 'pl',
      width: 60,
      fixed: 'left',
      onCell: (record: TaskRecord, index?: number) => {
        // 实现项目行的PL合并
        if (record.isProject) {
          const rowSpan = record.taskCount && !hideTasks ? record.taskCount + 1 : 1;
          return { rowSpan };
        }
        return { rowSpan: 0 };
      },
      render: (text: string, record: TaskRecord) => {
        if (record.isProject) {
          return (
            <span style={{ fontWeight: 'bold', fontSize: '12px' }}>
              {text}
            </span>
          );
        }
        return (
          <span style={{ fontWeight: 'normal', fontSize: '12px' }}>
            {text}
          </span>
        );
      },
    },
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      fixed: 'left',
      render: (text: string, record: TaskRecord) => {
        if (record.isProject) {
          return (
            <span style={{ fontWeight: 'bold' }}>
              {text}
            </span>
          );
        } else {
          // 权限控制：检查用户是否有权限更新该任务
          const user = useAuthStore.getState().user;
          let canUpdate = false;
          
          if (user) {
            const userRoles = user.roles || [];
            
            // 管理员可以更新任何任务
            if (userRoles.some((role: any) => role.name === 'admin')) {
              canUpdate = true;
            } else {
              // 其他用户只能更新分配给自己的任务
              const taskData = ganttData.find(g => 
                g.tasks.some(t => t.id === record.id)
              );
              
              if (taskData) {
                const actualTask = taskData.tasks.find(t => t.id === record.id);
                canUpdate = !actualTask || !actualTask.assignee || actualTask.assignee.id === user.id;
              }
            }
          }
          
          if (canUpdate) {
            return (
              <a 
                onClick={() => handleTaskProgressClick(record)}
                style={{ cursor: 'pointer', color: '#1890ff', fontWeight: 'normal' }}
              >
                - {text}
              </a>
            );
          } else {
            return (
              <span style={{ color: '#999', fontWeight: 'normal' }}>
                - {text}
              </span>
            );
          }
        }
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      fixed: 'left',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 60,
      fixed: 'left',
      render: (progress: number) => `${progress}%`,
    },
    {
      title: '开始日期',
      dataIndex: 'startDate',
      key: 'startDate',
      width: 80,
      fixed: 'left',
      render: (date: string) => date ? dayjs(date).format('MM/DD') : '-',
    },
    {
      title: '结束日期',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 80,
      fixed: 'left',
      render: (date: string) => date ? dayjs(date).format('MM/DD') : '-',
    },
    ...dateColumns,
  ];

  // 准备表格数据
  const tableData: TaskRecord[] = allTasks;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ 
        background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)', 
        color: 'white', 
        padding: '16px 24px', 
        borderRadius: '8px',
        marginBottom: '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <Title level={2} style={{ color: 'white', margin: 0 }}>
            项目计划表
          </Title>
          <Text style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
            {minDate.format('YYYY年MM月')} - {maxDate.format('YYYY年MM月')}
          </Text>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Text style={{ color: 'rgba(255, 255, 255, 0.8)' }}>隐藏任务</Text>
          <Switch 
            checked={hideTasks}
            onChange={setHideTasks}
            style={{ backgroundColor: hideTasks ? '#52c41a' : '#d9d9d9' }}
          />
        </div>
      </div>
      
      <Card style={{ marginTop: '0' }}>
        <div 
          ref={containerRef}
          id="gantt-container"
          style={{ overflow: 'auto', maxHeight: '600px' }}
        >
          <Table
            columns={columns}
            dataSource={tableData}
            pagination={false}
            scroll={{ 
              x: 'max-content',
              y: 600
            }}
            size="small"
            bordered
            style={{ fontSize: '12px' }}
            sticky={{
              offsetHeader: 0,
            }}
          />
        </div>
        
        {/* 图例 */}
        <div style={{ 
          marginTop: '16px', 
          padding: '12px', 
          background: '#f5f5f5', 
          borderRadius: '4px',
          display: 'flex', 
          alignItems: 'center', 
          gap: '16px' 
        }}>
          <Text strong>图例：</Text>
          <Space>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '16px', height: '16px', backgroundColor: '#d9d9d9', border: '1px solid #999', borderRadius: '2px' }} />
              <Text>待办/未完成</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '16px', height: '16px', backgroundColor: '#52c41a', border: '1px solid #999', borderRadius: '2px' }} />
              <Text>已完成</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '16px', height: '16px', backgroundColor: '#ff4d4f', border: '1px solid #999', borderRadius: '2px' }} />
              <Text>阻塞</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ 
                width: '16px', 
                height: '16px', 
                backgroundColor: '#ff4d4f', 
                borderRadius: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '10px',
                fontWeight: 'bold'
              }}>
                今
              </div>
              <Text>今天</Text>
            </div>
          </Space>
        </div>
      </Card>

      {/* 任务进度更新弹窗 */}
      <Modal
        title={`更新任务进度 - ${currentTask?.name}`}
        open={taskModalVisible}
        onOk={handleTaskUpdate}
        onCancel={() => setTaskModalVisible(false)}
        width={800}
        destroyOnClose
      >
        {currentTask && (
          <div>
            {/* 任务基本信息展示 */}
            <Card size="small" style={{ marginBottom: '16px' }}>
              <Title level={5}>任务基本信息</Title>
              <Row gutter={[16, 8]}>
                <Col span={12}>
                  <Text strong>任务名称：</Text>
                  <Text>{currentTask.name}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>项目：</Text>
                  <Text>{currentTask.projectName}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>开始时间：</Text>
                  <Text>{currentTask.startDate ? dayjs(currentTask.startDate).format('YYYY-MM-DD') : '未设置'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>结束时间：</Text>
                  <Text>{currentTask.endDate ? dayjs(currentTask.endDate).format('YYYY-MM-DD') : '未设置'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>责任人：</Text>
                  <Text>{currentTask.assignee?.fullName || currentTask.assignee?.username || '未分配'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>当前进度：</Text>
                  <Text>{currentTask.progress}%</Text>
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
                  form={taskForm}
                  layout="vertical"
                  initialValues={{
                    progress: currentTask.progress,
                    status: currentTask.status,
                  }}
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
                        <InputNumber
                          min={0}
                          max={100}
                          formatter={value => `${value}%`}
                          style={{ width: '100%' }}
                        />
                      </Form.Item>

                      <Form.Item
                        name="status"
                        label="任务状态"
                        rules={[{ required: true, message: '请选择任务状态' }]}
                      >
                        <Select placeholder="选择任务状态">
                          <Select.Option value="TODO">待办</Select.Option>
                          <Select.Option value="IN_PROGRESS">进行中</Select.Option>
                          <Select.Option value="COMPLETED">已完成</Select.Option>
                          <Select.Option value="BLOCKED">阻塞</Select.Option>
                        </Select>
                      </Form.Item>

                      <Form.Item
                        noStyle
                        shouldUpdate={(prevValues, currentValues) => prevValues.status !== currentValues.status}
                      >
                        {({ getFieldValue }) => {
                          const status = getFieldValue('status');
                          if (status === 'BLOCKED') {
                            return (
                              <Form.Item
                                name="blockReason"
                                label="阻塞原因"
                                rules={[{ required: true, message: '请输入阻塞原因' }]}
                              >
                                <Input.TextArea
                                  rows={3}
                                  placeholder="请详细描述任务阻塞的原因"
                                  maxLength={500}
                                  showCount
                                />
                              </Form.Item>
                            );
                          }
                          return null;
                        }}
                      </Form.Item>

                      <Form.Item
                        name="progressNotes"
                        label="进度详情"
                      >
                        <Input.TextArea
                          rows={3}
                          placeholder="请描述本次进度更新的详细情况"
                          maxLength={500}
                          showCount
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
                        <InputNumber
                          min={0}
                          max={100}
                          formatter={value => `${value}%`}
                          style={{ width: '100%' }}
                        />
                      </Form.Item>

                      <Form.Item
                        name="status"
                        label="任务状态"
                        rules={[{ required: true, message: '请选择任务状态' }]}
                      >
                        <Select placeholder="选择任务状态">
                          <Select.Option value="TODO">待办</Select.Option>
                          <Select.Option value="IN_PROGRESS">进行中</Select.Option>
                          <Select.Option value="COMPLETED">已完成</Select.Option>
                          <Select.Option value="BLOCKED">阻塞</Select.Option>
                        </Select>
                      </Form.Item>

                      <Form.Item
                        noStyle
                        shouldUpdate={(prevValues, currentValues) => prevValues.status !== currentValues.status}
                      >
                        {({ getFieldValue }) => {
                          const status = getFieldValue('status');
                          if (status === 'BLOCKED') {
                            return (
                              <Form.Item
                                name="blockReason"
                                label="阻塞原因"
                                rules={[{ required: true, message: '请输入阻塞原因' }]}
                              >
                                <Input.TextArea
                                  rows={3}
                                  placeholder="请详细描述任务阻塞的原因"
                                  maxLength={500}
                                  showCount
                                />
                              </Form.Item>
                            );
                          }
                          return null;
                        }}
                      </Form.Item>

                      <Form.Item
                        name="progressNotes"
                        label="进度详情"
                      >
                        <Input.TextArea
                          rows={3}
                          placeholder="请描述本次进度更新的详细情况"
                          maxLength={500}
                          showCount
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
    </div>
  );
};

export default HomePage;
