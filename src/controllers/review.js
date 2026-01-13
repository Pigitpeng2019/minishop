const db = require('../config/database');
const { success, error } = require('../utils/response');

// 提交商品评价
exports.submitReview = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { orderId, productId, rating, content, images } = ctx.request.body;

  if (!orderId || !productId || !rating) {
    ctx.body = error('参数不完整');
    return;
  }

  if (rating < 1 || rating > 5) {
    ctx.body = error('评分必须在1-5之间');
    return;
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 检查订单是否存在且属于当前用户
    const [orders] = await connection.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );

    if (orders.length === 0) {
      await connection.rollback();
      ctx.body = error('订单不存在');
      return;
    }

    const order = orders[0];

    // 检查订单是否已完成
    if (order.status !== 3) {
      await connection.rollback();
      ctx.body = error('只有已完成的订单才能评价');
      return;
    }

    // 检查是否已经评价过该商品
    const [existingReviews] = await connection.query(
      'SELECT * FROM reviews WHERE order_id = ? AND product_id = ? AND user_id = ?',
      [orderId, productId, userId]
    );

    if (existingReviews.length > 0) {
      await connection.rollback();
      ctx.body = error('您已经评价过该商品');
      return;
    }

    // 检查订单中是否包含该商品
    const [orderItems] = await connection.query(
      'SELECT * FROM order_items WHERE order_id = ? AND product_id = ?',
      [orderId, productId]
    );

    if (orderItems.length === 0) {
      await connection.rollback();
      ctx.body = error('订单中不包含该商品');
      return;
    }

    // 获取用户信息
    const [users] = await connection.query(
      'SELECT nickname, avatar FROM users WHERE id = ?',
      [userId]
    );

    const user = users[0];

    // 插入评价
    const [reviewResult] = await connection.query(`
      INSERT INTO reviews (order_id, product_id, user_id, nickname, avatar, rating, content, images)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [orderId, productId, userId, user.nickname, user.avatar, rating, content, images ? JSON.stringify(images) : null]);

    const reviewId = reviewResult.insertId;

    // 更新商品评分
    const [reviews] = await connection.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE product_id = ?',
      [productId]
    );

    const avgRating = parseFloat(reviews[0].avg_rating).toFixed(1);
    const reviewCount = reviews[0].count;

    await connection.query(
      'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
      [avgRating, reviewCount, productId]
    );

    await connection.commit();

    ctx.body = success({
      id: reviewId,
      rating,
      content,
      images
    }, '评价提交成功');
  } catch (err) {
    await connection.rollback();
    console.error('提交评价错误:', err);
    ctx.body = error('提交评价失败');
  } finally {
    connection.release();
  }
};

// 获取商品评价列表
exports.getProductReviews = async (ctx) => {
  const { productId } = ctx.params;
  const { page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    // 获取评价列表
    const [reviews] = await db.query(`
      SELECT * FROM reviews
      WHERE product_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [productId, pageSize, offset]);

    // 获取总数
    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM reviews WHERE product_id = ?',
      [productId]
    );

    // 获取评价统计
    const [stats] = await db.query(`
      SELECT
        COUNT(*) as total,
        AVG(rating) as avg_rating,
        SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
        SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
        SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
        SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
        SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
      FROM reviews
      WHERE product_id = ?
    `, [productId]);

    ctx.body = success({
      list: reviews,
      total: countResult[0].total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      stats: {
        total: stats[0].total,
        avgRating: parseFloat(stats[0].avg_rating || 0).toFixed(1),
        fiveStar: stats[0].five_star || 0,
        fourStar: stats[0].four_star || 0,
        threeStar: stats[0].three_star || 0,
        twoStar: stats[0].two_star || 0,
        oneStar: stats[0].one_star || 0
      }
    });
  } catch (err) {
    console.error('获取评价列表错误:', err);
    ctx.body = error('获取评价列表失败');
  }
};

// 获取我的评价列表
exports.getMyReviews = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    const [reviews] = await db.query(`
      SELECT r.*, p.title as product_title, p.cover_image as product_image
      FROM reviews r
      LEFT JOIN products p ON r.product_id = p.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [userId, pageSize, offset]);

    // 获取总数
    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM reviews WHERE user_id = ?',
      [userId]
    );

    ctx.body = success({
      list: reviews,
      total: countResult[0].total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (err) {
    console.error('获取我的评价列表错误:', err);
    ctx.body = error('获取评价列表失败');
  }
};

// 删除评价
exports.deleteReview = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    // 检查评价是否存在且属于当前用户
    const [reviews] = await db.query(
      'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (reviews.length === 0) {
      ctx.body = error('评价不存在');
      return;
    }

    const review = reviews[0];

    // 删除评价
    await db.query('DELETE FROM reviews WHERE id = ?', [id]);

    // 更新商品评分
    const [stats] = await db.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE product_id = ?',
      [review.product_id]
    );

    const avgRating = stats[0].count > 0 ? parseFloat(stats[0].avg_rating).toFixed(1) : 0;
    const reviewCount = stats[0].count;

    await db.query(
      'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
      [avgRating, reviewCount, review.product_id]
    );

    ctx.body = success(null, '删除评价成功');
  } catch (err) {
    console.error('删除评价错误:', err);
    ctx.body = error('删除评价失败');
  }
};

// 获取待评价订单的商品
exports.getPendingReviews = async (ctx) => {
  const userId = ctx.state.user.userId;

  try {
    const [items] = await db.query(`
      SELECT DISTINCT oi.order_id, oi.product_id, p.title, p.cover_image, o.order_no
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE o.user_id = ? AND o.status = 3
      AND oi.product_id NOT IN (
        SELECT product_id FROM reviews WHERE user_id = ? AND order_id = oi.order_id
      )
      ORDER BY o.completed_at DESC
    `, [userId, userId]);

    ctx.body = success(items);
  } catch (err) {
    console.error('获取待评价商品错误:', err);
    ctx.body = error('获取待评价商品失败');
  }
};
