const mysql = require('mysql2/promise');

async function insertTestOrders() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  console.log('✅ 数据库连接成功');

  try {
    const userId = 52; // 用户ID

    // 查询现有商品和SKU
    const [products] = await connection.query(`
      SELECT p.id, p.title, p.cover_image, s.id as sku_id, s.price
      FROM products p
      LEFT JOIN product_skus s ON p.id = s.product_id
      LIMIT 5
    `);
    console.log('找到商品:', products.length, '个');

    if (products.length === 0) {
      console.log('没有商品数据，先创建测试商品...');
      // 创建测试商品
      await connection.query(`
        INSERT INTO products (id, title, subtitle, cover_image, category_id, description, status)
        VALUES
        (1, '时尚运动鞋', '轻便舒适', 'http://localhost:3000/images/shoe1.png', 1, '高品质运动鞋', 1),
        (2, '无线蓝牙耳机', '降噪清晰', 'http://localhost:3000/images/headphone1.png', 2, '高保真音质', 1),
        (3, '智能手表', '多功能', 'http://localhost:3000/images/watch1.png', 3, '健康监测', 1),
        (4, '保温杯', '长效保温', 'http://localhost:3000/images/cup1.png', 4, '304不锈钢', 1),
        (5, '护肤套装', '保湿补水', 'http://localhost:3000/images/skincare1.png', 5, '天然成分', 1)
      `);

      // 创建SKU
      await connection.query(`
        INSERT INTO product_skus (product_id, color, size, price, stock)
        VALUES
        (1, '白色', '42', 299.00, 100),
        (1, '黑色', '42', 299.00, 100),
        (2, '白色', '标准', 199.00, 50),
        (2, '黑色', '标准', 199.00, 50),
        (3, '黑色', '42mm', 599.00, 30),
        (3, '银色', '42mm', 599.00, 30),
        (4, '银色', '500ml', 89.00, 200),
        (5, '套装', '标准', 299.00, 100)
      `);

      console.log('✅ 测试商品创建成功');
      const [newProducts] = await connection.query(`
        SELECT p.id, p.title, p.cover_image, s.id as sku_id, s.price
        FROM products p
        LEFT JOIN product_skus s ON p.id = s.product_id
        LIMIT 5
      `);
      products.splice(0, products.length, ...newProducts);
    }

    // 创建测试订单
    const orderStatuses = [
      { status: 0, name: '待付款' },
      { status: 1, name: '待发货' },
      { status: 2, name: '待收货' },
      { status: 3, name: '已完成' },
      { status: 4, name: '已取消' }
    ];

    for (let i = 0; i < 5; i++) {
      const statusInfo = orderStatuses[i];
      const orderNo = `ORDER${Date.now()}${i}`;
      const totalAmount = (Math.random() * 500 + 100).toFixed(2);
      const discountAmount = (Math.random() * 50).toFixed(2);
      const payAmount = (totalAmount - discountAmount).toFixed(2);

      const address = JSON.stringify({
        receiver: '张三',
        phone: '13800138000',
        province: '广东省',
        city: '深圳市',
        district: '南山区',
        address: '科技园南区123号'
      });

      const [orderResult] = await connection.query(`
        INSERT INTO orders (order_no, user_id, total_amount, discount_amount, pay_amount, status, address, remark, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ${i * 2} DAY))
      `, [orderNo, userId, totalAmount, discountAmount, payAmount, statusInfo.status, address, `测试订单${i + 1}`]);

      const orderId = orderResult.insertId;
      console.log(`✅ 订单${i + 1}创建成功: ${orderNo} (${statusInfo.name})`);

      // 为每个订单创建订单明细
      const randomProduct = products[Math.floor(Math.random() * products.length)];
      await connection.query(`
        INSERT INTO order_items (order_id, sku_id, product_id, product_title, sku_info, cover_image, price, quantity)
        VALUES (?, 1, ?, ?, ?, ?, ?, ?)
      `, [orderId, randomProduct.id, randomProduct.title, '标准', randomProduct.cover_image, payAmount / 2, 1]);

      console.log(`  └─ 添加商品: ${randomProduct.title}`);
    }

    // 查询创建的订单
    const [orders] = await connection.query(`
      SELECT id, order_no, total_amount, pay_amount, status,
        CASE status
          WHEN 0 THEN '待付款'
          WHEN 1 THEN '待发货'
          WHEN 2 THEN '待收货'
          WHEN 3 THEN '已完成'
          WHEN 4 THEN '已取消'
        END as status_name,
        created_at
      FROM orders WHERE user_id = ?
      ORDER BY created_at DESC
    `, [userId]);

    console.log('\n📦 用户订单列表:');
    console.log(`总共 ${orders.length} 个订单\n`);
    orders.forEach((order, index) => {
      console.log(`${index + 1}. 订单号: ${order.order_no}`);
      console.log(`   状态: ${order.status_name}`);
      console.log(`   金额: ¥${order.pay_amount}`);
      console.log(`   时间: ${order.created_at}`);
      console.log('');
    });

  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
    console.log('✅ 数据库连接已关闭');
  }
}

insertTestOrders();
