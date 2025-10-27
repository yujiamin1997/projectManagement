// 甘特图组件
import React, { useState, useEffect, useRef } from 'react';
import { Card, Spin, message, Typography } from 'antd';
import { projectService, GanttData } from '../services/projectService';
import { Project, Task } from '../types';
import dayjs from 'dayjs';
import minMax from 'dayjs/plugin/minMax'
dayjs.extend(minMax)

const { Title } = Typography;

interface GanttChartProps {
  projectId: number;
}

const GanttChart: React.FC<GanttChartProps> = ({ projectId }) => {
  const [loading, setLoading] = useState(true);
  const [ganttData, setGanttData] = useState<GanttData | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    loadGanttData();
  }, [projectId]);

  const loadGanttData = async () => {
    try {
      setLoading(true);
      const data = await projectService.getGanttData(projectId);
      // 如果后端返回的数据是数组，取第一个元素，否则直接设置
      if (Array.isArray(data)) {
        setGanttData(data[0] ?? null);
      } else {
        setGanttData(data);
      }
    } catch (error) {
      message.error('加载甘特图数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ganttData && canvasRef.current) {
      drawGanttChart();
    }
  }, [ganttData]);

  // 自动滚动到当前日期
  useEffect(() => {
    if (ganttData && canvasRef.current) {
      const canvas = canvasRef.current;
      const container = canvas.parentElement;
      if (container) {
        // 计算当前日期在画布中的位置
        const allDates = ganttData.tasks
          .map(task => [task.startDate, task.endDate])
          .flat()
          .filter(date => date)
          .map(date => dayjs(date));

        if (ganttData.project.startDate) {
          allDates.push(dayjs(ganttData.project.startDate));
        }
        if (ganttData.project.endDate) {
          allDates.push(dayjs(ganttData.project.endDate));
        }

        if (allDates.length > 0) {
          const minDate = dayjs.min(allDates);
          const maxDate = dayjs.max(allDates);
          const currentDate = dayjs();
          
          if (minDate && maxDate) {
            const displayMinDate = dayjs.min([minDate, currentDate]) || minDate;
            const displayMaxDate = dayjs.max([maxDate, currentDate]) || maxDate;
            const totalDays = displayMaxDate.diff(displayMinDate, 'day') + 1;
            let currentDay = currentDate.diff(displayMinDate, 'day');
            currentDay = Math.max(0, currentDay - 2)
            console.log(currentDay, totalDays);
            if (currentDay >= 0 && currentDay <= totalDays) {
              const leftMargin = 150;
              const rightMargin = 50;
              const chartWidth = canvas.width - leftMargin - rightMargin;
              const currentX = leftMargin + (currentDay * chartWidth) / totalDays;
              
              // 滚动到当前日期位置
              setTimeout(() => {
                container.scrollLeft = Math.max(0, currentX - container.clientWidth / 2);
              }, 100);
            }
          }
        }
      }
    }
  }, [ganttData]);

  const drawGanttChart = () => {
    const canvas = canvasRef.current;
    if (!canvas || !ganttData) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 设置画布尺寸
    const containerWidth = canvas.parentElement?.clientWidth || 800;
    const containerHeight = Math.max(400, ganttData.tasks.length * 40 + 100);
    canvas.width = containerWidth;
    canvas.height = containerHeight;

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 设置字体
    ctx.font = '12px Arial';
    ctx.fillStyle = '#333';

    // 计算时间范围
    const allDates = ganttData.tasks
      .map(task => [task.startDate, task.endDate])
      .flat()
      .filter(date => date)
      .map(date => dayjs(date));

    // 添加项目开始和结束日期
    if (ganttData.project.startDate) {
      allDates.push(dayjs(ganttData.project.startDate));
    }
    if (ganttData.project.endDate) {
      allDates.push(dayjs(ganttData.project.endDate));
    }

    if (allDates.length === 0) {
      ctx.fillText('暂无任务数据', 20, 50);
      return;
    }
    
    const minDate = dayjs.min(allDates);
    const maxDate = dayjs.max(allDates);

    if (!minDate || !maxDate) {
      ctx.fillText('任务日期范围无效', 20, 50);
      return;
    }

    // 获取当前日期
    const currentDate = dayjs();
    
    // 确保当前日期在显示范围内，并扩展显示范围以确保当天可见
    const displayMinDate = dayjs.min([minDate, currentDate.subtract(7, 'day')]) || minDate;
    const displayMaxDate = dayjs.max([maxDate, currentDate.add(7, 'day')]) || maxDate;
    const totalDays = displayMaxDate.diff(displayMinDate, 'day') + 1;

    // 绘制时间轴
    const timeAxisHeight = 30;
    const taskRowHeight = 35;
    const leftMargin = 150;
    const rightMargin = 50;
    const chartWidth = canvas.width - leftMargin - rightMargin;
    const chartHeight = canvas.height - timeAxisHeight - 20;

    // 绘制背景
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(leftMargin, timeAxisHeight, chartWidth, chartHeight);

    // 绘制网格线
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;

    // 垂直网格线（按周）
    const weeks = Math.ceil(totalDays / 7);
    for (let i = 0; i <= weeks; i++) {
      const x = leftMargin + (i * chartWidth) / weeks;
      ctx.beginPath();
      ctx.moveTo(x, timeAxisHeight);
      ctx.lineTo(x, canvas.height - 20);
      ctx.stroke();
    }

    // 水平网格线
    ganttData.tasks.forEach((_, index) => {
      const y = timeAxisHeight + (index + 1) * taskRowHeight;
      ctx.beginPath();
      ctx.moveTo(leftMargin, y);
      ctx.lineTo(canvas.width - rightMargin, y);
      ctx.stroke();
    });

    // 绘制时间标签（按天显示，突出当前日期）
    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    
    // 计算每天的位置
    const daysToShow = Math.min(totalDays, 30); // 最多显示30天
    const dayStep = Math.max(1, Math.ceil(totalDays / daysToShow));
    
    for (let i = 0; i <= totalDays; i += dayStep) {
      const date = displayMinDate.add(i, 'day');
      const x = leftMargin + (i * chartWidth) / totalDays;
      
      // 如果是当前日期，使用特殊样式
      if (date.isSame(currentDate, 'day')) {
        ctx.fillStyle = '#ff4d4f';
        ctx.font = 'bold 11px Arial';
      } else {
        ctx.fillStyle = '#666';
        ctx.font = '10px Arial';
      }
      
      ctx.fillText(date.format('MM-DD'), x + 2, timeAxisHeight - 5);
    }

    // 绘制当前日期线
    const currentDay = currentDate.diff(displayMinDate, 'day');
    if (currentDay >= 0 && currentDay <= totalDays) {
      const currentX = leftMargin + (currentDay * chartWidth) / totalDays;
      
      // 绘制当前日期背景区域（突出显示）
      ctx.fillStyle = 'rgba(255, 77, 79, 0.1)';
      ctx.fillRect(currentX - 2, timeAxisHeight, 4, canvas.height - timeAxisHeight - 20);
      
      // 绘制当前日期粗竖线
      ctx.strokeStyle = '#ff4d4f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(currentX, timeAxisHeight);
      ctx.lineTo(currentX, canvas.height - 20);
      ctx.stroke();
      
      // 绘制当前日期标签背景
      ctx.fillStyle = '#ff4d4f';
      ctx.fillRect(currentX - 15, timeAxisHeight - 20, 30, 16);
      
      // 绘制当前日期标签文字
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(currentDate.format('MM/DD'), currentX, timeAxisHeight - 8);
      ctx.textAlign = 'left';
      
      // 在时间轴上标记当前日期（如果还没有标记的话）
      // 这个标记已经在上面绘制了，这里不需要重复
    }

    // 绘制任务名称
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    ganttData.tasks.forEach((task, index) => {
      const y = timeAxisHeight + (index + 0.7) * taskRowHeight;
      ctx.fillText(task.name, leftMargin - 10, y);
    });

    // 绘制任务条
    ctx.textAlign = 'left';
    ganttData.tasks.forEach((task, index) => {
      if (!task.startDate || !task.endDate) return;

      const startDay = dayjs(task.startDate).diff(displayMinDate, 'day');
      const endDay = dayjs(task.endDate).diff(displayMinDate, 'day');
      const duration = endDay - startDay + 1;

      const x = leftMargin + (startDay * chartWidth) / totalDays;
      const width = (duration * chartWidth) / totalDays;
      const y = timeAxisHeight + (index + 0.2) * taskRowHeight;
      const height = taskRowHeight * 0.6;

      // 检查是否延期
      const isDelayed = currentDate.isAfter(dayjs(task.endDate)) && task.status !== 'COMPLETED';
      const isProjectDelayed = ganttData.project.endDate && 
        currentDate.isAfter(dayjs(ganttData.project.endDate)) && 
        ganttData.project.status !== 'COMPLETED';

      // 任务条背景颜色（延期任务使用特殊颜色）
      const statusColors: Record<string, string> = {
        TODO: isDelayed ? '#ff7875' : '#d9d9d9',
        IN_PROGRESS: isDelayed ? '#ff7875' : '#1890ff',
        COMPLETED: '#52c41a',
        BLOCKED: '#ff4d4f',
      };

      ctx.fillStyle = statusColors[task.status] || '#d9d9d9';
      ctx.fillRect(x, y, width, height);

      // 进度条
      if (task.progress > 0) {
        const progressWidth = (width * task.progress) / 100;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x, y, progressWidth, height);
        
        // 如果延期，在进度条上标记延期部分
        if (isDelayed) {
          const currentDayInTask = currentDate.diff(dayjs(task.startDate), 'day');
          if (currentDayInTask > 0) {
            const delayStartX = x + Math.min(currentDayInTask * width / duration, progressWidth);
            const delayWidth = Math.max(0, progressWidth - delayStartX + x);
            ctx.fillStyle = 'rgba(255, 77, 79, 0.5)';
            ctx.fillRect(delayStartX, y, delayWidth, height);
          }
        }
      }

      // 任务条边框（延期任务使用红色边框）
      ctx.strokeStyle = isDelayed ? '#ff4d4f' : '#999';
      ctx.lineWidth = isDelayed ? 2 : 1;
      ctx.strokeRect(x, y, width, height);

      // 任务名称（在任务条上）
      if (width > 50) {
        ctx.fillStyle = '#fff';
        ctx.font = '10px Arial';
        ctx.fillText(task.name, x + 5, y + height / 2 + 3);
      }
    });

    // 绘制图例
    const legendY = canvas.height - 15;
    const legendItems = [
      { color: '#d9d9d9', label: '待办' },
      { color: '#1890ff', label: '进行中' },
      { color: '#52c41a', label: '已完成' },
      { color: '#ff4d4f', label: '阻塞' },
      { color: '#ff7875', label: '延期' },
    ];

    let legendX = leftMargin;
    legendItems.forEach(item => {
      ctx.fillStyle = item.color;
      ctx.fillRect(legendX, legendY - 10, 12, 8);
      ctx.fillStyle = '#333';
      ctx.font = '10px Arial';
      ctx.fillText(item.label, legendX + 15, legendY - 2);
      legendX += 80;
    });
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

  if (!ganttData) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Title level={4}>暂无数据</Title>
        </div>
      </Card>
    );
  }

  return (
    <Card title={`${ganttData.project.name} - 甘特图`}>
      <div style={{ overflow: 'auto', maxHeight: '600px' }}>
        <canvas
          ref={canvasRef}
          style={{
            border: '1px solid #e0e0e0',
            borderRadius: '4px',
            display: 'block',
            margin: '0 auto',
          }}
        />
      </div>
    </Card>
  );
};

export default GanttChart;

