#!/usr/bin/env node

// 日志查看器
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const logsDir = path.join(__dirname, 'logs');

// 颜色定义
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

// 获取日志文件列表
function getLogFiles() {
  if (!fs.existsSync(logsDir)) {
    console.log(`${colors.red}❌ 日志目录不存在: ${logsDir}${colors.reset}`);
    return [];
  }
  
  const files = fs.readdirSync(logsDir)
    .filter(file => file.endsWith('.log'))
    .map(file => ({
      name: file,
      path: path.join(logsDir, file),
      size: fs.statSync(path.join(logsDir, file)).size
    }));
    
  return files;
}

// 显示日志文件列表
function showLogFiles() {
  const files = getLogFiles();
  
  if (files.length === 0) {
    console.log(`${colors.yellow}⚠️  没有找到日志文件${colors.reset}`);
    return;
  }
  
  console.log(`\n${colors.cyan}📋 可用的日志文件:${colors.reset}`);
  files.forEach((file, index) => {
    const sizeKB = (file.size / 1024).toFixed(2);
    console.log(`${colors.white}${index + 1}.${colors.reset} ${file.name} (${sizeKB} KB)`);
  });
  console.log(`${colors.white}0.${colors.reset} 退出`);
}

// 实时查看日志
function tailLog(filePath, lines = 50) {
  if (!fs.existsSync(filePath)) {
    console.log(`${colors.red}❌ 日志文件不存在: ${filePath}${colors.reset}`);
    return;
  }
  
  const content = fs.readFileSync(filePath, 'utf8');
  const logLines = content.split('\n').filter(line => line.trim());
  
  console.log(`\n${colors.cyan}📄 显示最后 ${Math.min(lines, logLines.length)} 行日志:${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(80)}${colors.reset}`);
  
  const startIndex = Math.max(0, logLines.length - lines);
  logLines.slice(startIndex).forEach(line => {
    console.log(formatLogLine(line));
  });
  
  console.log(`${colors.yellow}${'='.repeat(80)}${colors.reset}`);
}

// 格式化日志行
function formatLogLine(line) {
  // 解析日志格式: [timestamp] LEVEL: message
  const match = line.match(/^\[([^\]]+)\] (\w+): (.+)$/);
  
  if (!match) {
    return line;
  }
  
  const [, timestamp, level, message] = match;
  
  let levelColor = colors.white;
  switch (level) {
    case 'ERROR':
      levelColor = colors.red;
      break;
    case 'WARN':
      levelColor = colors.yellow;
      break;
    case 'INFO':
      levelColor = colors.green;
      break;
    case 'DEBUG':
      levelColor = colors.blue;
      break;
  }
  
  return `${colors.cyan}[${timestamp}]${colors.reset} ${levelColor}${level}${colors.reset}: ${message}`;
}

// 搜索日志
function searchLogs(query, filePath = null) {
  const files = filePath ? [{ path: filePath }] : getLogFiles();
  
  console.log(`\n${colors.cyan}🔍 搜索: "${query}"${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(80)}${colors.reset}`);
  
  let found = false;
  
  files.forEach(file => {
    if (!fs.existsSync(file.path)) return;
    
    const content = fs.readFileSync(file.path, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (line.toLowerCase().includes(query.toLowerCase())) {
        console.log(`${colors.magenta}${path.basename(file.path)}:${index + 1}${colors.reset} ${formatLogLine(line)}`);
        found = true;
      }
    });
  });
  
  if (!found) {
    console.log(`${colors.yellow}⚠️  没有找到匹配的日志${colors.reset}`);
  }
  
  console.log(`${colors.yellow}${'='.repeat(80)}${colors.reset}`);
}

// 显示统计信息
function showStats() {
  const files = getLogFiles();
  
  console.log(`\n${colors.cyan}📊 日志统计信息:${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(50)}${colors.reset}`);
  
  let totalSize = 0;
  let totalLines = 0;
  
  files.forEach(file => {
    const sizeKB = (file.size / 1024).toFixed(2);
    totalSize += file.size;
    
    const content = fs.readFileSync(file.path, 'utf8');
    const lines = content.split('\n').filter(line => line.trim()).length;
    totalLines += lines;
    
    console.log(`${colors.white}${file.name}${colors.reset}: ${lines} 行, ${sizeKB} KB`);
  });
  
  console.log(`${colors.yellow}${'='.repeat(50)}${colors.reset}`);
  console.log(`${colors.white}总计:${colors.reset} ${totalLines} 行, ${(totalSize / 1024).toFixed(2)} KB`);
  console.log(`${colors.white}文件数:${colors.reset} ${files.length}`);
}

// 主菜单
function showMenu() {
  console.log(`\n${colors.bright}🔍 日志查看器${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(30)}${colors.reset}`);
  console.log(`${colors.white}1.${colors.reset} 查看日志文件列表`);
  console.log(`${colors.white}2.${colors.reset} 实时查看日志`);
  console.log(`${colors.white}3.${colors.reset} 搜索日志`);
  console.log(`${colors.white}4.${colors.reset} 显示统计信息`);
  console.log(`${colors.white}5.${colors.reset} 清空日志文件`);
  console.log(`${colors.white}0.${colors.reset} 退出`);
}

// 清空日志文件
function clearLogs() {
  const files = getLogFiles();
  
  if (files.length === 0) {
    console.log(`${colors.yellow}⚠️  没有找到日志文件${colors.reset}`);
    return;
  }
  
  console.log(`\n${colors.red}⚠️  警告: 这将清空所有日志文件!${colors.reset}`);
  console.log(`${colors.white}找到 ${files.length} 个日志文件:${colors.reset}`);
  files.forEach(file => {
    console.log(`  - ${file.name}`);
  });
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  rl.question(`\n${colors.yellow}确认清空? (y/N): ${colors.reset}`, (answer) => {
    if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
      files.forEach(file => {
        fs.writeFileSync(file.path, '');
        console.log(`${colors.green}✅ 已清空: ${file.name}${colors.reset}`);
      });
    } else {
      console.log(`${colors.yellow}❌ 操作已取消${colors.reset}`);
    }
    rl.close();
  });
}

// 主程序
function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    // 交互模式
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    function prompt() {
      showMenu();
      rl.question(`\n${colors.cyan}请选择操作 (0-5): ${colors.reset}`, (choice) => {
        switch (choice) {
          case '1':
            showLogFiles();
            break;
          case '2':
            const files = getLogFiles();
            if (files.length > 0) {
              rl.question(`\n${colors.cyan}输入文件编号 (1-${files.length}): ${colors.reset}`, (fileIndex) => {
                const index = parseInt(fileIndex) - 1;
                if (index >= 0 && index < files.length) {
                  tailLog(files[index].path);
                } else {
                  console.log(`${colors.red}❌ 无效的文件编号${colors.reset}`);
                }
                prompt();
              });
            } else {
              prompt();
            }
            break;
          case '3':
            rl.question(`\n${colors.cyan}输入搜索关键词: ${colors.reset}`, (query) => {
              if (query.trim()) {
                searchLogs(query.trim());
              }
              prompt();
            });
            break;
          case '4':
            showStats();
            break;
          case '5':
            clearLogs();
            setTimeout(prompt, 1000);
            break;
          case '0':
            console.log(`${colors.green}👋 再见!${colors.reset}`);
            rl.close();
            return;
          default:
            console.log(`${colors.red}❌ 无效的选择${colors.reset}`);
            prompt();
        }
      });
    }
    
    prompt();
  } else {
    // 命令行模式
    const command = args[0];
    
    switch (command) {
      case 'list':
        showLogFiles();
        break;
      case 'tail':
        const fileIndex = parseInt(args[1]) - 1;
        const files = getLogFiles();
        if (fileIndex >= 0 && fileIndex < files.length) {
          tailLog(files[fileIndex].path, parseInt(args[2]) || 50);
        } else {
          console.log(`${colors.red}❌ 无效的文件编号${colors.reset}`);
        }
        break;
      case 'search':
        if (args[1]) {
          searchLogs(args[1]);
        } else {
          console.log(`${colors.red}❌ 请提供搜索关键词${colors.reset}`);
        }
        break;
      case 'stats':
        showStats();
        break;
      case 'clear':
        clearLogs();
        break;
      default:
        console.log(`${colors.red}❌ 未知命令: ${command}${colors.reset}`);
        console.log(`${colors.white}用法:${colors.reset}`);
        console.log(`  node log-viewer.js list          # 列出日志文件`);
        console.log(`  node log-viewer.js tail <num>   # 查看指定日志文件`);
        console.log(`  node log-viewer.js search <key> # 搜索日志`);
        console.log(`  node log-viewer.js stats        # 显示统计信息`);
        console.log(`  node log-viewer.js clear        # 清空日志文件`);
    }
  }
}

// 启动程序
main();

