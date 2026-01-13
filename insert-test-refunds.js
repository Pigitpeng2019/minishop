const db = require('./src/config/database');

/**
 * 插入退款/售后测试数据
 */
async function insertTestRefunds() {
  try {
    console.log('开始插入退款测试数据...\n');

    // 获取测试用户ID
    const [users] = await db.query('SELECT id, nickname FROM users WHERE id BETWEEN 52 AND 60 LIMIT 5');
    
    if (users.length === 0) {
      console.log('❌ 没有找到测试用户，请先运行 insert-test-users.js');
      return;
    }

    console.log(`找到 ${users.length} 个测试用户\n`);

    // 获取订单数据
    const [orders] = await db.query('SELECT id, order_no, total_amount, user_id FROM orders WHERE status != 0 AND status != 4 LIMIT 10');

    if (orders.length === 0) {
      console.log('❌ 没有找到可用于退款的订单，请先运行 insert-test-orders.js');
      return;
    }

    console.log(`找到 ${orders.length} 个订单\n`);

    // 清空现有退款数据
    await db.query('DELETE FROM refunds');
    console.log('✅ 清空现有退款数据\n');

    const refunds = [];

    // 为不同的订单创建退款申请
    const refundData = [
      {
        type: 0, // 仅退款
        reason: '不想要了',
        refund_amount: 299.00,
        images: null,
        remark: '刚下单就后悔了，麻烦帮忙退款'
      },
      {
        type: 0, // 仅退款
        reason: '商品价格太高',
        refund_amount: 599.00,
        images: null,
        remark: '在其他平台看到更便宜的价格'
      },
      {
        type: 1, // 退货退款
        reason: '商品有质量问题',
        refund_amount: 89.00,
        images: ['http://localhost:3000/images/defect1.jpg', 'http://localhost:3000/images/defect2.jpg'],
        remark: '收到商品后发现有明显的质量瑕疵，请帮忙处理'
      },
      {
        type: 1, // 退货退款
        reason: '商品描述不符',
        refund_amount: 168.00,
        images: ['http://localhost:3000/images/diff1.jpg'],
        remark: '实际商品与描述不符，尺寸偏小很多'
      },
      {
        type: 0, // 仅退款
        reason: '地址填写错误',
        refund_amount: 199.00,
        images: null,
        remark: '收货地址填错了，需要重新下单'
      },
      {
        type: 1, // 退货退款
        reason: '商品破损',
        refund_amount: 79.00,
        images: ['http://localhost:3000/images/broken.jpg'],
        remark: '包装破损，商品表面有划痕'
      },
      {
        type: 0, // 仅退款
        reason: '重复下单',
        refund_amount: 49.00,
        images: null,
        remark: '不小心重复下单了，这个取消'
      },
      {
        type: 1, // 退货退款
        reason: '尺码不合适',
        refund_amount: 59.00,
        images: null,
        remark: '尺码偏小，穿不了'
      }
    ];

    // 插入退款数据
    for (let i = 0; i < Math.min(orders.length, refundData.length); i++) {
      const order = orders[i];
      const user = users[i % users.length]; // 循环使用测试用户
      const data = refundData[i];

      // 创建退款记录，使用测试用户的ID而不是订单的user_id
      const [result] = await db.query(
        `INSERT INTO refunds 
         (order_id, order_item_id, user_id, type, reason, refund_amount, images, remark, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.id,
          null, // 整单退款
          user.id, // 使用测试用户ID
          data.type,
          data.reason,
          data.refund_amount,
          data.images ? JSON.stringify(data.images) : null,
          data.remark,
          i < 2 ? 3 : (i < 4 ? 1 : 0) // 不同的状态: 3=退款成功, 1=审核通过, 0=待审核
        ]
      );

      // 更新订单状态（待审核和审核通过的改为售后中）
      if (i >= 4) {
        await db.query('UPDATE orders SET status = 5 WHERE id = ?', [order.id]);
      }

      refunds.push({
        id: result.insertId,
        order_no: order.order_no,
        user_id: user.id,
        user_nickname: user.nickname,
        type: data.type,
        reason: data.reason,
        refund_amount: data.refund_amount,
        status: i < 2 ? 3 : (i < 4 ? 1 : 0)
      });

      console.log(`✅ 插入退款 #${result.insertId}: ${data.reason} - ¥${data.refund_amount} (用户: ${user.nickname})`);
    }

    // 插入一些已拒绝的退款
    for (let i = 0; i < 2 && orders.length > refundData.length + i; i++) {
      const order = orders[refundData.length + i];
      const user = users[(refundData.length + i) % users.length];

      const [result] = await db.query(
        `INSERT INTO refunds 
         (order_id, order_item_id, user_id, type, reason, refund_amount, remark, status, admin_remark) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.id,
          null,
          user.id, // 使用测试用户ID
          0,
          '申请理由不充分',
          order.total_amount * 0.5,
          '申请理由不够充分，无法通过',
          2, // 审核拒绝
          '根据平台规则，该理由不符合退款条件'
        ]
      );

      refunds.push({
        id: result.insertId,
        order_no: order.order_no,
        type: 0,
        reason: '申请理由不充分',
        refund_amount: order.total_amount * 0.5,
        status: 2
      });

      console.log(`✅ 插入退款 #${result.insertId}: 申请理由不充分 - ¥${(order.total_amount * 0.5).toFixed(2)} (已拒绝)`);
    }

    console.log('\n' + '='.repeat(60));
    console.log(`✅ 成功插入 ${refunds.length} 条退款测试数据\n`);

    // 统计退款状态
    const [stats] = await db.query(`
      SELECT 
        status,
        CASE status
          WHEN 0 THEN '待审核'
          WHEN 1 THEN '审核通过'
          WHEN 2 THEN '审核拒绝'
          WHEN 3 THEN '退款成功'
          WHEN 4 THEN '退款失败'
          ELSE '未知'
        END as status_name,
        COUNT(*) as count
      FROM refunds
      GROUP BY status
      ORDER BY status
    `);

    console.log('退款状态统计:');
    stats.forEach(item => {
      console.log(`  ${item.status_name}: ${item.count} 条`);
    });

    console.log('\n测试退款列表:');
    refunds.forEach((item, index) => {
      const statusMap = { 0: '待审核', 1: '审核通过', 2: '审核拒绝', 3: '退款成功', 4: '退款失败' };
      const typeMap = { 0: '仅退款', 1: '退货退款' };
      const nickname = item.user_nickname || `用户${item.user_id}`;
      console.log(`  ${index + 1}. 订单 ${item.order_no} - ${typeMap[item.type]} - ${statusMap[item.status]} - ¥${item.refund_amount.toFixed(2)} (${nickname})`);
    });

    console.log('\n' + '='.repeat(60));
    console.log('💡 提示:');
    console.log('  - 管理后台: http://localhost:5173/refunds');
    console.log('  - 可以在管理后台审核退款申请');
    console.log('  - 小程序端可以查看退款状态\n');

  } catch (error) {
    console.error('❌ 插入退款测试数据失败:', error.message);
    console.error(error);
  } finally {
    process.exit(0);
  }
}

// 运行脚本
insertTestRefunds();
