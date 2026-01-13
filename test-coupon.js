const db = require('./src/config/database');

(async () => {
  try {
    const userId = 52;
    const now = new Date();

    const [coupons] = await db.query(
      `SELECT c.id, c.name, c.type, c.min_amount, c.discount_amount,
             c.start_time, c.end_time,
             (c.total_count - c.used_count) as remaining
      FROM user_coupons uc
      LEFT JOIN coupons c ON uc.coupon_id = c.id
      WHERE uc.user_id = ?
        AND uc.status = 0
        AND c.start_time <= ?
        AND c.end_time >= ?
      ORDER BY c.end_time ASC`,
      [userId, now, now]
    );

    console.log('可用优惠券:', JSON.stringify(coupons, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('错误:', err);
    process.exit(1);
  }
})();
