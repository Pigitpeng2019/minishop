const db = require('../config/database');

/**
 * 获取统计数据概览
 */
exports.getOverview = async (ctx) => {
  try {
    // 总订单数
    const [orderCount] = await db.query('SELECT COUNT(*) as count FROM orders');

    // 总销售额
    const [totalSales] = await db.query(
      'SELECT SUM(pay_amount) as total FROM orders WHERE status != 4'
    );

    // 总用户数
    const [userCount] = await db.query('SELECT COUNT(*) as count FROM users');

    // 总商品数
    const [productCount] = await db.query('SELECT COUNT(*) as count FROM products');

    // 待处理订单数
    const [pendingOrders] = await db.query('SELECT COUNT(*) as count FROM orders WHERE status = 1');

    // 待审核退款数
    const [pendingRefunds] = await db.query('SELECT COUNT(*) as count FROM refunds WHERE status = 0');

    // 今日订单数
    const [todayOrders] = await db.query(
      'SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()'
    );

    // 今日销售额
    const [todaySales] = await db.query(
      'SELECT SUM(pay_amount) as total FROM orders WHERE DATE(created_at) = CURDATE() AND status != 4'
    );

    ctx.body = {
      success: true,
      data: {
        totalOrders: orderCount[0].count,
        totalSales: totalSales[0].total || 0,
        totalUsers: userCount[0].count,
        totalProducts: productCount[0].count,
        pendingOrders: pendingOrders[0].count,
        pendingRefunds: pendingRefunds[0].count,
        todayOrders: todayOrders[0].count,
        todaySales: todaySales[0].total || 0
      }
    };
  } catch (error) {
    console.error('获取统计数据失败:', error);
    ctx.body = {
      success: false,
      message: '获取统计数据失败',
      error: error.message
    };
  }
};

/**
 * 获取销售趋势数据
 */
exports.getSalesTrend = async (ctx) => {
  const { days = 7 } = ctx.query;
  const limit = Math.min(parseInt(days), 90);

  try {
    const [trend] = await db.query(
      `SELECT
        DATE(created_at) as date,
        COUNT(*) as order_count,
        SUM(pay_amount) as sales_amount
       FROM orders
       WHERE status != 4 AND created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
      [limit]
    );

    // 填充缺失的日期
    const result = [];
    const today = new Date();
    for (let i = limit - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const found = trend.find(t => t.date === dateStr);
      result.push({
        date: dateStr,
        order_count: found ? found.order_count : 0,
        sales_amount: found ? parseFloat(found.sales_amount) : 0
      });
    }

    ctx.body = {
      success: true,
      data: result
    };
  } catch (error) {
    console.error('获取销售趋势失败:', error);
    ctx.body = {
      success: false,
      message: '获取销售趋势失败',
      error: error.message
    };
  }
};

/**
 * 获取商品销量排行
 */
exports.getProductRanking = async (ctx) => {
  const { limit = 10 } = ctx.query;
  const top = Math.min(parseInt(limit), 50);

  try {
    const [ranking] = await db.query(
      `SELECT
        p.id,
        p.title,
        p.cover_image,
        MIN(sku.price) as price,
        COALESCE(SUM(oi.quantity), 0) as total_quantity,
        COALESCE(SUM(oi.quantity * oi.price), 0) as total_sales,
        COALESCE(COUNT(DISTINCT o.id), 0) as order_count
       FROM products p
       LEFT JOIN product_skus sku ON p.id = sku.product_id
       LEFT JOIN order_items oi ON p.id = oi.product_id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 4
       GROUP BY p.id
       ORDER BY total_quantity DESC
       LIMIT ?`,
      [top]
    );

    ctx.body = {
      success: true,
      data: ranking
    };
  } catch (error) {
    console.error('获取商品排行失败:', error);
    ctx.body = {
      success: false,
      message: '获取商品排行失败',
      error: error.message
    };
  }
};

/**
 * 获取用户排行
 */
exports.getUserRanking = async (ctx) => {
  const { limit = 10 } = ctx.query;
  const top = Math.min(parseInt(limit), 50);

  try {
    const [ranking] = await db.query(
      `SELECT
        u.id,
        u.nickname,
        u.avatar,
        COALESCE(COUNT(DISTINCT o.id), 0) as order_count,
        COALESCE(SUM(o.pay_amount), 0) as total_spent,
        COALESCE(SUM(o.pay_amount), 0) as total_amount
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id AND o.status != 4
       GROUP BY u.id
       ORDER BY total_amount DESC
       LIMIT ?`,
      [top]
    );

    ctx.body = {
      success: true,
      data: ranking
    };
  } catch (error) {
    console.error('获取用户排行失败:', error);
    ctx.body = {
      success: false,
      message: '获取用户排行失败',
      error: error.message
    };
  }
};

/**
 * 获取订单状态分布
 */
exports.getOrderStatusDistribution = async (ctx) => {
  try {
    const [distribution] = await db.query(
      `SELECT
        status,
        COUNT(*) as count,
        SUM(pay_amount) as amount
       FROM orders
       GROUP BY status
       ORDER BY status`
    );

    const statusMap = {
      0: '待付款',
      1: '待发货',
      2: '待收货',
      3: '已完成',
      4: '已取消',
      5: '售后中'
    };

    const result = distribution.map(item => ({
      status: item.status,
      statusName: statusMap[item.status] || '未知',
      count: item.count,
      amount: parseFloat(item.amount) || 0
    }));

    ctx.body = {
      success: true,
      data: result
    };
  } catch (error) {
    console.error('获取订单状态分布失败:', error);
    ctx.body = {
      success: false,
      message: '获取订单状态分布失败',
      error: error.message
    };
  }
};

/**
 * 获取分类销售统计
 */
exports.getCategoryStatistics = async (ctx) => {
  try {
    const [stats] = await db.query(
      `SELECT
        c.id,
        c.name,
        COALESCE(COUNT(DISTINCT o.id), 0) as order_count,
        COALESCE(SUM(oi.quantity * oi.price), 0) as total_sales
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id
       LEFT JOIN order_items oi ON p.id = oi.product_id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 4
       GROUP BY c.id
       ORDER BY total_sales DESC`
    );

    ctx.body = {
      success: true,
      data: stats
    };
  } catch (error) {
    console.error('获取分类统计失败:', error);
    ctx.body = {
      success: false,
      message: '获取分类统计失败',
      error: error.message
    };
  }
};
