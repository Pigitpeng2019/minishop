const db = require('./src/config/database');

async function checkUsers() {
  try {
    const [users] = await db.query(
      `SELECT id, username, nickname, phone, openid, created_at
       FROM users
       ORDER BY id DESC
       LIMIT 20`
    );

    console.log('\n=== 最近20个用户 ===\n');
    console.log('ID\tUsername\t\tNickname\tPhone\t\tOpenID');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    users.forEach(user => {
      const username = user.username || '(空)';
      const nickname = user.nickname || '(空)';
      const phone = user.phone || '(空)';
      console.log(`${user.id}\t${username.substring(0, 15)}\t\t${nickname.substring(0, 15)}\t${phone}\t${user.openid.substring(0, 30)}...`);
    });

    console.log('\n=== 有username的用户 ===\n');
    const usersWithUsername = users.filter(u => u.username);
    if (usersWithUsername.length > 0) {
      usersWithUsername.forEach(user => {
        console.log(`ID: ${user.id}, Username: ${user.username}, Nickname: ${user.nickname}, Phone: ${user.phone}`);
      });
    } else {
      console.log('没有找到有username的用户');
    }

    process.exit(0);
  } catch (err) {
    console.error('查询失败:', err);
    process.exit(1);
  }
}

checkUsers();
