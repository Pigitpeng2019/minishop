const mysql = require('mysql2/promise');

async function checkCart() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  try {
    console.log('=== 检查用户52的购物车 ===');
    const [cart] = await connection.query(
      'SELECT id, user_id, sku_id, quantity, selected FROM cart WHERE user_id = 52'
    );
    console.log('购物车数据:', JSON.stringify(cart, null, 2));

    console.log('\n=== 检查sku_id=19的记录 ===');
    const [cart19] = await connection.query(
      'SELECT * FROM cart WHERE user_id = 52 AND sku_id = 19'
    );
    console.log('结果:', JSON.stringify(cart19, null, 2));
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await connection.end();
  }
}

checkCart();
