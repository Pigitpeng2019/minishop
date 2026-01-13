const db = require('../config/database');
const { generateToken } = require('../utils/jwt');
const { success, error } = require('../utils/response');
const axios = require('axios');
const crypto = require('crypto');

// 密码加密
function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

// 检查并创建测试用户（仅在启动时执行一次）
let adminUserCreated = false;
exports.ensureAdminUser = async () => {
  if (adminUserCreated) return;

  try {
    const [users] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      ['admin']
    );

    if (users.length === 0) {
      console.log('创建 admin 测试用户...');
      const hashedPassword = hashPassword('admin123');
      await db.query(
        'INSERT INTO users (openid, username, password, nickname, points) VALUES (?, ?, ?, ?, ?)',
        ['test_openid_admin', 'admin', hashedPassword, '管理员', 100]
      );
      console.log('✅ admin 用户创建成功: admin / admin123');
    } else {
      console.log('✅ admin 用户已存在');
    }
    adminUserCreated = true;
  } catch (err) {
    console.error('创建 admin 用户失败:', err.message);
  }
}

// 用户注册
exports.register = async (ctx) => {
  const { username, password, nickname, phone } = ctx.request.body;

  console.log('注册请求:', { username, nickname, phone });

  // 验证必填字段
  if (!username || !password) {
    ctx.body = error('用户名和密码不能为空');
    return;
  }

  // 验证用户名格式（3-20位字母、数字、下划线）
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    ctx.body = error('用户名必须是3-20位字母、数字或下划线');
    return;
  }

  // 验证密码强度（至少6位）
  if (password.length < 6) {
    ctx.body = error('密码长度至少6位');
    return;
  }

  // 验证昵称（如果提供）
  if (nickname && nickname.length > 50) {
    ctx.body = error('昵称不能超过50个字符');
    return;
  }

  // 验证手机号（如果提供）
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
    ctx.body = error('手机号格式不正确');
    return;
  }

  try {
    // 检查用户名是否已存在
    const [existingUsers] = await db.query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (existingUsers.length > 0) {
      console.log('❌ 用户名已存在:', username);
      ctx.body = error('用户名已存在');
      return;
    }

    // 检查手机号是否已存在（如果提供了手机号）
    if (phone) {
      const [existingPhones] = await db.query(
        'SELECT id FROM users WHERE phone = ?',
        [phone]
      );

      if (existingPhones.length > 0) {
        console.log('❌ 手机号已被注册:', phone);
        ctx.body = error('该手机号已被注册');
        return;
      }
    }

    // 加密密码
    const hashedPassword = hashPassword(password);

    // 生成openid
    const openid = `registered_${username}_${Date.now()}`;

    // 插入新用户
    const [result] = await db.query(
      'INSERT INTO users (openid, username, password, nickname, phone, points) VALUES (?, ?, ?, ?, ?, ?)',
      [openid, username, hashedPassword, nickname || username, phone || null, 0]
    );

    console.log('✅ 用户注册成功:', { id: result.insertId, username });

    // 生成JWT token
    const token = generateToken({ userId: result.insertId, openid });

    ctx.body = success({
      token,
      user: {
        id: result.insertId,
        openid,
        username,
        nickname: nickname || username,
        phone,
        points: 0
      }
    }, '注册成功');
  } catch (err) {
    console.error('注册错误:', err);
    ctx.body = error('注册失败，请稍后重试');
  }
};

// 密码登录
exports.passwordLogin = async (ctx) => {
  const { username, password } = ctx.request.body;

  console.log('密码登录请求:', { username, password });

  if (!username || !password) {
    ctx.body = error('用户名和密码不能为空');
    return;
  }

  try {
    // 查询用户（通过 username 字段）
    const [users] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      console.log('❌ 用户不存在');
      ctx.body = error('用户名或密码错误');
      return;
    }

    const user = users[0];
    console.log('✅ 找到用户:', { id: user.id, username: user.username, nickname: user.nickname });
    console.log('用户密码字段:', user.password ? `已设置(${user.password.length}字符)` : '未设置');

    // 验证密码（使用与创建用户时相同的加密方式）
    const hashedPassword = hashPassword(password);
    console.log('密码验证详情:');
    console.log('  输入密码:', password);
    console.log('  加密后:', hashedPassword);
    console.log('  数据库存储:', user.password);
    console.log('  是否匹配:', user.password === hashedPassword);

    // 如果密码为空，自动设置密码（用于修复旧数据）
    if (!user.password || user.password === '') {
      console.log('⚠️ 用户密码为空，正在设置新密码...');
      await db.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, user.id]
      );
      console.log('✅ 密码已设置');
    } else if (user.password !== hashedPassword) {
      console.log('❌ 密码不匹配');
      ctx.body = error('用户名或密码错误');
      return;
    }

    console.log('✅ 密码验证成功');

    // 生成JWT token
    const token = generateToken({ userId: user.id, openid: user.openid });

    ctx.body = success({
      token,
      user: {
        id: user.id,
        openid: user.openid,
        nickname: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
        points: user.points
      }
    }, '登录成功');
  } catch (err) {
    console.error('密码登录错误:', err);
    ctx.body = error('登录失败，请稍后重试');
  }
};

// 微信登录
exports.login = async (ctx) => {
  const { code } = ctx.request.body;

  if (!code) {
    ctx.body = error('缺少code参数');
    return;
  }

  try {
    let openid;

    // 开发环境：使用测试openid
    if (process.env.NODE_ENV === 'development' || code === 'test') {
      // 开发模式：使用固定的测试openid，避免每次登录创建新用户
      openid = 'test_openid_dev_001';
      console.log('开发模式登录，使用测试openid:', openid);
    } else {
      // 生产环境：调用微信接口获取openid和session_key
      const wxResponse = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
        params: {
          appid: process.env.WECHAT_APPID,
          secret: process.env.WECHAT_SECRET,
          js_code: code,
          grant_type: 'authorization_code'
        }
      });

      openid = wxResponse.data.openid;

      if (!openid) {
        ctx.body = error('微信登录失败: ' + (wxResponse.data.errmsg || '未知错误'));
        return;
      }
    }

    // 查询或创建用户
    const [users] = await db.query(
      'SELECT * FROM users WHERE openid = ?',
      [openid]
    );

    let userId;
    if (users.length === 0) {
      // 创建新用户
      const [result] = await db.query(
        'INSERT INTO users (openid, points, nickname, avatar) VALUES (?, 0, ?, ?)',
        [openid, '测试用户', '']
      );
      userId = result.insertId;
    } else {
      userId = users[0].id;
    }

    // 生成JWT token
    const token = generateToken({ userId, openid });

    ctx.body = success({
      token,
      userId,
      openid
    }, '登录成功');
  } catch (err) {
    console.error('登录错误:', err);
    ctx.body = error('登录失败，请稍后重试');
  }
};

// 获取用户信息
exports.getUserInfo = async (ctx) => {
  const userId = ctx.state.user.userId;

  try {
    const [users] = await db.query(
      'SELECT id, openid, nickname, avatar, phone, points FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      ctx.body = error('用户不存在');
      return;
    }

    ctx.body = success(users[0]);
  } catch (err) {
    ctx.body = error('获取用户信息失败');
  }
};

// 更新用户信息
exports.updateUserInfo = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { nickname, avatar, phone } = ctx.request.body;

  try {
    await db.query(
      'UPDATE users SET nickname = ?, avatar = ?, phone = ? WHERE id = ?',
      [nickname, avatar, phone, userId]
    );

    ctx.body = success(null, '更新成功');
  } catch (err) {
    ctx.body = error('更新失败');
  }
};

// 重置密码（忘记密码功能）
exports.resetPassword = async (ctx) => {
  const { username, phone, newPassword } = ctx.request.body;

  console.log('密码重置请求:', { username, phone });

  if (!username || !phone || !newPassword) {
    ctx.body = error('用户名、手机号和新密码不能为空');
    return;
  }

  // 验证手机号格式
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    ctx.body = error('手机号格式不正确');
    return;
  }

  // 验证密码强度
  if (newPassword.length < 6) {
    ctx.body = error('密码长度至少6位');
    return;
  }

  try {
    // 查询用户（通过用户名和手机号）
    const [users] = await db.query(
      'SELECT * FROM users WHERE username = ? AND phone = ?',
      [username, phone]
    );

    if (users.length === 0) {
      console.log('❌ 用户不存在或手机号不匹配');
      ctx.body = error('用户不存在或手机号不正确');
      return;
    }

    const user = users[0];

    // 加密新密码
    const hashedPassword = hashPassword(newPassword);

    // 更新密码
    await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, user.id]
    );

    console.log('✅ 密码重置成功:', { id: user.id, username: user.username });

    ctx.body = success(null, '密码重置成功，请使用新密码登录');
  } catch (err) {
    console.error('密码重置错误:', err);
    ctx.body = error('密码重置失败，请稍后重试');
  }
};

// 修改密码（登录后修改）
exports.changePassword = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { oldPassword, newPassword } = ctx.request.body;

  console.log('修改密码请求:', { userId });

  if (!oldPassword || !newPassword) {
    ctx.body = error('旧密码和新密码不能为空');
    return;
  }

  // 验证新密码强度
  if (newPassword.length < 6) {
    ctx.body = error('新密码长度至少6位');
    return;
  }

  if (oldPassword === newPassword) {
    ctx.body = error('新密码不能与旧密码相同');
    return;
  }

  try {
    // 查询用户
    const [users] = await db.query(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      ctx.body = error('用户不存在');
      return;
    }

    const user = users[0];

    // 验证旧密码
    const hashedOldPassword = hashPassword(oldPassword);
    if (user.password !== hashedOldPassword) {
      console.log('❌ 旧密码不正确');
      ctx.body = error('旧密码不正确');
      return;
    }

    // 加密新密码
    const hashedNewPassword = hashPassword(newPassword);

    // 更新密码
    await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedNewPassword, userId]
    );

    console.log('✅ 密码修改成功:', { userId });

    ctx.body = success(null, '密码修改成功');
  } catch (err) {
    console.error('修改密码错误:', err);
    ctx.body = error('修改密码失败，请稍后重试');
  }
};
