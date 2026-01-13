const db = require('../src/config/database');
const crypto = require('crypto');

/**
 * 密码加密函数
 */
function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

/**
 * 修改用户密码
 */
async function changePassword(username, newPassword) {
  try {
    // 计算新密码的哈希值
    const hashedPassword = hashPassword(newPassword);

    // 检查用户是否存在
    const [users] = await db.query(
      'SELECT id, username, nickname FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      console.log('❌ 用户不存在:', username);
      process.exit(1);
    }

    const user = users[0];

    // 更新密码
    const [result] = await db.query(
      'UPDATE users SET password = ? WHERE username = ?',
      [hashedPassword, username]
    );

    if (result.affectedRows === 0) {
      console.log('❌ 密码更新失败');
      process.exit(1);
    }

    console.log('✅ 密码修改成功');
    console.log('   用户ID:', user.id);
    console.log('   用户名:', user.username);
    console.log('   昵称:', user.nickname);
    console.log('   新密码:', newPassword);
    console.log('   加密后:', hashedPassword);

    process.exit(0);
  } catch (err) {
    console.error('❌ 修改密码失败:', err.message);
    process.exit(1);
  }
}

// 获取命令行参数
const username = process.argv[2];
const newPassword = process.argv[3];

if (!username || !newPassword) {
  console.log('用法: node change-password.js <用户名> <新密码>');
  console.log('示例: node change-password.js admin newpassword123');
  console.log('');
  console.log('常用用户名:');
  console.log('  admin        - 管理员');
  console.log('  user001      - 张三');
  console.log('  user002      - 李四');
  console.log('  user003      - 王五');
  process.exit(1);
}

changePassword(username, newPassword);
