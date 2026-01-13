const db = require('./src/config/database');
const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

async function showTestUsers() {
  try {
    const [users] = await db.query(
      'SELECT id, username, nickname FROM users WHERE username IS NOT NULL AND username != "" ORDER BY id'
    );

    console.log('\n========== 测试用户登录信息 ==========\n');

    users.forEach(user => {
      const [userWithPassword] = await db.query(
        'SELECT password FROM users WHERE id = ?',
        [user.id]
      );

      const password = userWithPassword[0]?.password;
      let loginPassword = '未设置';

      if (password && password.length === 32) {
        // 测试几个常见密码
        const testPasswords = ['admin123', '123456', 'password', 'user123'];
        for (const testPwd of testPasswords) {
          if (hashPassword(testPwd) === password) {
            loginPassword = testPwd;
            break;
          }
        }
      }

      console.log(`\n${user.nickname} (用户名: ${user.username})`);
      console.log(`  密码: ${loginPassword}`);
      console.log(`  用户ID: ${user.id}`);
    });

    console.log('\n======================================\n');
  } catch (err) {
    console.error('查询失败:', err);
  } finally {
    process.exit(0);
  }
}

showTestUsers();
