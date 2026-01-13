const db = require('./src/config/database');

(async () => {
  try {
    const userId = 52;

    // 为用户领取几张优惠券
    const couponIds = [14, 15, 16, 17, 18];

    for (const couponId of couponIds) {
      // 检查是否已领取
      const [existing] = await db.query(
        'SELECT * FROM user_coupons WHERE user_id = ? AND coupon_id = ?',
        [userId, couponId]
      );

      if (existing.length === 0) {
        // 领取优惠券
        await db.query(
          'INSERT INTO user_coupons (user_id, coupon_id, status) VALUES (?, ?, 0)',
          [userId, couponId]
        );

        // 更新已领取数量
        await db.query(
          'UPDATE coupons SET used_count = used_count + 1 WHERE id = ?',
          [couponId]
        );

        console.log('优惠券ID', couponId, '领取成功');
      }
    }

    console.log('优惠券领取完成');

    // 查询用户优惠券
    const [userCoupons] = await db.query('SELECT * FROM user_coupons WHERE user_id = ?', [userId]);
    console.log('用户优惠券数量:', userCoupons.length);

    process.exit(0);
  } catch (err) {
    console.error('错误:', err);
    process.exit(1);
  }
})();
