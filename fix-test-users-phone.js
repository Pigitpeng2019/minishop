const db = require('./src/config/database');

async function fixTestUsersPhone() {
  try {
    console.log('=== 开始为测试用户添加手机号 ===\n');

    // 测试用户列表
    const testUsers = [
      { username: 'user001', phone: '13800138001', nickname: '张三' },
      { username: 'user002', phone: '13800138002', nickname: '李四' },
      { username: 'user003', phone: '13800138003', nickname: '王五' },
      { username: 'user004', phone: '13800138004', nickname: '赵六' },
      { username: 'user005', phone: '13800138005', nickname: '孙七' }
    ];

    for (const user of testUsers) {
      // 查询用户是否存在
      const [users] = await db.query(
        'SELECT id, username, phone FROM users WHERE username = ?',
        [user.username]
      );

      if (users.length === 0) {
        console.log(`⚠️ 用户不存在: ${user.username}`);
        continue;
      }

      const existingUser = users[0];

      // 更新手机号
      await db.query(
        'UPDATE users SET phone = ? WHERE username = ?',
        [user.phone, user.username]
      );

      console.log(`✅ ${user.username} (${existingUser.nickname || user.nickname})`);
      console.log(`   用户ID: ${existingUser.id}`);
      console.log(`   手机号: ${user.phone}`);
      console.log('');
    }

    console.log('=== 手机号添加完成 ===\n');
    console.log('测试账号信息：');
    for (const user of testUsers) {
      console.log(`  ${user.nickname}: 用户名=${user.username}, 密码=admin123, 手机号=${user.phone}`);
    }
    console.log('');
    console.log('现在可以使用忘记密码功能测试了！');

    process.exit(0);
  } catch (err) {
    console.error('❌ 操作失败:', err.message);
    process.exit(1);
  }
}

fixTestUsersPhone();
