const db = require('../config/database');

/**
 * 申请退款（小程序端）
 */
exports.createRefund = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { order_id, order_item_id, type, reason, refund_amount, images, remark } = ctx.request.body;

  try {
    // 验证订单是否存在且属于当前用户
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [order_id, userId]
    );

    if (orders.length === 0) {
      ctx.body = {
        success: false,
        message: '订单不存在'
      };
      return;
    }

    const order = orders[0];

    // 验证订单状态（只有待发货、待收货、已完成可以申请退款）
    if (order.status === 0 || order.status === 4) {
      ctx.body = {
        success: false,
        message: '当前订单状态不支持退款'
      };
      return;
    }

    // 如果指定了订单明细，验证明细是否存在
    if (order_item_id) {
      const [orderItems] = await db.query(
        'SELECT * FROM order_items WHERE id = ? AND order_id = ?',
        [order_item_id, order_id]
      );

      if (orderItems.length === 0) {
        ctx.body = {
          success: false,
          message: '订单商品不存在'
        };
        return;
      }
    }

      // 检查是否已有退款申请
      const [existingRefunds] = await db.query(
        'SELECT * FROM refunds WHERE order_id = ?',
        [order_id]
      );

      if (existingRefunds.length > 0) {
        ctx.body = {
          success: false,
          message: '该订单已有退款申请'
        };
        return;
      }

      // 更新订单状态为售后中
      await db.query(
        'UPDATE orders SET status = 5 WHERE id = ?',
        [order_id]
      );

      // 创建退款记录
      const [result] = await db.query(
        'INSERT INTO refunds (order_id, order_item_id, user_id, type, reason, refund_amount, images, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [order_id, order_item_id, userId, type || 0, reason, refund_amount, images ? JSON.stringify(images) : null, remark]
      );

      ctx.body = {
        success: true,
        message: '退款申请已提交',
        data: { id: result.insertId }
      };
    } catch (error) {
    console.error('申请退款失败:', error);
    ctx.body = {
      success: false,
      message: '申请退款失败',
      error: error.message
    };
  }
};

/**
 * 获取我的退款列表（小程序端）
 */
exports.getMyRefunds = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    const [refunds] = await db.query(
      `SELECT r.*, o.order_no, o.total_amount, p.title as product_title, pi.cover_image
       FROM refunds r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN order_items oi ON r.order_item_id = oi.id
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(pageSize), parseInt(offset)]
    );

    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM refunds WHERE user_id = ?',
      [userId]
    );

    ctx.body = {
      success: true,
      data: {
        list: refunds,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取退款列表失败:', error);
    ctx.body = {
      success: false,
      message: '获取退款列表失败',
      error: error.message
    };
  }
};

/**
 * 获取退款详情（小程序端）
 */
exports.getRefundDetail = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    const [refunds] = await db.query(
      `SELECT r.*, o.order_no, o.total_amount, p.title as product_title, pi.cover_image
       FROM refunds r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN order_items oi ON r.order_item_id = oi.id
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE r.id = ? AND r.user_id = ?`,
      [id, userId]
    );

    if (refunds.length === 0) {
      ctx.body = {
        success: false,
        message: '退款记录不存在'
      };
      return;
    }

    ctx.body = {
      success: true,
      data: refunds[0]
    };
  } catch (error) {
    console.error('获取退款详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取退款详情失败',
      error: error.message
    };
  }
};

/**
 * 取消退款申请（小程序端）
 */
exports.cancelRefund = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    const [refunds] = await db.query(
      'SELECT * FROM refunds WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (refunds.length === 0) {
      ctx.body = {
        success: false,
        message: '退款记录不存在'
      };
      return;
    }

    const refund = refunds[0];

    // 只有待审核状态可以取消
    if (refund.status !== 0) {
      ctx.body = {
        success: false,
        message: '当前状态无法取消'
      };
      return;
    }

    // 删除退款记录
    await db.query('DELETE FROM refunds WHERE id = ?', [id]);

    // 恢复订单状态
    await db.query(
      'UPDATE orders SET status = 1 WHERE id = ?',
      [refund.order_id]
    );

    ctx.body = {
      success: true,
      message: '已取消退款申请'
    };
  } catch (error) {
    console.error('取消退款失败:', error);
    ctx.body = {
      success: false,
      message: '取消退款失败',
      error: error.message
    };
  }
};

/**
 * 获取退款列表（管理后台）
 */
exports.getAdminRefunds = async (ctx) => {
  const { page = 1, pageSize = 10, status, keyword } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    let whereClause = 'WHERE 1=1';
    const params = [];

    if (status !== undefined && status !== '' && status !== null) {
      whereClause += ' AND r.status = ?';
      params.push(parseInt(status));
    }

    if (keyword && keyword.trim() !== '') {
      whereClause += ' AND (o.order_no LIKE ? OR u.nickname LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const [refunds] = await db.query(
      `SELECT r.*, o.order_no, o.total_amount, u.nickname, u.phone, p.title as product_title
       FROM refunds r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN order_items oi ON r.order_item_id = oi.id
       LEFT JOIN products p ON oi.product_id = p.id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), parseInt(offset)]
    );

    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM refunds r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN users u ON r.user_id = u.id
       ${whereClause}`,
      params
    );

    ctx.body = {
      success: true,
      data: {
        list: refunds,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取退款列表失败:', error);
    ctx.body = {
      success: false,
      message: '获取退款列表失败',
      error: error.message
    };
  }
};

/**
 * 获取退款详情（管理后台）
 */
exports.getAdminRefundDetail = async (ctx) => {
  const { id } = ctx.params;

  try {
    const [refunds] = await db.query(
      `SELECT r.*, o.order_no, o.total_amount, o.address, u.nickname, u.phone,
              oi.product_title, oi.sku_info, oi.cover_image, oi.price, oi.quantity
       FROM refunds r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN order_items oi ON r.order_item_id = oi.id
       WHERE r.id = ?`,
      [id]
    );

    if (refunds.length === 0) {
      ctx.body = {
        success: false,
        message: '退款记录不存在'
      };
      return;
    }

    ctx.body = {
      success: true,
      data: refunds[0]
    };
  } catch (error) {
    console.error('获取退款详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取退款详情失败',
      error: error.message
    };
  }
};

/**
 * 审核退款（管理后台）
 */
exports.auditRefund = async (ctx) => {
  const { id } = ctx.params;
  const { status, admin_remark } = ctx.request.body;

  try {
    const [refunds] = await db.query(
      'SELECT * FROM refunds WHERE id = ?',
      [id]
    );

    if (refunds.length === 0) {
      ctx.body = {
        success: false,
        message: '退款记录不存在'
      };
      return;
    }

    const refund = refunds[0];

    // 只有待审核状态可以审核
    if (refund.status !== 0) {
      ctx.body = {
        success: false,
        message: '当前状态无法审核'
      };
      return;
    }

    // 更新退款状态
    await db.query(
      'UPDATE refunds SET status = ?, admin_remark = ? WHERE id = ?',
      [status, admin_remark, id]
    );

    // 如果审核拒绝，恢复订单状态
    if (status === 2) {
      await db.query(
        'UPDATE orders SET status = 1 WHERE id = ?',
        [refund.order_id]
      );
    }

    ctx.body = {
      success: true,
      message: status === 1 ? '审核通过' : '审核拒绝'
    };
  } catch (error) {
    console.error('审核退款失败:', error);
    ctx.body = {
      success: false,
      message: '审核退款失败',
      error: error.message
    };
  }
};

/**
 * 发货（更新物流信息）
 */
exports.shipOrder = async (ctx) => {
  const { order_id } = ctx.request.body;
  const { company, tracking_number } = ctx.request.body;

  try {
    // 验证订单是否存在
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ?',
      [order_id]
    );

    if (orders.length === 0) {
      ctx.body = {
        success: false,
        message: '订单不存在'
      };
      return;
    }

    const order = orders[0];

    // 只有待发货状态可以发货
    if (order.status !== 1) {
      ctx.body = {
        success: false,
        message: '当前订单状态不能发货'
      };
      return;
    }

    // 检查是否已有物流信息
    const [existingShipping] = await db.query(
      'SELECT * FROM shipping WHERE order_id = ?',
      [order_id]
    );

    if (existingShipping.length > 0) {
      // 更新物流信息
      await db.query(
        'UPDATE shipping SET company = ?, tracking_number = ?, status = 1, shipping_time = NOW() WHERE order_id = ?',
        [company, tracking_number, order_id]
      );
    } else {
      // 创建物流信息
      await db.query(
        'INSERT INTO shipping (order_id, company, tracking_number, status, shipping_time) VALUES (?, ?, ?, 1, NOW())',
        [order_id, company, tracking_number]
      );
    }

    // 更新订单状态为待收货
    await db.query(
      'UPDATE orders SET status = 2 WHERE id = ?',
      [order_id]
    );

    ctx.body = {
      success: true,
      message: '发货成功'
    };
  } catch (error) {
    console.error('发货失败:', error);
    ctx.body = {
      success: false,
      message: '发货失败',
      error: error.message
    };
  }
};

/**
 * 查询物流信息（小程序端）
 */
exports.getShippingInfo = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { order_id } = ctx.params;

  try {
    // 验证订单是否属于当前用户
    const [orders] = await db.query(
      'SELECT id FROM orders WHERE id = ? AND user_id = ?',
      [order_id, userId]
    );

    if (orders.length === 0) {
      ctx.body = {
        success: false,
        message: '订单不存在'
      };
      return;
    }

    // 查询物流信息
    const [shipping] = await db.query(
      'SELECT * FROM shipping WHERE order_id = ?',
      [order_id]
    );

    if (shipping.length === 0) {
      ctx.body = {
        success: true,
        data: null,
        message: '暂无物流信息'
      };
      return;
    }

    ctx.body = {
      success: true,
      data: shipping[0]
    };
  } catch (error) {
    console.error('查询物流信息失败:', error);
    ctx.body = {
      success: false,
      message: '查询物流信息失败',
      error: error.message
    };
  }
};
