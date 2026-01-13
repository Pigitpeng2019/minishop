const Koa = require('koa');
const cors = require('koa-cors');
const bodyParser = require('koa-bodyparser');
const config = require('dotenv').config();
const path = require('path');

const routes = require('./routes');
const serve = require('koa-static');
const authController = require('./controllers/auth');

const app = new Koa();

// 中间件
app.use(cors());
app.use(bodyParser({
  jsonLimit: '10mb',
  formLimit: '10mb',
  textLimit: '10mb'
}));

// 错误处理中间件
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    console.error('Server Error:', err);
    ctx.status = err.status || 500;
    ctx.body = {
      code: -1,
      message: err.message || '服务器内部错误',
      data: null
    };
  }
});

// 日志中间件
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  console.log(`${ctx.method} ${ctx.url} - ${ctx.status} - ${ms}ms`);
});

// 路由
// 根路由，返回简单的服务信息
app.use(async (ctx, next) => {
  if (ctx.method === 'GET' && (ctx.path === '/' || ctx.path === '')) {
    ctx.body = { message: 'Minishop API is running', docs: '/api' };
    return;
  }
  await next();
});

// 静态文件服务：提供 public 目录下的图片等静态资源
// public 目录位于项目根下的 public
const staticRoot = path.resolve(__dirname, '../public');
console.log('🔎 静态资源根目录:', staticRoot);
app.use(serve(staticRoot));

// 调试接口：查看服务器解析到的静态根路径
app.use(async (ctx, next) => {
  if (ctx.method === 'GET' && ctx.path === '/__static_root') {
    ctx.body = { staticRoot };
    return;
  }
  await next();
});
app.use(routes.routes());
app.use(routes.allowedMethods());

// 获取本机IP地址
function getLocalIP() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // 跳过内部（即127.0.0.1）和非IPv4地址
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  const localIP = getLocalIP();
  
  console.log(`\n🚀 服务已启动`);
  console.log(`📍 本地地址: http://localhost:${PORT}`);
  console.log(`📍 网络地址: http://${localIP}:${PORT}`);
  console.log(`⏰ 时间: ${new Date().toLocaleString()}`);
  console.log(`\n📱 小程序配置: 请在 miniprogram/app.js 中设置`);
  console.log(`   serverUrl: 'http://${localIP}:${PORT}/api'\n`);
  
  // 确保admin用户存在
  try {
    // 通过创建一个临时ctx对象来调用ensureAdminUser
    // 由于ensureAdminUser不需要ctx，我们可以直接调用内部逻辑
    // 但更好的方式是导出ensureAdminUser函数
    await authController.ensureAdminUser();
  } catch (err) {
    console.error('初始化admin用户失败:', err);
  }
});

module.exports = app;
