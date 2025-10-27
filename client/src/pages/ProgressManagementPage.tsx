// 进度管理页面
import React, { useState, useEffect } from 'react';
import { Card, Tabs, Table, Button, Tag, Space, Typography, Modal, Form, InputNumber, Input, DatePicker, Select, message, Spin, Empty, Statistic, Row, Col, Progress, Tooltip, Checkbox } from 'antd';
import { PlusOutlined, EditOutlined, BarChartOutlined, CalendarOutlined, UserOutlined, FileTextOutlined, DownloadOutlined } from '@ant-design/icons';
import { taskProgressService, ProgressRecordWithDetails, CreateProgressRecordData } from '../services/taskProgressService';
import { taskService } from '../services/taskService';
import { projectService, Project } from '../services/projectService';
import { Task } from '../types';
import { useAuthStore } from '../store/authStore';
import { isAdmin, isProjectManager, isDevManager, isPL, isDeveloper } from '../utils';
import dayjs from 'dayjs';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import isoWeek from 'dayjs/plugin/isoWeek';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';

dayjs.extend(weekOfYear);
dayjs.extend(isoWeek);

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const ProgressManagementPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('weekly');
  const [weeklyRecords, setWeeklyRecords] = useState<ProgressRecordWithDetails[]>([]);
  const [allRecords, setAllRecords] = useState<ProgressRecordWithDetails[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<number[]>([]);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [form] = Form.useForm();
  const { user } = useAuthStore();

  // 获取用户权限信息
  const userRoles = user?.roles || [];
  const isUserAdmin = isAdmin(userRoles);
  const isUserPM = isProjectManager(userRoles);
  const isUserDevManager = isDevManager(userRoles);
  const isUserPL = isPL(userRoles);
  const isUserDeveloper = isDeveloper(userRoles);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // 并行加载数据
      const [allData, tasksData, projectsData] = await Promise.all([
        taskProgressService.getAllProgressRecords(1, 1000), // 获取更多记录用于周报分析
        taskService.getTasks(),
        projectService.getProjects({ limit: 1000 }) // 获取所有项目
      ]);
      
      setAllRecords(allData.records);
      setTasks(tasksData.tasks);
      setProjects(projectsData.projects);
      
      // 默认选择所有项目
      setSelectedProjects(projectsData.projects.map(p => p.id));
      
      // 计算本周的进度记录
      const weeklyData = getWeeklyProgressRecords(allData.records);
      setWeeklyRecords(weeklyData);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取本周的进度记录
  const getWeeklyProgressRecords = (records: ProgressRecordWithDetails[]): ProgressRecordWithDetails[] => {
    const now = dayjs();
    const startOfWeek = now.startOf('isoWeek');
    const endOfWeek = now.endOf('isoWeek');
    
    return records.filter(record => {
      const recordDate = dayjs(record.createdAt);
      return recordDate.isAfter(startOfWeek) && recordDate.isBefore(endOfWeek);
    });
  };

  // 计算周报统计数据
  const getWeeklyStats = () => {
    // 筛选选中项目的记录
    const filteredRecords = weeklyRecords.filter(record => 
      selectedProjects.includes(record.task.projectId)
    );
    const filteredTasks = tasks.filter(task => 
      selectedProjects.includes(task.project.id)
    );

    if (filteredRecords.length === 0) {
      return {
        totalTasks: filteredTasks.length,
        userCount: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        delayedTasks: 0,
        notUpdatedTasks: filteredTasks.length
      };
    }

    const userIds = new Set(filteredRecords.map(r => r.user.id));
    
    // 计算完成的任务数（进度达到100%的任务）
    const completedTasks = filteredRecords
      .filter(r => r.newProgress === 100)
      .map(r => r.task.id);
    const uniqueCompletedTasks = new Set(completedTasks).size;

    // 计算进行中的任务数（进度大于0且小于100%的任务）
    const inProgressTasks = filteredRecords
      .filter(r => r.newProgress > 0 && r.newProgress < 100)
      .map(r => r.task.id);
    const uniqueInProgressTasks = new Set(inProgressTasks).size;

    // 计算已延期的任务数（当前时间超过计划完成时间且进度小于100%）
    const delayedTasks = filteredRecords
      .filter(r => {
        const isDelayed = r.task.endDate && dayjs().isAfter(dayjs(r.task.endDate)) && r.newProgress < 100;
        return isDelayed;
      })
      .map(r => r.task.id);
    const uniqueDelayedTasks = new Set(delayedTasks).size;

    // 计算任务进度未更新数（本周没有更新记录的任务）
    const allTaskIds = new Set(filteredTasks.map(t => t.id));
    const updatedTaskIds = new Set(filteredRecords.map(r => r.task.id));
    const notUpdatedTasks = Array.from(allTaskIds).filter(taskId => !updatedTaskIds.has(taskId)).length;

    return {
      totalTasks: filteredTasks.length,
      userCount: userIds.size,
      completedTasks: uniqueCompletedTasks,
      inProgressTasks: uniqueInProgressTasks,
      delayedTasks: uniqueDelayedTasks,
      notUpdatedTasks: notUpdatedTasks
    };
  };

  // 导出周报Excel
  const exportWeeklyReport = async () => {
    if (selectedProjects.length === 0) {
      message.warning('请至少选择一个项目');
      return;
    }

    // 筛选选中项目的周报数据
    const filteredRecords = weeklyRecords.filter(record => 
      selectedProjects.includes(record.task.projectId)
    );

    if (filteredRecords.length === 0) {
      message.warning('所选项目本周暂无进度记录');
      return;
    }

    try {
      // 创建工作簿
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('周报');

      // 设置列宽
      worksheet.columns = [
        { header: '', key: 'col1', width: 25 },
        { header: '', key: 'col2', width: 15 },
        { header: '', key: 'col3', width: 12 },
        { header: '', key: 'col4', width: 12 },
        { header: '', key: 'col5', width: 12 },
        { header: '', key: 'col6', width: 12 },
        { header: '', key: 'col7', width: 15 },
        { header: '', key: 'col8', width: 35 }
      ];

      // 统计数据
      const filteredTasks = tasks.filter(t => selectedProjects.includes(t.project.id));
      const completedTasks = filteredRecords.filter(r => r.newProgress === 100).length;
      const inProgressTasks = filteredRecords.filter(r => r.newProgress > 0 && r.newProgress < 100).length;
      const delayedTasks = filteredRecords.filter(r => r.task.endDate && dayjs().isAfter(dayjs(r.task.endDate)) && r.newProgress < 100).length;
      const participantCount = new Set(filteredRecords.map(r => r.user.id)).size;

      // 添加标题行
      const titleRow = worksheet.addRow(['📊 项目周报', '', '', '', '', '', '', '']);
      titleRow.height = 25;
      titleRow.eachCell((cell, colNumber) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF1f4e79' }
        };
        cell.font = {
          color: { argb: 'FFFFFFFF' },
          bold: true,
          size: 14
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
      // 合并标题单元格 (A2:H2)
      worksheet.mergeCells('A2:H2');

      // 统计周期
      const periodRow = worksheet.addRow(['统计周期', `${dayjs().startOf('isoWeek').format('YYYY-MM-DD')} 至 ${dayjs().endOf('isoWeek').format('YYYY-MM-DD')}`, '', '', '', '', '', '']);
      periodRow.height = 20;
      periodRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF2F2F2' }
      };
      periodRow.getCell(1).font = { size: 11 };
      // 合并统计周期单元格 (B3:H3)
      worksheet.mergeCells('B3:H3');
      periodRow.getCell(2).font = { size: 11 };
      periodRow.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };

      // 导出时间
      const timeRow = worksheet.addRow(['导出时间', dayjs().format('YYYY-MM-DD HH:mm:ss'), '', '', '', '', '', '']);
      timeRow.height = 20;
      timeRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF2F2F2' }
      };
      timeRow.getCell(1).font = { size: 11 };
      // 合并导出时间单元格 (B4:H4) - 确保完整显示
      worksheet.mergeCells('B4:H4');
      timeRow.getCell(2).font = { size: 11 };
      timeRow.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };

      // 空行
      worksheet.addRow(['', '', '', '', '', '', '', '']);

      // 统计概览标题
      const overviewTitleRow = worksheet.addRow(['📈 统计概览', '', '', '', '', '', '', '']);
      overviewTitleRow.height = 25;
      overviewTitleRow.eachCell((cell, colNumber) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4472c4' }
        };
        cell.font = {
          color: { argb: 'FFFFFFFF' },
          bold: true,
          size: 12
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
      // 合并统计概览标题单元格
      worksheet.mergeCells('A6:H6');

      // 统计数据
      const statsRow1 = worksheet.addRow(['总任务数', filteredTasks.length, '已完成', completedTasks, '进行中', inProgressTasks, '延期', delayedTasks]);
      statsRow1.height = 20;
      statsRow1.eachCell((cell, colNumber) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }
        };
        cell.font = { size: 11 };
      });

      const statsRow2 = worksheet.addRow(['参与人数', participantCount, '本周更新', filteredRecords.length, '', '', '', '']);
      statsRow2.height = 20;
      statsRow2.eachCell((cell, colNumber) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }
        };
        cell.font = { size: 11 };
      });

      // 空行
      worksheet.addRow(['', '', '', '', '', '', '', '']);

      // 按项目分组数据
      const projectGroups: Record<string, any[]> = {};
      filteredRecords.forEach(record => {
        const project = projects.find(p => p.id === record.task.projectId);
        const projectName = project?.name || '未知项目';
        
        if (!projectGroups[projectName]) {
          projectGroups[projectName] = [];
        }
        
        projectGroups[projectName].push(record);
      });

      // 按项目名称排序并添加分组数据
      Object.keys(projectGroups).sort().forEach(projectName => {
        const projectRecords = projectGroups[projectName];
        const projectTasks = filteredTasks.filter(t => t.project.name === projectName);
        
        // 项目分组标题
        const projectTitleRow = worksheet.addRow([`🏢 ${projectName} (${projectTasks.length}个任务)`, '', '', '', '', '', '', '']);
        projectTitleRow.height = 25;
        projectTitleRow.eachCell((cell, colNumber) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4472c4' }
          };
          cell.font = {
            color: { argb: 'FFFFFFFF' },
            bold: true,
            size: 12
          };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        });
        // 合并项目分组标题单元格
        const currentRow = worksheet.rowCount;
        worksheet.mergeCells(`A${currentRow}:H${currentRow}`);

        // 项目统计
        const projectCompleted = projectRecords.filter(r => r.newProgress === 100).length;
        const projectInProgress = projectRecords.filter(r => r.newProgress > 0 && r.newProgress < 100).length;
        const projectDelayed = projectRecords.filter(r => r.task.endDate && dayjs().isAfter(dayjs(r.task.endDate)) && r.newProgress < 100).length;
        
        const projectStatsRow = worksheet.addRow(['项目统计', `完成: ${projectCompleted}`, `进行中: ${projectInProgress}`, `延期: ${projectDelayed}`, '', '', '', '']);
        projectStatsRow.height = 20;
        projectStatsRow.eachCell((cell, colNumber) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' }
          };
          cell.font = { size: 11 };
        });

        // 表头
        const headerRow = worksheet.addRow(['任务名称', '负责人', '进度', '计划完成', '状态', '风险', '更新时间', '更新说明']);
        headerRow.height = 20;
        headerRow.eachCell((cell, colNumber) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFd9e2f3' }
          };
          cell.font = { bold: true, size: 11 };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        });

        // 任务数据
        projectRecords.forEach(record => {
          const isDelayed = record.task.endDate && dayjs().isAfter(dayjs(record.task.endDate)) && record.newProgress < 100;
          const riskLevel = getRiskLevel(record);
          
          // 获取任务的真实负责人
          const taskData = tasks.find(t => t.id === record.task.id);
          const assigneeName = taskData?.assignee?.fullName || taskData?.assignee?.username || '未分配';
          
          const dataRow = worksheet.addRow([
            record.task.name,
            assigneeName,
            `${record.newProgress}%`,
            record.task.endDate ? dayjs(record.task.endDate).format('MM-DD') : '-',
            isDelayed ? '⚠️ 延期' : record.newProgress === 100 ? '✅ 完成' : '🔄 进行中',
            riskLevel.text,
            dayjs(record.createdAt).format('MM-DD HH:mm'),
            record.description || ''
          ]);
          
          dataRow.height = 20;
          
          // 设置进度列样式
          const progressCell = dataRow.getCell(3);
          progressCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFe2efda' }
          };
          progressCell.font = { size: 10 };
          progressCell.alignment = { horizontal: 'center', vertical: 'middle' };
          
          // 设置状态列样式
          const statusCell = dataRow.getCell(5);
          if (statusCell.value?.toString().includes('✅')) {
            statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFd5e8d4' } };
          } else if (statusCell.value?.toString().includes('⚠️')) {
            statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFffe6cc' } };
          } else {
            statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFdae8fc' } };
          }
          statusCell.font = { size: 10 };
          statusCell.alignment = { horizontal: 'center', vertical: 'middle' };
          
          // 设置风险列样式
          const riskCell = dataRow.getCell(6);
          if (riskCell.value?.toString().includes('高风险')) {
            riskCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFf8cecc' } };
          } else if (riskCell.value?.toString().includes('中风险')) {
            riskCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFffe6cc' } };
          } else if (riskCell.value?.toString().includes('低风险')) {
            riskCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFfff2cc' } };
          } else {
            riskCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFd5e8d4' } };
          }
          riskCell.font = { size: 10 };
          riskCell.alignment = { horizontal: 'center', vertical: 'middle' };
          
          // 设置其他单元格字体
          dataRow.eachCell((cell, colNumber) => {
            if (colNumber !== 3 && colNumber !== 5 && colNumber !== 6) {
              cell.font = { size: 10 };
            }
          });
        });

        // 项目结束空行
        worksheet.addRow(['', '', '', '', '', '', '', '']);
      });

      // 设置所有单元格边框
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
          };
        });
      });

      // 生成文件名
      const fileName = `周报_${dayjs().format('YYYY-MM-DD')}_${selectedProjects.length}个项目.xlsx`;

      // 导出文件
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, fileName);

      message.success(`周报已导出：${fileName}`);
    } catch (error) {
      console.error('导出Excel失败:', error);
      message.error('导出Excel失败，请重试');
    }
  };

  // 按天统计周报数据
  const getDailyStats = () => {
    const dailyStats: Record<string, { count: number; tasks: Set<number>; users: Set<number> }> = {};
    
    weeklyRecords.forEach(record => {
      const date = dayjs(record.createdAt).format('YYYY-MM-DD');
      if (!dailyStats[date]) {
        dailyStats[date] = { count: 0, tasks: new Set(), users: new Set() };
      }
      dailyStats[date].count++;
      dailyStats[date].tasks.add(record.task.id);
      dailyStats[date].users.add(record.user.id);
    });
    
    return Object.entries(dailyStats).map(([date, stats]) => ({
      date,
      count: stats.count,
      taskCount: stats.tasks.size,
      userCount: stats.users.size,
      dayName: dayjs(date).format('dddd')
    })).sort((a, b) => dayjs(a.date).unix() - dayjs(b.date).unix());
  };

  // 获取任务完成情况统计
  const getTaskCompletionStats = () => {
    const taskStats: Record<number, { name: string; startProgress: number; endProgress: number; updates: number }> = {};
    
    weeklyRecords.forEach(record => {
      const taskId = record.task.id;
      if (!taskStats[taskId]) {
        taskStats[taskId] = {
          name: record.task.name,
          startProgress: record.oldProgress,
          endProgress: record.newProgress,
          updates: 1
        };
      } else {
        taskStats[taskId].endProgress = record.newProgress;
        taskStats[taskId].updates++;
      }
    });
    
    return Object.values(taskStats).map(task => ({
      ...task,
      progressIncrease: task.endProgress - task.startProgress,
      isCompleted: task.endProgress === 100
    })).sort((a, b) => b.progressIncrease - a.progressIncrease);
  };

  const handleUpdateProgress = async () => {
    if (!selectedTask) return;
    
    try {
      const values = await form.validateFields();
      const { oldProgress, newProgress, description } = values;
      
      await taskProgressService.createProgressRecord({
        taskId: selectedTask.id,
        oldProgress,
        newProgress,
        description
      });
      
      message.success('进度更新成功');
      setUpdateModalVisible(false);
      form.resetFields();
      setSelectedTask(null);
      loadData();
    } catch (error: any) {
      const errorMessage = error?.message || error?.response?.data?.message || '进度更新失败';
      message.error(errorMessage);
    }
  };

  const openUpdateModal = (task: Task) => {
    setSelectedTask(task);
    form.setFieldsValue({ 
      oldProgress: task.progress,
      taskName: task.name
    });
    setUpdateModalVisible(true);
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

  // 周报表格列
  const weeklyColumns = [
    {
      title: '项目',
      dataIndex: 'project',
      key: 'project',
      width: 120,
      render: (project: any) => (
        <Tag color={project.status === 'ACTIVE' ? 'green' : 'default'}>
          {project.name}
        </Tag>
      ),
      filters: Array.from(new Set(weeklyRecords.map(r => r.project.name))).map(name => ({
        text: name,
        value: name,
      })),
      onFilter: (value: any, record: ProgressRecordWithDetails) => record.project.name === value,
    },
    {
      title: '任务',
      dataIndex: 'task',
      key: 'task',
      width: 150,
      render: (task: any) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{task.name}</div>
          <Tag color={task.priority === 'HIGH' ? 'red' : task.priority === 'MEDIUM' ? 'orange' : 'blue'}>
            {task.priority}
          </Tag>
        </div>
      ),
    },
    {
      title: '负责人',
      dataIndex: 'task',
      key: 'assignee',
      width: 100,
      render: (task: any) => {
        // 需要从任务数据中获取负责人信息
        const taskData = tasks.find(t => t.id === task.id);
        return taskData?.assignee?.fullName || '未分配';
      },
    },
    {
      title: '计划完成时间',
      dataIndex: 'task',
      key: 'endDate',
      width: 120,
      render: (task: any) => {
        if (!task.endDate) return '-';
        return dayjs(task.endDate).format('MM-DD');
      },
      sorter: (a: ProgressRecordWithDetails, b: ProgressRecordWithDetails) => 
        dayjs(a.task.endDate).unix() - dayjs(b.task.endDate).unix(),
    },
    {
      title: '当前进度',
      dataIndex: 'newProgress',
      key: 'progress',
      width: 100,
      render: (progress: number) => (
        <Tag color={progress === 100 ? 'green' : progress > 0 ? 'blue' : 'default'}>
          {progress}%
        </Tag>
      ),
    },
    {
      title: '是否延期',
      dataIndex: 'isDelayed',
      key: 'isDelayed',
      width: 100,
      render: (text: any, record: ProgressRecordWithDetails) => {
        const isDelayed = record.task.endDate && dayjs().isAfter(dayjs(record.task.endDate)) && record.newProgress < 100;
        return (
          <Tag color={isDelayed ? 'red' : 'green'}>
            {isDelayed ? '延期' : '正常'}
          </Tag>
        );
      },
    },
    {
      title: '进度详情',
      dataIndex: 'description',
      key: 'description',
      width: 200,
      ellipsis: true,
      render: (text: string) => (
        <Tooltip title={text}>
          <span>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '风险',
      dataIndex: 'risk',
      key: 'risk',
      width: 100,
      render: (text: any, record: ProgressRecordWithDetails) => {
        const riskLevel = getRiskLevel(record);
        return (
          <Tag color={riskLevel.color}>
            {riskLevel.text}
          </Tag>
        );
      },
    },
    {
      title: '更新时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date: string) => dayjs(date).format('MM-DD HH:mm'),
      sorter: (a: ProgressRecordWithDetails, b: ProgressRecordWithDetails) => 
        dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
    },
  ];

  // 评估风险等级
  const getRiskLevel = (record: ProgressRecordWithDetails) => {
    const isDelayed = record.task.endDate && dayjs().isAfter(dayjs(record.task.endDate)) && record.newProgress < 100;
    const progressIncrease = record.newProgress - record.oldProgress;
    const isLowProgress = record.newProgress < 30;
    const isHighPriority = record.task.priority === 'HIGH' || record.task.priority === 'URGENT';
    
    if (isDelayed && isHighPriority) {
      return { color: 'red', text: '高风险' };
    } else if (isDelayed || (isLowProgress && isHighPriority)) {
      return { color: 'orange', text: '中风险' };
    } else if (progressIncrease < 0) {
      return { color: 'yellow', text: '低风险' };
    } else {
      return { color: 'green', text: '无风险' };
    }
  };

  // 历史记录表格列
  const historyColumns = [
    {
      title: '日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date: string) => dayjs(date).format('MM-DD HH:mm'),
      sorter: (a: ProgressRecordWithDetails, b: ProgressRecordWithDetails) => 
        dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
    },
    {
      title: '任务',
      dataIndex: 'task',
      key: 'task',
      render: (task: any) => task.name,
    },
    {
      title: '进度变化',
      dataIndex: 'progress',
      key: 'progress',
      width: 120,
      render: (text: any, record: ProgressRecordWithDetails) => (
        <Tag color={getProgressChangeColor(record.oldProgress, record.newProgress)}>
          {getProgressChangeIcon(record.oldProgress, record.newProgress)} {record.oldProgress}% → {record.newProgress}%
        </Tag>
      ),
    },
    {
      title: '更新人',
      dataIndex: 'user',
      key: 'user',
      width: 100,
      render: (user: any) => user.fullName,
    },
    {
      title: '详情',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
  ];

  // 任务列表表格列
  const taskColumns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '当前进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 100,
      render: (progress: number) => (
        <Tag color={progress === 100 ? 'green' : progress > 0 ? 'blue' : 'default'}>
          {progress}%
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          TODO: { color: 'default', text: '待办' },
          IN_PROGRESS: { color: 'processing', text: '进行中' },
          COMPLETED: { color: 'success', text: '已完成' },
          BLOCKED: { color: 'error', text: '阻塞' },
        };
        const config = statusMap[status] || { color: 'default', text: status };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (text: any, record: Task) => (
        <Button 
          type="link" 
          icon={<EditOutlined />}
          onClick={() => openUpdateModal(record)}
        >
          更新进度
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="周报报表" key="weekly" icon={<FileTextOutlined />}>
            <div style={{ marginBottom: '16px' }}>
              {/* 项目选择和导出功能 */}
              <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
                <Row gutter={16} align="middle">
                  <Col span={18}>
                    <div style={{ marginBottom: '8px' }}>
                      <Text strong>选择项目：</Text>
                    </div>
                    <Checkbox.Group
                      value={selectedProjects}
                      onChange={setSelectedProjects}
                      style={{ width: '100%' }}
                    >
                      <Row gutter={[8, 8]}>
                        {projects.map(project => (
                          <Col key={project.id} span={8}>
                            <Checkbox value={project.id}>
                              {project.name}
                            </Checkbox>
                          </Col>
                        ))}
                      </Row>
                    </Checkbox.Group>
                  </Col>
                  <Col span={6} style={{ textAlign: 'right' }}>
                    <Button
                      type="primary"
                      icon={<DownloadOutlined />}
                      onClick={exportWeeklyReport}
                      disabled={selectedProjects.length === 0}
                    >
                      导出周报
                    </Button>
                  </Col>
                </Row>
              </div>

              {/* 统计概览 */}
              <Row gutter={16}>
                <Col span={3}>
                  <Statistic 
                    title="总任务数" 
                    value={getWeeklyStats().totalTasks}
                    valueStyle={{ color: '#722ed1' }}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="参与人数" 
                    value={getWeeklyStats().userCount}
                    prefix={<UserOutlined />}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="完成任务数" 
                    value={getWeeklyStats().completedTasks}
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="进行中任务数" 
                    value={getWeeklyStats().inProgressTasks}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="已延期任务数" 
                    value={getWeeklyStats().delayedTasks}
                    valueStyle={{ color: '#ff4d4f' }}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="任务进度未更新数" 
                    value={getWeeklyStats().notUpdatedTasks}
                    valueStyle={{ color: '#faad14' }}
                  />
                </Col>
                <Col span={3}>
                  <Statistic 
                    title="本周更新次数" 
                    value={weeklyRecords.length} 
                    prefix={<BarChartOutlined />}
                  />
                </Col>
              </Row>
            </div>
            
            {weeklyRecords.filter(record => selectedProjects.includes(record.task.projectId)).length === 0 ? (
              <Empty description="所选项目本周暂无进度更新" />
            ) : (
              <Table
                dataSource={weeklyRecords.filter(record => selectedProjects.includes(record.task.projectId))}
                columns={weeklyColumns}
                rowKey="id"
                pagination={{ pageSize: 20 }}
                size="small"
                scroll={{ x: 1200 }}
                summary={() => (
                  <Table.Summary>
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={2}>
                        <Text strong>总计</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={2}>
                        <Text strong>{getWeeklyStats().totalTasks} 个任务</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={3}>
                        <Text strong>{getWeeklyStats().userCount} 人参与</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={4}>
                        <Text strong>{getWeeklyStats().completedTasks} 个完成</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={5}>
                        <Text strong>{getWeeklyStats().inProgressTasks} 个进行中</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={6}>
                        <Text strong>{getWeeklyStats().delayedTasks} 个延期</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={7}>
                        <Text strong>{getWeeklyStats().notUpdatedTasks} 个未更新</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={8}>
                        <Text strong>{weeklyRecords.filter(record => selectedProjects.includes(record.task.projectId)).length} 次更新</Text>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
              />
            )}
          </TabPane>
          
          <TabPane tab="历史记录" key="history" icon={<BarChartOutlined />}>
            {allRecords.length === 0 ? (
              <Empty description="暂无历史记录" />
            ) : (
              <Table
                dataSource={allRecords}
                columns={historyColumns}
                rowKey="id"
                pagination={{ pageSize: 20 }}
                size="small"
              />
            )}
          </TabPane>
          
          <TabPane tab="任务管理" key="tasks" icon={<EditOutlined />}>
            <div style={{ marginBottom: '16px' }}>
              {/* 权限提示 */}
              <Card size="small" style={{ marginBottom: '16px', backgroundColor: '#f6ffed', border: '1px solid #b7eb8f' }}>
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                  <Text strong style={{ color: '#52c41a' }}>
                    📋 任务查看权限说明
                  </Text>
                  {isUserAdmin ? (
                    <Text type="secondary">🔑 管理员：可以查看所有任务</Text>
                  ) : isUserPM || isUserDevManager || isUserPL ? (
                    <Text type="secondary">👥 PM/PL：可以查看所负责项目的所有任务</Text>
                  ) : isUserDeveloper ? (
                    <Text type="secondary">👨‍💻 开发人员：只能更新分配给自己的任务</Text>
                  ) : (
                    <Text type="secondary">👤 普通用户：只能更新分配给自己的任务</Text>
                  )}
                </Space>
              </Card>
              
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={() => {
                  // 这里可以添加批量更新功能
                  message.info('批量更新功能开发中...');
                }}
              >
                批量更新进度
              </Button>
            </div>
            
            <Table
              dataSource={tasks}
              columns={taskColumns}
              rowKey="id"
              pagination={{ pageSize: 20 }}
              size="small"
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* 更新进度模态框 */}
      <Modal
        title={`更新进度 - ${selectedTask?.name}`}
        open={updateModalVisible}
        onOk={handleUpdateProgress}
        onCancel={() => {
          setUpdateModalVisible(false);
          form.resetFields();
          setSelectedTask(null);
        }}
        okText="更新"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="taskName"
            label="任务名称"
          >
            <Input disabled />
          </Form.Item>
          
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

export default ProgressManagementPage;
