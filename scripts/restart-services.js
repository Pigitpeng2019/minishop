#!/usr/bin/env node

/**
 * 重启前后端服务脚本
 * 功能：
 * 1. 杀死所有相关进程
 * 2. 启动后端服务
 * 3. 启动管理后台
 */

const { execSync, spawn } = require('child_process');
const path = require('path');

console.log('\n🔄 开始重启所有服务...\n');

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

// 杀死所有相关进程
function killProcesses() {
  log('📌 步骤 1: 停止所有服务...', colors.yellow);

  try {
    // 杀死后端服务进程
    try {
      const pids = execSync('pgrep -f "node.*src/index.js" || true', { encoding: 'utf-8' }).trim();
      if (pids) {
        log(`  ✅ 已停止后端服务进程: ${pids}`, colors.green);
        execSync(`pkill -f "node.*src/index.js" || true`, { stdio: 'ignore' });
      } else {
        log('  ℹ️  后端服务未运行', colors.blue);
      }
    } catch (e) {
      log('  ℹ️  后端服务未运行', colors.blue);
    }

    // 杀死管理后台进程
    try {
      const pids = execSync('pgrep -f "vite.*admin" || true', { encoding: 'utf-8' }).trim();
      if (pids) {
        log(`  ✅ 已停止管理后台进程: ${pids}`, colors.green);
        execSync(`pkill -f "vite.*admin" || true`, { stdio: 'ignore' });
      } else {
        log('  ℹ️  管理后台未运行', colors.blue);
      }
    } catch (e) {
      log('  ℹ️  管理后台未运行', colors.blue);
    }

    // 等待进程完全停止
    log('  ⏳ 等待进程停止...', colors.blue);
    execSync('sleep 2', { stdio: 'ignore' });

    log('  ✅ 所有服务已停止\n', colors.green);
  } catch (error) {
    log(`  ⚠️  停止服务时出现警告: ${error.message}\n`, colors.yellow);
  }
}

// 启动后端服务
function startBackend() {
  log('📌 步骤 2: 启动后端服务...', colors.yellow);

  const backendProcess = spawn('node', ['src/index.js'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true
  });

  backendProcess.stdout.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      log(`  [后端] ${output}`, colors.blue);
    }
  });

  backendProcess.stderr.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      log(`  [后端错误] ${output}`, colors.red);
    }
  });

  backendProcess.on('error', (error) => {
    log(`  ❌ 后端服务启动失败: ${error.message}`, colors.red);
  });

  backendProcess.on('exit', (code) => {
    if (code !== 0) {
      log(`  ❌ 后端服务异常退出，退出码: ${code}`, colors.red);
    }
  });

  // 等待后端启动
  setTimeout(() => {
    log('  ✅ 后端服务已启动: http://localhost:3000\n', colors.green);
  }, 2000);

  return backendProcess;
}

// 启动管理后台
function startAdmin() {
  log('📌 步骤 3: 启动管理后台...', colors.yellow);

  const adminProcess = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, '..', 'admin'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true
  });

  adminProcess.stdout.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      log(`  [管理后台] ${output}`, colors.blue);
    }
  });

  adminProcess.stderr.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      log(`  [管理后台错误] ${output}`, colors.red);
    }
  });

  adminProcess.on('error', (error) => {
    log(`  ❌ 管理后台启动失败: ${error.message}`, colors.red);
  });

  adminProcess.on('exit', (code) => {
    if (code !== 0) {
      log(`  ❌ 管理后台异常退出，退出码: ${code}`, colors.red);
    }
  });

  // 等待管理后台启动
  setTimeout(() => {
    log('  ✅ 管理后台已启动: http://localhost:5173\n', colors.green);
  }, 3000);

  return adminProcess;
}

// 主函数
async function main() {
  try {
    // 停止所有服务
    killProcesses();

    // 启动后端
    const backend = startBackend();

    // 等待后端完全启动后再启动管理后台
    setTimeout(() => {
      startAdmin();
    }, 3000);

    log('📌 步骤 4: 等待服务初始化...\n', colors.yellow);

    setTimeout(() => {
      log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', colors.green);
      log('  🎉 所有服务启动完成！', colors.green);
      log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', colors.green);
      log('  📌 后端 API:  http://localhost:3000', colors.reset);
      log('  📌 管理后台:  http://localhost:5173', colors.reset);
      log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', colors.green);
      log('\n💡 提示: 按 Ctrl+C 停止所有服务\n', colors.yellow);
    }, 6000);

    // 处理退出信号
    const cleanup = () => {
      log('\n\n📌 正在停止所有服务...', colors.yellow);
      if (backend) backend.kill();
      if (admin) admin.kill();
      log('✅ 所有服务已停止', colors.green);
      process.exit(0);
    };

    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);

  } catch (error) {
    log(`\n❌ 启动失败: ${error.message}`, colors.red);
    process.exit(1);
  }
}

let backend;
let admin;

// 执行主函数
main();
