const db = require('../config/database');
const { success, error } = require('../utils/response');

// 获取我的优惠券
exports.getMyCoupons = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { status } = ctx.query;

  try {
    let sql = `
      SELECT uc.*, c.name, c.type, c.min_amount, c.discount_amount,
             c.start_time, c.end_time
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
    `;
    const params = [userId];

    if (status !== undefined) {
      sql += ' AND uc.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY uc.created_at DESC';

    const [coupons] = await db.query(sql, params);

    ctx.body = success(coupons);
  } catch (err) {
    ctx.body = error('获取优惠券失败');
  }
};

// 获取可用优惠券列表
exports.getAvailableCoupons = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { amount } = ctx.query;

  try {
    const now = new Date();

    // 获取用户已领取且未使用的优惠券
    let sql = `
      SELECT c.id, c.name, c.type, c.min_amount, c.discount_amount,
             c.start_time, c.end_time,
             (c.total_count - c.used_count) as remaining
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
        AND uc.status = 0
        AND c.start_time <= ?
        AND c.end_time >= ?
    `;
    const params = [userId, now, now];

    // 如果有金额，筛选可用的优惠券
    if (amount) {
      sql += ' AND (c.type = 1 OR c.min_amount <= ?)';
      params.push(amount);
    }

    sql += ' ORDER BY c.end_time ASC';

    const [coupons] = await db.query(sql, params);

    ctx.body = success(coupons);
  } catch (err) {
    ctx.body = error('获取优惠券列表失败');
  }
};

// 领取优惠券
exports.claimCoupon = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { couponId } = ctx.request.body;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 检查优惠券是否有效
    const [coupons] = await connection.query(
      'SELECT * FROM coupons WHERE id = ?',
      [couponId]
    );

    if (coupons.length === 0) {
      await connection.rollback();
      ctx.body = error('优惠券不存在');
      return;
    }

    const coupon = coupons[0];
    const now = new Date();

    if (now < coupon.start_time || now > coupon.end_time) {
      await connection.rollback();
      ctx.body = error('优惠券已过期或未开始');
      return;
    }

    if (coupon.used_count >= coupon.total_count) {
      await connection.rollback();
      ctx.body = error('优惠券已被领完');
      return;
    }

    // 检查是否已领取
    const [existing] = await connection.query(
      'SELECT * FROM user_coupons WHERE user_id = ? AND coupon_id = ?',
      [userId, couponId]
    );

    if (existing.length > 0) {
      await connection.rollback();
      ctx.body = error('您已领取过该优惠券');
      return;
    }

    // 领取优惠券
    await connection.query(
      'INSERT INTO user_coupons (user_id, coupon_id, status) VALUES (?, ?, 0)',
      [userId, couponId]
    );

    // 更新已领取数量
    await connection.query(
      'UPDATE coupons SET used_count = used_count + 1 WHERE id = ?',
      [couponId]
    );

    await connection.commit();

    ctx.body = success(null, '领取成功');
  } catch (err) {
    await connection.rollback();
    console.error('领取优惠券错误:', err);
    ctx.body = error('领取失败');
  } finally {
    connection.release();
  }
};

// ============ 管理后台优惠券接口 ============

/**
 * 获取优惠券列表（管理后台）
 */
exports.getAdminCouponList = async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = ctx.query;
    const offset = (page - 1) * pageSize;

    // 构建查询条件
    let whereClause = '';
    let params = [];

    if (keyword) {
      whereClause = 'WHERE name LIKE ?';
      params.push(`%${keyword}%`);
    }

    // 查询优惠券列表
    const [coupons] = await db.query(
      `SELECT id, name, type, min_amount, discount_amount, total_count, used_count,
              start_time, end_time, created_at
       FROM coupons
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), parseInt(offset)]
    );

    // 查询总数
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM coupons ${whereClause}`,
      params
    );

    const total = countResult[0].total;

    ctx.body = {
      success: true,
      data: {
        list: coupons,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取优惠券列表失败:', error);
    ctx.body = {
      success: false,
      message: '获取优惠券列表失败',
      error: error.message
    };
  }
};

/**
 * 获取优惠券详情
 */
exports.getAdminCouponDetail = async (ctx) => {
  try {
    const { id } = ctx.params;

    const [coupons] = await db.query(
      'SELECT * FROM coupons WHERE id = ?',
      [id]
    );

    if (coupons.length === 0) {
      ctx.body = {
        success: false,
        message: '优惠券不存在'
      };
      return;
    }

    ctx.body = {
      success: true,
      data: coupons[0]
    };
  } catch (error) {
    console.error('获取优惠券详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取优惠券详情失败',
      error: error.message
    };
  }
};

/**
 * 创建优惠券
 */
exports.createCoupon = async (ctx) => {
  try {
    const { name, type, discount_amount, min_amount, total_count, start_time, end_time } = ctx.request.body;

    // 验证必填字段
    if (!name || !discount_amount || !total_count || !start_time || !end_time) {
      ctx.body = {
        success: false,
        message: '请填写完整信息'
      };
      return;
    }

    // 如果是满减券，必须填写最低消费金额
    if (type === 0 && !min_amount) {
      ctx.body = {
        success: false,
        message: '满减券必须设置最低消费金额'
      };
      return;
    }

    const [result] = await db.query(
      'INSERT INTO coupons (name, type, min_amount, discount_amount, total_count, used_count, start_time, end_time) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      [name, type, min_amount || 0, discount_amount, total_count, start_time, end_time]
    );

    ctx.body = {
      success: true,
      message: '创建成功',
      data: { id: result.insertId }
    };
  } catch (error) {
    console.error('创建优惠券失败:', error);
    ctx.body = {
      success: false,
      message: '创建优惠券失败',
      error: error.message
    };
  }
};

/**
 * 更新优惠券
 */
exports.updateCoupon = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { name, type, discount_amount, min_amount, total_count, start_time, end_time } = ctx.request.body;

    // 检查优惠券是否存在
    const [coupons] = await db.query('SELECT id FROM coupons WHERE id = ?', [id]);
    if (coupons.length === 0) {
      ctx.body = {
        success: false,
        message: '优惠券不存在'
      };
      return;
    }

    // 构建更新字段
    const updateFields = [];
    const updateValues = [];

    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (type !== undefined) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (discount_amount !== undefined) {
      updateFields.push('discount_amount = ?');
      updateValues.push(discount_amount);
    }
    if (min_amount !== undefined) {
      updateFields.push('min_amount = ?');
      updateValues.push(min_amount);
    }
    if (total_count !== undefined) {
      updateFields.push('total_count = ?');
      updateValues.push(total_count);
    }
    if (start_time !== undefined) {
      updateFields.push('start_time = ?');
      updateValues.push(start_time);
    }
    if (end_time !== undefined) {
      updateFields.push('end_time = ?');
      updateValues.push(end_time);
    }

    if (updateFields.length === 0) {
      ctx.body = {
        success: false,
        message: '没有要更新的字段'
      };
      return;
    }

    updateValues.push(id);

    await db.query(
      `UPDATE coupons SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    ctx.body = {
      success: true,
      message: '更新成功'
    };
  } catch (error) {
    console.error('更新优惠券失败:', error);
    ctx.body = {
      success: false,
      message: '更新优惠券失败',
      error: error.message
    };
  }
};

/**
 * 删除优惠券
 */
exports.deleteCoupon = async (ctx) => {
  try {
    const { id } = ctx.params;

    // 检查优惠券是否存在
    const [coupons] = await db.query('SELECT id FROM coupons WHERE id = ?', [id]);
    if (coupons.length === 0) {
      ctx.body = {
        success: false,
        message: '优惠券不存在'
      };
      return;
    }

    // 删除优惠券（级联删除用户优惠券）
    await db.query('DELETE FROM user_coupons WHERE coupon_id = ?', [id]);
    await db.query('DELETE FROM coupons WHERE id = ?', [id]);

    ctx.body = {
      success: true,
      message: '删除成功'
    };
  } catch (error) {
    console.error('删除优惠券失败:', error);
    ctx.body = {
      success: false,
      message: '删除优惠券失败',
      error: error.message
    };
  }
};
