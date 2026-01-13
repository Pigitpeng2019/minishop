const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');

// JWT认证中间件
const auth = async (ctx, next) => {
  const authHeader = ctx.header.authorization;
  console.log('认证中间件 - Authorization头:', authHeader ? `${authHeader.substring(0, 20)}...` : '未提供');
  
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    console.log('❌ 认证失败: 未提供token');
    ctx.body = error('请先登录', 401);
    return;
  }

  console.log('验证token:', token.substring(0, 20) + '...');
  const decoded = verifyToken(token);
  if (!decoded) {
    console.log('❌ 认证失败: token无效或已过期');
    ctx.body = error('登录已过期，请重新登录', 401);
    return;
  }

  console.log('✅ 认证成功:', { userId: decoded.userId, openid: decoded.openid });
  ctx.state.user = decoded;
  await next();
};

module.exports = auth;
