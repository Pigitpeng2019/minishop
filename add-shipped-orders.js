const db = require('./src/config/database');

// 获取商品信息
async function getProductInfo(productId) {
  const [products] = await db.query(
    'SELECT p.id, p.title, p.cover_image, ps.id as sku_id, ps.color, ps.size FROM products p LEFT JOIN product_skus ps ON p.id = ps.product_id WHERE p.id = ? LIMIT 1',
    [productId]
  );
  return products[0];
}

// 待收货订单数据 (status=2)
const ordersData = [
  {
    user_id: 53,
    address_id: 1,
    total_amount: 498.00,
    status: 2,
    items: [
      { product_id: 11, sku_id: 41, quantity: 1, price: 299.00 },
      { product_id: 13, sku_id: 43, quantity: 1, price: 89.00 },
      { product_id: 15, sku_id: 45, quantity: 1, price: 110.00 }
    ]
  },
  {
    user_id: 53,
    address_id: 1,
    total_amount: 299.00,
    status: 2,
    items: [
      { product_id: 12, sku_id: 42, quantity: 1, price: 399.00 }
    ]
  },
  {
    user_id: 54,
    address_id: 1,
    total_amount: 458.00,
    status: 2,
    items: [
      { product_id: 14, sku_id: 44, quantity: 1, price: 199.00 },
      { product_id: 16, sku_id: 46, quantity: 1, price: 79.00 },
      { product_id: 17, sku_id: 47, quantity: 1, price: 49.00 },
      { product_id: 18, sku_id: 48, quantity: 1, price: 69.00 }
    ]
  },
  {
    user_id: 54,
    address_id: 1,
    total_amount: 698.00,
    status: 2,
    items: [
      { product_id: 1, sku_id: 1, quantity: 1, price: 199.00 },
      { product_id: 2, sku_id: 2, quantity: 1, price: 299.00 },
      { product_id: 3, sku_id: 3, quantity: 1, price: 129.00 },
      { product_id: 4, sku_id: 4, quantity: 1, price: 71.00 }
    ]
  },
  {
    user_id: 55,
    address_id: 1,
    total_amount: 397.00,
    status: 2,
    items: [
      { product_id: 19, sku_id: 49, quantity: 2, price: 99.00 },
      { product_id: 20, sku_id: 50, quantity: 1, price: 159.00 },
      { product_id: 8, sku_id: 8, quantity: 1, price: 40.00 }
    ]
  },
  {
    user_id: 55,
    address_id: 1,
    total_amount: 557.00,
    status: 2,
    items: [
      { product_id: 6, sku_id: 6, quantity: 1, price: 89.00 },
      { product_id: 7, sku_id: 7, quantity: 1, price: 129.00 },
      { product_id: 21, sku_id: 51, quantity: 1, price: 199.00 },
      { product_id: 22, sku_id: 52, quantity: 1, price: 140.00 }
    ]
  }
];

async function addShippedOrders() {
  try {
    console.log('开始添加待收货订单数据...\n');

    for (const order of ordersData) {
      // 插入订单
      const orderNo = 'ORD' + Date.now() + Math.floor(Math.random() * 1000);
      const addressData = JSON.stringify({
        receiver: '张三',
        phone: '13800138000',
        province: '广东省',
        city: '深圳市',
        district: '南山区',
        detail: '科技园南区A栋101'
      });

      const [orderResult] = await db.query(
        `INSERT INTO orders (order_no, user_id, address, total_amount, discount_amount, pay_amount, status, paid_at, shipped_at, created_at)
         VALUES (?, ?, ?, ?, 0, ?, 2, DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY))`,
        [orderNo, order.user_id, addressData, order.total_amount, order.total_amount]
      );

      const orderId = orderResult.insertId;
      console.log(`✅ 添加订单 ID: ${orderId} (订单号: ${orderNo}) - 用户: ${order.user_id} - 金额: ¥${order.total_amount}`);

      // 插入订单商品
      for (const item of order.items) {
        const productInfo = await getProductInfo(item.product_id);
        const skuInfo = productInfo?.size ? `${productInfo.color} ${productInfo.size}` : productInfo?.color || '';

        await db.query(
          `INSERT INTO order_items (order_id, product_id, sku_id, product_title, sku_info, cover_image, price, quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.product_id,
            item.sku_id,
            productInfo?.title || '未知商品',
            skuInfo,
            productInfo?.cover_image || '',
            item.price,
            item.quantity
          ]
        );
        console.log(`   └─ ${productInfo?.title || '未知商品'} - ${skuInfo} - 数量: ${item.quantity} - 单价: ¥${item.price}`);
      }

      console.log('');
    }

    console.log('🎉 待收货订单添加完成！');
  } catch (err) {
    console.error('❌ 添加订单失败:', err);
  } finally {
    process.exit(0);
  }
}

addShippedOrders();
