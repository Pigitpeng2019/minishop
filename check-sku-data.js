const mysql = require('mysql2/promise');

async function checkSKU() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  try {
    console.log('=== 检查SKU id=19 ===');
    const [sku] = await connection.query(
      'SELECT * FROM product_skus WHERE id = 19'
    );
    console.log('SKU数据:', JSON.stringify(sku, null, 2));

    if (sku.length > 0) {
      console.log('\n=== 检查对应商品 ===');
      const [product] = await connection.query(
        'SELECT * FROM products WHERE id = ?', [sku[0].product_id]
      );
      console.log('商品数据:', JSON.stringify(product, null, 2));
    }

    console.log('\n=== 模拟后端查询 ===');
    const [result] = await connection.query(`
      SELECT c.*, s.price, s.stock, s.product_id, s.color, s.size, p.title, p.cover_image
      FROM cart c
      LEFT JOIN product_skus s ON c.sku_id = s.id
      LEFT JOIN products p ON s.product_id = p.id
      WHERE c.sku_id IN (?) AND c.user_id = ? AND c.selected = 1
    `, [[19], 52]);
    console.log('查询结果:', JSON.stringify(result, null, 2));
    console.log('结果数量:', result.length);
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await connection.end();
  }
}

checkSKU();
