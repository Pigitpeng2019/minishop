#!/usr/bin/env node

/**
 * 快速重启后端服务
 * 适用于只需要重启后端的场景
 */

const { execSync, spawn } = require('child_process');
const path = require('path');

console.log('\n🔄 快速重启后端服务...\n');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

// 杀死后端进程
try {
  const pids = execSync('pgrep -f "node.*src/index.js" || true', { encoding: 'utf-8' }).trim();
  if (pids) {
    log(`✅ 已停止后端进程: ${pids}`, colors.green);
    execSync(`pkill -f "node.*src/index.js"`, { stdio: 'ignore' });
  }
} catch (e) {
  log('ℹ️ 后端服务未运行', colors.blue);
}

// 启动后端
log('🚀 启动后端服务...\n', colors.yellow);

const backendProcess = spawn('node', ['src/index.js'], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: false
});

backendProcess.on('error', (error) => {
  log(`❌ 启动失败: ${error.message}`, colors.red);
  process.exit(1);
});

backendProcess.on('exit', (code) => {
  log(`\n后端服务已停止 (退出码: ${code})`, colors.yellow);
  process.exit(code);
});

// Ctrl+C 处理
process.on('SIGINT', () => {
  log('\n\n正在停止后端服务...', colors.yellow);
  backendProcess.kill();
});
