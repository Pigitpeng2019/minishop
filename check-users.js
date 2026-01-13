const db = require('./src/config/database');

async function checkUsers() {
  try {
    console.log('查询所有用户...\n');
    const [users] = await db.query('SELECT id, openid, nickname, phone, points FROM users ORDER BY id DESC LIMIT 10');

    console.log('最近的用户记录:');
    users.forEach(user => {
      console.log(`ID: ${user.id}, OpenID: ${user.openid.substring(0, 30)}..., 昵称: ${user.nickname}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('查询失败:', err);
    process.exit(1);
  }
}

checkUsers();
