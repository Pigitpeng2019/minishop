const Router = require('koa-router');
const db = require('../config/database');

const router = new Router({
  prefix: '/api/test'
});

// 插入测试订单数据
router.post('/insert-orders', async (ctx) => {
  try {
    // 获取用户ID（从JWT token中获取，如果没有则使用第一个用户）
    let userId = ctx.state.user?.userId;

    if (!userId) {
      const [users] = await db.query('SELECT id FROM users LIMIT 1');
      if (users.length === 0) {
        ctx.body = { success: false, message: '没有用户' };
        return;
      }
      userId = users[0].id;
    }

    // 获取商品信息
    const [products] = await db.query('SELECT id, title, cover_image FROM products LIMIT 5');
    if (products.length === 0) {
      ctx.body = { success: false, message: '没有商品' };
      return;
    }

    // 插入测试订单
    const orderStatuses = [
      { status: 0, name: '待付款' },
      { status: 1, name: '待发货' },
      { status: 2, name: '待收货' },
      { status: 3, name: '已完成' },
      { status: 4, name: '已取消' }
    ];

    const insertedOrders = [];

    for (let i = 0; i < 5; i++) {
      const { status, name } = orderStatuses[i];
      const orderNo = 'ORD' + Date.now() + Math.floor(Math.random() * 1000);
      const totalAmount = (i + 1) * 99 + Math.floor(Math.random() * 100);
      const product = products[i % products.length];

      // 插入订单
      const [orderResult] = await db.query(
        `INSERT INTO orders (order_no, user_id, total_amount, status, payment_status, shipping_status, receiver_name, receiver_phone, receiver_address, created_at)
         VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?, NOW())`,
        [orderNo, userId, totalAmount, status, '张三', '13800138000', '北京市朝阳区建国路88号']
      );

      const orderId = orderResult.insertId;

      // 插入订单商品
      await db.query(
        `INSERT INTO order_items (order_id, product_id, sku_id, quantity, price, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [orderId, product.id, 1, 1, totalAmount]
      );

      insertedOrders.push({
        orderNo,
        status,
        statusName: name,
        totalAmount,
        productName: product.title
      });
    }

    ctx.body = {
      success: true,
      message: '测试数据插入成功',
      data: insertedOrders
    };
  } catch (err) {
    console.error('插入测试数据失败:', err);
    ctx.body = { success: false, message: '插入失败', error: err.message };
  }
});

module.exports = router;
