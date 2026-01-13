// 加载环境变量
require('dotenv').config();
const db = require('./src/config/database');

async function insertTestData() {
  try {
    console.log('开始插入测试数据...\n');

    // 1. 获取一个用户ID
    const [users] = await db.query('SELECT id FROM users LIMIT 1');
    if (users.length === 0) {
      console.log('❌ 没有用户，请先登录');
      process.exit(1);
    }
    const userId = users[0].id;
    console.log('✓ 使用用户ID:', userId, '\n');

    // 2. 获取商品信息
    const [products] = await db.query('SELECT id, title, cover_image FROM products LIMIT 5');
    console.log(`✓ 找到 ${products.length} 个商品\n`);

    // 3. 插入测试订单
    const orderStatuses = [
      { status: 0, name: '待付款' },
      { status: 1, name: '待发货' },
      { status: 2, name: '待收货' },
      { status: 3, name: '已完成' },
      { status: 4, name: '已取消' }
    ];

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
      console.log(`✓ 插入订单: ${orderNo}`);
      console.log(`  状态: ${name}`);
      console.log(`  金额: ¥${totalAmount}`);
      console.log(`  订单ID: ${orderId}\n`);

      // 插入订单商品
      await db.query(
        `INSERT INTO order_items (order_id, product_id, sku_id, quantity, price, created_at) 
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [orderId, product.id, 1, 1, totalAmount]
      );
      console.log(`  商品: ${product.title}\n`);
    }

    console.log('✅ 测试数据插入完成！');
    console.log('\n订单列表:');
    const [orders] = await db.query('SELECT id, order_no, total_amount, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    orders.forEach(o => {
      const statusNames = ['待付款', '待发货', '待收货', '已完成', '已取消'];
      console.log(`  - ${o.order_no}: ¥${o.totalAmount} [${statusNames[o.status] || '未知'}]`);
    });

    process.exit(0);
  } catch (err) {
    console.error('❌ 插入失败:', err);
    process.exit(1);
  }
}

insertTestData();
