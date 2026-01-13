// 加载环境变量
require('dotenv').config();

const db = require('./src/config/database');
const crypto = require('crypto');

// 密码加密函数（与 auth.js 中的一致）
function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

async function fixAdminUser() {
  try {
    console.log('开始检查和修复 admin 用户...\n');

    // 查询 admin 用户
    const [users] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      ['admin']
    );

    const hashedPassword = hashPassword('admin123');
    console.log('admin123 的加密密码:', hashedPassword);

    if (users.length === 0) {
      // 用户不存在，创建新用户
      console.log('admin 用户不存在，正在创建...');
      await db.query(
        'INSERT INTO users (openid, username, password, nickname, points) VALUES (?, ?, ?, ?, ?)',
        ['test_openid_admin', 'admin', hashedPassword, '管理员', 100]
      );
      console.log('✅ admin 用户创建成功');
    } else {
      // 用户存在，更新密码
      const user = users[0];
      console.log('找到 admin 用户:');
      console.log('  ID:', user.id);
      console.log('  用户名:', user.username);
      console.log('  当前密码hash:', user.password);
      console.log('  新密码hash:', hashedPassword);

      if (user.password !== hashedPassword) {
        console.log('\n密码不匹配，正在更新密码...');
        await db.query(
          'UPDATE users SET password = ? WHERE username = ?',
          [hashedPassword, 'admin']
        );
        console.log('✅ 密码已更新');
      } else {
        console.log('✅ 密码已正确，无需更新');
      }
    }

    // 验证用户
    const [verifyUsers] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      ['admin']
    );
    
    if (verifyUsers.length > 0) {
      const user = verifyUsers[0];
      console.log('\n验证结果:');
      console.log('  用户名:', user.username);
      console.log('  密码hash:', user.password);
      console.log('  预期hash:', hashedPassword);
      console.log('  匹配:', user.password === hashedPassword ? '✅ 是' : '❌ 否');
    }

    console.log('\n✅ 完成！现在可以使用 admin / admin123 登录');
  } catch (err) {
    console.error('❌ 错误:', err);
  } finally {
    process.exit(0);
  }
}

fixAdminUser();
