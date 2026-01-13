const db = require('../config/database');

/**
 * 获取用户列表（管理后台）
 */
exports.getUserList = async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = ctx.query;
    const offset = (page - 1) * pageSize;

    // 构建查询条件
    let whereClause = '';
    let params = [];

    if (keyword) {
      whereClause = 'WHERE nickname LIKE ? OR phone LIKE ? OR openid LIKE ?';
      const likeKeyword = `%${keyword}%`;
      params.push(likeKeyword, likeKeyword, likeKeyword);
    }

    // 查询用户列表
    const [users] = await db.query(
      `SELECT id, openid, username, nickname, avatar, phone, points, created_at, updated_at
       FROM users
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), parseInt(offset)]
    );

    // 查询总数
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      params
    );

    const total = countResult[0].total;

    ctx.body = {
      success: true,
      data: {
        list: users,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取用户列表失败:', error);
    ctx.body = {
      success: false,
      message: '获取用户列表失败',
      error: error.message
    };
  }
};

/**
 * 获取用户详情
 */
exports.getUserDetail = async (ctx) => {
  try {
    const { id } = ctx.params;

    const [users] = await db.query(
      `SELECT id, openid, username, nickname, avatar, phone, points, created_at, updated_at
       FROM users
       WHERE id = ?`,
      [id]
    );

    if (users.length === 0) {
      ctx.body = {
        success: false,
        message: '用户不存在'
      };
      return;
    }

    // 查询用户的订单数量
    const [orderCount] = await db.query(
      'SELECT COUNT(*) as count FROM orders WHERE user_id = ?',
      [id]
    );

    // 查询用户的总消费金额
    const [totalSpent] = await db.query(
      'SELECT SUM(pay_amount) as total FROM orders WHERE user_id = ? AND status = 3',
      [id]
    );

    const user = users[0];
    user.orderCount = orderCount[0].count;
    user.totalSpent = totalSpent[0].total || 0;

    ctx.body = {
      success: true,
      data: user
    };
  } catch (error) {
    console.error('获取用户详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取用户详情失败',
      error: error.message
    };
  }
};

/**
 * 更新用户信息
 */
exports.updateUser = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { nickname, phone, points } = ctx.request.body;

    // 检查用户是否存在
    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
    if (users.length === 0) {
      ctx.body = {
        success: false,
        message: '用户不存在'
      };
      return;
    }

    // 构建更新字段
    const updateFields = [];
    const updateValues = [];

    if (nickname !== undefined) {
      updateFields.push('nickname = ?');
      updateValues.push(nickname);
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone);
    }
    if (points !== undefined) {
      updateFields.push('points = ?');
      updateValues.push(points);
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
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    ctx.body = {
      success: true,
      message: '更新成功'
    };
  } catch (error) {
    console.error('更新用户失败:', error);
    ctx.body = {
      success: false,
      message: '更新用户失败',
      error: error.message
    };
  }
};

/**
 * 删除用户
 */
exports.deleteUser = async (ctx) => {
  try {
    const { id } = ctx.params;

    // 检查用户是否存在
    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
    if (users.length === 0) {
      ctx.body = {
        success: false,
        message: '用户不存在'
      };
      return;
    }

    // 删除用户（级联删除相关数据会由数据库外键处理）
    await db.query('DELETE FROM users WHERE id = ?', [id]);

    ctx.body = {
      success: true,
      message: '删除成功'
    };
  } catch (error) {
    console.error('删除用户失败:', error);
    ctx.body = {
      success: false,
      message: '删除用户失败',
      error: error.message
    };
  }
};
