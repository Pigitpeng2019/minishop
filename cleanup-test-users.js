const db = require('./src/config/database');

async function cleanupTestUsers() {
  try {
    console.log('开始清理测试用户...');

    // 查询所有测试用户
    const [users] = await db.query(
      "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%'"
    );

    console.log('找到的测试用户:');
    users.forEach(user => {
      console.log(`  ID: ${user.id}, OpenID: ${user.openid}, 昵称: ${user.nickname}`);
    });

    // 删除除了 test_openid_dev_001 以外的所有测试用户
    const [result] = await db.query(
      "DELETE FROM users WHERE openid LIKE 'test_openid_%' AND openid != 'test_openid_dev_001'"
    );

    console.log(`删除了 ${result.affectedRows} 个测试用户`);

    // 重置保留的测试用户
    await db.query(
      "UPDATE users SET nickname = '测试用户', avatar = '', phone = NULL, points = 0 WHERE openid = 'test_openid_dev_001'"
    );

    console.log('已重置测试用户信息');

    // 显示剩余的测试用户
    const [remaining] = await db.query(
      "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%'"
    );

    console.log('\n剩余的测试用户:');
    remaining.forEach(user => {
      console.log(`  ID: ${user.id}, OpenID: ${user.openid}, 昵称: ${user.nickname}`);
    });

    console.log('\n清理完成！');
    process.exit(0);
  } catch (err) {
    console.error('清理失败:', err);
    process.exit(1);
  }
}

cleanupTestUsers();
