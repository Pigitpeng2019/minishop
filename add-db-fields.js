const mysql = require('mysql2/promise');

async function executeSQL() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'peter003',
      database: 'minishop'
    });

    console.log('✅ 数据库连接成功');

    // 检查现有字段
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'minishop' AND TABLE_NAME = 'users'
    `);

    const columnNames = columns.map(col => col.COLUMN_NAME);
    console.log('当前字段:', columnNames);

    // 添加 username 字段
    if (!columnNames.includes('username')) {
      console.log('正在添加 username 字段...');
      try {
        await connection.query('ALTER TABLE users ADD COLUMN username VARCHAR(50) UNIQUE AFTER openid');
        console.log('✅ username 字段添加成功');
      } catch (err) {
        console.log('username 字段添加失败或已存在:', err.message);
      }
    } else {
      console.log('username 字段已存在');
    }

    // 添加 password 字段
    if (!columnNames.includes('password')) {
      console.log('正在添加 password 字段...');
      try {
        await connection.query('ALTER TABLE users ADD COLUMN password VARCHAR(255) AFTER username');
        console.log('✅ password 字段添加成功');
      } catch (err) {
        console.log('password 字段添加失败或已存在:', err.message);
      }
    } else {
      console.log('password 字段已存在');
    }

    // 插入测试用户
    console.log('正在创建测试用户...');
    const crypto = require('crypto');
    const hashedPassword = crypto.createHash('md5').update('admin123').digest('hex');

    try {
      await connection.query(`
        INSERT INTO users (openid, username, password, nickname, points)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE password = ?
      `, ['test_openid_admin', 'admin', hashedPassword, '管理员', 100, hashedPassword]);
      console.log('✅ 测试用户创建成功: admin / admin123');
    } catch (err) {
      console.log('测试用户创建失败:', err.message);
    }

    // 查询并显示用户
    const [users] = await connection.query('SELECT id, openid, username, nickname FROM users WHERE username = "admin"');
    console.log('查询到的用户:', users);

  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ 数据库连接已关闭');
    }
  }
}

executeSQL();
