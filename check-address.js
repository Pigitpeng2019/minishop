const mysql = require('mysql2/promise');

async function checkAddress() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  try {
    console.log('=== 检查用户52的地址 ===');
    const [addresses] = await connection.query(
      'SELECT id, user_id, receiver, phone, province, city, district, address, is_default FROM addresses WHERE user_id = 52'
    );
    console.log('地址数据:', JSON.stringify(addresses, null, 2));
    console.log('地址数量:', addresses.length);
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await connection.end();
  }
}

checkAddress();
