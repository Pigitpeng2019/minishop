const mysql = require('mysql2/promise');

async function addLoginFields() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'minishop'
    });

    console.log('✅ 数据库连接成功');

    // 检查字段是否已存在
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'minishop' AND TABLE_NAME = 'users'
    `);

    const columnNames = columns.map(col => col.COLUMN_NAME);
    console.log('当前字段:', columnNames);

    // 添加 username 字段
    if (!columnNames.includes('username')) {
      console.log('添加 username 字段...');
      await connection.query('ALTER TABLE users ADD COLUMN username VARCHAR(50) UNIQUE AFTER openid');
      console.log('✅ username 字段添加成功');
    } else {
      console.log('username 字段已存在');
    }

    // 添加 password 字段
    if (!columnNames.includes('password')) {
      console.log('添加 password 字段...');
      await connection.query('ALTER TABLE users ADD COLUMN password VARCHAR(255) AFTER username');
      console.log('✅ password 字段添加成功');
    } else {
      console.log('password 字段已存在');
    }

    // 插入或更新测试用户
    const crypto = require('crypto');
    const hashedPassword = crypto.createHash('md5').update('admin123minishop_salt').digest('hex');

    console.log('创建/更新测试用户 admin...');
    await connection.query(`
      INSERT INTO users (openid, username, password, nickname, points) 
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE password = ?
    `, ['test_openid_admin', 'admin', hashedPassword, '管理员', 100, hashedPassword]);

    console.log('✅ 测试用户创建成功: admin / admin123');

    // 查询用户验证
    const [users] = await connection.query('SELECT id, openid, username, nickname FROM users WHERE username = ?', ['admin']);
    console.log('查询到的用户:', users);

    await connection.end();
    console.log('✅ 数据库连接已关闭');
  } catch (err) {
    console.error('❌ 错误:', err.message);
    process.exit(1);
  }
}

addLoginFields();
