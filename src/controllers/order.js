const db = require('../config/database');
const { success, error } = require('../utils/response');
const WeChatPay = require('../utils/wechatPay');

// 生成订单号
function generateOrderNo() {
  const date = new Date();
  const timestamp = date.getTime().toString().slice(-10);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ORD${timestamp}${random}`;
}

// 创建订单
exports.createOrder = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { skuIds, addressId, couponId, remark } = ctx.request.body;

  console.log('=== 创建订单开始 ===');
  console.log('userId:', userId);
  console.log('原始请求体:', JSON.stringify(ctx.request.body, null, 2));
  console.log('skuIds:', skuIds);
  console.log('skuIds类型:', typeof skuIds);
  console.log('skuIds是否为数组:', Array.isArray(skuIds));
  console.log('addressId:', addressId);
  console.log('couponId:', couponId);
  console.log('remark:', remark);

  // 处理skuIds可能不是数组的情况
  let finalSkuIds = skuIds;
  if (typeof skuIds === 'string') {
    finalSkuIds = [parseInt(skuIds)];
  } else if (!Array.isArray(skuIds)) {
    finalSkuIds = [];
  }

  console.log('处理后的finalSkuIds:', finalSkuIds);

  if (!finalSkuIds || finalSkuIds.length === 0) {
    ctx.body = error('请选择商品');
    return;
  }

  if (!addressId) {
    ctx.body = error('请选择收货地址');
    return;
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 获取收货地址
    const [addresses] = await connection.query(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [addressId, userId]
    );

    if (addresses.length === 0) {
      await connection.rollback();
      ctx.body = error('收货地址不存在');
      return;
    }

    const address = addresses[0];

    // 获取购物车商品
    const placeholders = finalSkuIds.map(() => '?').join(',');
    const sql = `
      SELECT c.*, s.price, s.stock, s.product_id, s.color, s.size, p.title, p.cover_image
      FROM cart c
      LEFT JOIN product_skus s ON c.sku_id = s.id
      LEFT JOIN products p ON s.product_id = p.id
      WHERE c.sku_id IN (${placeholders}) AND c.user_id = ? AND c.selected = 1
    `;

    console.log('购物车查询SQL:', sql);
    console.log('查询参数:', [...finalSkuIds, userId]);

    const [cartItems] = await connection.query(sql, [...finalSkuIds, userId]);

    console.log('查询到的购物车商品数量:', cartItems.length);
    console.log('购物车商品详情:', JSON.stringify(cartItems, null, 2));

    if (cartItems.length === 0) {
      await connection.rollback();
      ctx.body = error('购物车为空');
      return;
    }

    // 检查库存
    for (const item of cartItems) {
      if (item.stock < item.quantity) {
        await connection.rollback();
        ctx.body = error(`商品 ${item.title} 库存不足`);
        return;
      }
    }

    // 计算订单金额
    let totalAmount = 0;
    for (const item of cartItems) {
      totalAmount += item.price * item.quantity;
    }

    // 计算优惠金额
    let discountAmount = 0;
    if (couponId) {
      const [coupons] = await connection.query(
        'SELECT * FROM coupons WHERE id = ?',
        [couponId]
      );

      if (coupons.length > 0) {
        const coupon = coupons[0];
        if (coupon.type === 0 && totalAmount >= coupon.min_amount) {
          // 满减券
          discountAmount = coupon.discount_amount;
        } else if (coupon.type === 1) {
          // 无门槛券
          discountAmount = coupon.discount_amount;
        }
      }
    }

    const payAmount = totalAmount - discountAmount;

    // 创建订单
    const orderNo = generateOrderNo();
    const [orderResult] = await connection.query(
      `INSERT INTO orders (order_no, user_id, total_amount, discount_amount, pay_amount, status, address, remark)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [orderNo, userId, totalAmount, discountAmount, payAmount, JSON.stringify(address), remark]
    );

    const orderId = orderResult.insertId;

    // 创建订单明细
    for (const item of cartItems) {
      await connection.query(`
        INSERT INTO order_items (order_id, sku_id, product_id, product_title, sku_info, cover_image, price, quantity)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [orderId, item.sku_id, item.product_id, item.title, `${item.color}/${item.size}`, item.cover_image, item.price, item.quantity]);

      // 更新库存和销量
      await connection.query(
        'UPDATE product_skus SET stock = stock - ?, sales = sales + ? WHERE id = ?',
        [item.quantity, item.quantity, item.sku_id]
      );

      await connection.query(
        'UPDATE products SET sales = sales + ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // 标记优惠券为已使用
    if (couponId) {
      await connection.query(
        'UPDATE user_coupons SET status = 1, used_at = NOW() WHERE user_id = ? AND coupon_id = ? AND status = 0',
        [userId, couponId]
      );
    }

    // 删除购物车中已购买的商品
    await connection.query(
      `DELETE FROM cart WHERE sku_id IN (${placeholders}) AND user_id = ?`,
      [...finalSkuIds, userId]
    );

    await connection.commit();

    ctx.body = success({
      orderId,
      orderNo,
      payAmount
    }, '下单成功');
  } catch (err) {
    await connection.rollback();
    console.error('创建订单错误:', err);
    ctx.body = error('下单失败');
  } finally {
    connection.release();
  }
};

// 获取订单列表
exports.getOrders = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { status, page = 1, pageSize = 10, all = false } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    // 如果是管理后台请求所有订单（通过查询参数 all=true），则不限制用户ID
    let sql = all === 'true' || all === true 
      ? 'SELECT * FROM orders WHERE 1=1'
      : 'SELECT * FROM orders WHERE user_id = ?';
    const params = all === 'true' || all === true ? [] : [userId];

    // 处理status参数：空字符串、null、undefined都不添加条件
    if (status !== undefined && status !== null && status !== '') {
      sql += ' AND status = ?';
      params.push(parseInt(status));
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    console.log('查询订单SQL:', sql);
    console.log('查询参数:', params);

    const [orders] = await db.query(sql, params);

    // 获取订单明细
    for (const order of orders) {
      const [items] = await db.query(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order.id]
      );
      order.items = items;
    }

    // 获取总数
    let countSql = all === 'true' || all === true
      ? 'SELECT COUNT(*) as total FROM orders WHERE 1=1'
      : 'SELECT COUNT(*) as total FROM orders WHERE user_id = ?';
    const countParams = all === 'true' || all === true ? [] : [userId];
    
    if (status !== undefined && status !== null && status !== '') {
      countSql += ' AND status = ?';
      countParams.push(parseInt(status));
    }

    const [countResult] = await db.query(countSql, countParams);

    ctx.body = success({
      list: orders,
      total: countResult[0].total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (err) {
    console.error('获取订单列表错误:', err);
    ctx.body = error('获取订单列表失败: ' + err.message);
  }
};

// 获取订单详情
exports.getOrderDetail = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (orders.length === 0) {
      ctx.body = error('订单不存在');
      return;
    }

    const order = orders[0];

    // 获取订单明细
    const [items] = await db.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );
    order.items = items;

    ctx.body = success(order);
  } catch (err) {
    ctx.body = error('获取订单详情失败');
  }
};

// 确认收货
exports.confirmOrder = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    await db.query(
      'UPDATE orders SET status = 3, completed_at = NOW() WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    ctx.body = success(null, '确认收货成功');
  } catch (err) {
    ctx.body = error('操作失败');
  }
};

// 取消订单
exports.cancelOrder = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 获取订单
    const [orders] = await connection.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (orders.length === 0) {
      await connection.rollback();
      ctx.body = error('订单不存在');
      return;
    }

    if (orders[0].status !== 0) {
      await connection.rollback();
      ctx.body = error('该订单无法取消');
      return;
    }

    // 恢复库存
    const [items] = await connection.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );

    for (const item of items) {
      await connection.query(
        'UPDATE product_skus SET stock = stock + ?, sales = sales - ? WHERE id = ?',
        [item.quantity, item.quantity, item.sku_id]
      );
    }

    // 更新订单状态
    await connection.query(
      'UPDATE orders SET status = 4 WHERE id = ?',
      [id]
    );

    await connection.commit();

    ctx.body = success(null, '订单已取消');
  } catch (err) {
    await connection.rollback();
    ctx.body = error('取消订单失败');
  } finally {
    connection.release();
  }
};

// 发起微信支付
exports.createPayment = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { orderId } = ctx.request.body;

  try {
    // 获取订单信息
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      ctx.body = error('订单不存在');
      return;
    }

    const order = orders[0];

    if (order.status !== 0) {
      ctx.body = error('订单状态不正确');
      return;
    }

    // 获取用户openid
    const [users] = await db.query(
      'SELECT openid FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      ctx.body = error('用户不存在');
      return;
    }

    // 初始化微信支付
    const wechatPay = new WeChatPay({
      appid: process.env.WECHAT_APPID,
      mchid: process.env.WECHAT_MCHID,
      apiKey: process.env.WECHAT_API_KEY,
      notifyUrl: `${process.env.SERVER_URL}/api/payment/notify`
    });

    // 创建支付订单
    const paymentParams = await wechatPay.createOrder({
      openid: users[0].openid,
      orderNo: order.order_no,
      totalAmount: order.pay_amount,
      body: 'MiniShop订单支付'
    });

    ctx.body = success(paymentParams, '获取支付参数成功');
  } catch (err) {
    console.error('创建支付订单错误:', err);
    ctx.body = error('创建支付订单失败');
  }
};

// 微信支付回调
exports.paymentNotify = async (ctx) => {
  const { body } = ctx.request;

  try {
    // 解析XML数据（实际项目中需要使用xml2js等库）
    // 这里简化处理，实际需要验证签名和解析XML

    const { out_trade_no, transaction_id } = body;

    // 查找订单
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE order_no = ?',
      [out_trade_no]
    );

    if (orders.length === 0) {
      ctx.body = 'FAIL';
      return;
    }

    const order = orders[0];

    // 更新订单状态为已支付
    await db.query(
      'UPDATE orders SET status = 1, paid_at = NOW(), transaction_id = ? WHERE id = ?',
      [transaction_id, order.id]
    );

    ctx.body = 'SUCCESS';
  } catch (err) {
    console.error('支付回调处理错误:', err);
    ctx.body = 'FAIL';
  }
};

// 查询支付状态
exports.queryPaymentStatus = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { orderId } = ctx.params;

  try {
    const [orders] = await db.query(
      'SELECT status FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      ctx.body = error('订单不存在');
      return;
    }

    ctx.body = success({
      status: orders[0].status,
      isPaid: orders[0].status >= 1
    });
  } catch (err) {
    ctx.body = error('查询支付状态失败');
  }
};

// 管理后台：获取订单详情（不带user_id限制）
exports.getAdminOrderDetail = async (ctx) => {
  const { id } = ctx.params;

  try {
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ?',
      [id]
    );

    if (orders.length === 0) {
      ctx.body = error('订单不存在');
      return;
    }

    const order = orders[0];

    // 获取订单明细
    const [items] = await db.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );
    order.items = items;

    ctx.body = success(order);
  } catch (err) {
    ctx.body = error('获取订单详情失败');
  }
};
