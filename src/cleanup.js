// 快速清理脚本 - 在后端服务运行后执行
const axios = require('axios');
const db = require('./config/database');

async function cleanupTestUsers() {
  try {
    console.log('=== 查询所有测试用户 ===');
    const [users] = await db.query(
      "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%' ORDER BY id"
    );

    console.log('找到测试用户:');
    users.forEach(user => {
      console.log(`  ID: ${user.id}, OpenID: ${user.openid}`);
    });

    if (users.length > 1) {
      console.log('\n=== 开始清理 ===');
      const [result] = await db.query(
        "DELETE FROM users WHERE openid LIKE 'test_openid_%' AND openid != 'test_openid_dev_001'"
      );
      console.log(`删除了 ${result.affectedRows} 个测试用户`);

      console.log('\n=== 重置保留用户 ===');
      await db.query(
        "UPDATE users SET nickname = '测试用户', avatar = '', phone = NULL, points = 0 WHERE openid = 'test_openid_dev_001'"
      );
      console.log('已重置测试用户信息');

      console.log('\n=== 验证结果 ===');
      const [remaining] = await db.query(
        "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%'"
      );
      console.log('剩余测试用户:');
      remaining.forEach(user => {
        console.log(`  ID: ${user.id}, OpenID: ${user.openid}, 昵称: ${user.nickname}`);
      });

      console.log('\n✅ 清理完成！');
    } else {
      console.log('\n用户已经清理过了，无需操作');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ 清理失败:', err.message);
    process.exit(1);
  }
}

cleanupTestUsers();
