const db = require('./src/config/database');

(async () => {
  try {
    const skuIds = [19];
    const userId = 52;
    const placeholders = skuIds.map(() => '?').join(',');

    const sql = `
      SELECT c.*, s.price, s.stock, s.product_id, s.color, s.size, p.title, p.cover_image
      FROM cart c
      LEFT JOIN product_skus s ON c.sku_id = s.id
      LEFT JOIN products p ON s.product_id = p.id
      WHERE c.sku_id IN (${placeholders}) AND c.user_id = ? AND c.selected = 1
    `;

    console.log('购物车查询SQL:', sql);
    console.log('查询参数:', [...skuIds, userId]);

    const [cartItems] = await db.query(sql, [...skuIds, userId]);

    console.log('查询到的购物车商品数量:', cartItems.length);
    console.log('购物车商品详情:', JSON.stringify(cartItems, null, 2));

    process.exit(0);
  } catch (err) {
    console.error('错误:', err);
    process.exit(1);
  }
})();
