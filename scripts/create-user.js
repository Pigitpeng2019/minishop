const db = require('../src/config/database');
const crypto = require('crypto');

/**
 * 密码加密函数
 */
function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

/**
 * 创建新用户
 */
async function createUser(username, password, nickname) {
  try {
    // 检查用户是否已存在
    const [existing] = await db.query(
      'SELECT id, username FROM users WHERE username = ?',
      [username]
    );

    if (existing.length > 0) {
      console.log('❌ 用户已存在:', username);
      console.log('   用户ID:', existing[0].id);
      process.exit(1);
    }

    // 计算密码哈希
    const hashedPassword = hashPassword(password);

    // 插入新用户
    const [result] = await db.query(
      'INSERT INTO users (openid, username, password, nickname, points) VALUES (?, ?, ?, ?, ?)',
      [`test_openid_${username}`, username, hashedPassword, nickname, 0]
    );

    console.log('✅ 用户创建成功');
    console.log('   用户ID:', result.insertId);
    console.log('   用户名:', username);
    console.log('   昵称:', nickname);
    console.log('   密码:', password);
    console.log('   加密后:', hashedPassword);
    console.log('');
    console.log('使用以下信息登录:');
    console.log('  用户名:', username);
    console.log('  密码:', password);

    process.exit(0);
  } catch (err) {
    console.error('❌ 创建用户失败:', err.message);
    process.exit(1);
  }
}

// 获取命令行参数
const username = process.argv[2];
const password = process.argv[3];
const nickname = process.argv[4] || username;

if (!username || !password) {
  console.log('用法: node create-user.js <用户名> <密码> [昵称]');
  console.log('示例: node create-user.js newuser mypassword 新用户');
  console.log('');
  console.log('注意:');
  console.log('  - 用户名必须唯一');
  console.log('  - 密码长度建议至少8位');
  console.log('  - 昵称可选，默认与用户名相同');
  process.exit(1);
}

createUser(username, password, nickname);
