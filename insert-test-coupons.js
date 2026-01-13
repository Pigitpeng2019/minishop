const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'peter003',
  database: 'minishop'
};

// 生成优惠券测试数据
async function insertTestCoupons() {
  const connection = await mysql.createConnection(dbConfig);

  try {
    // 清理旧的优惠券数据
    console.log('清理旧优惠券数据...');
    await connection.execute('DELETE FROM user_coupons');
    await connection.execute('DELETE FROM coupons');
    console.log('✓ 已清理旧数据\n');

    // 生成优惠券数据
    const testCoupons = [
      {
        name: '新用户专享券',
        type: 0,
        min_amount: 50.00,
        discount_amount: 10.00,
        total_count: 1000,
        used_count: 156,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-12-31')
      },
      {
        name: '满100减20',
        type: 0,
        min_amount: 100.00,
        discount_amount: 20.00,
        total_count: 500,
        used_count: 89,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-06-30')
      },
      {
        name: '满200减50',
        type: 0,
        min_amount: 200.00,
        discount_amount: 50.00,
        total_count: 300,
        used_count: 45,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-12-31')
      },
      {
        name: '无门槛5元券',
        type: 1,
        min_amount: 0.00,
        discount_amount: 5.00,
        total_count: 2000,
        used_count: 342,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-03-31')
      },
      {
        name: 'VIP专属券',
        type: 0,
        min_amount: 300.00,
        discount_amount: 80.00,
        total_count: 100,
        used_count: 23,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-12-31')
      },
      {
        name: '周末特惠券',
        type: 0,
        min_amount: 80.00,
        discount_amount: 15.00,
        total_count: 800,
        used_count: 67,
        start_time: new Date('2026-01-06'),
        end_time: new Date('2026-12-31')
      },
      {
        name: '新人礼包券',
        type: 1,
        min_amount: 0.00,
        discount_amount: 20.00,
        total_count: 5000,
        used_count: 1245,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-12-31')
      },
      {
        name: '满500减100',
        type: 0,
        min_amount: 500.00,
        discount_amount: 100.00,
        total_count: 200,
        used_count: 34,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-06-30')
      },
      {
        name: '春节特惠券',
        type: 0,
        min_amount: 150.00,
        discount_amount: 30.00,
        total_count: 600,
        used_count: 0,
        start_time: new Date('2026-02-01'),
        end_time: new Date('2026-02-28')
      },
      {
        name: '清仓大促券',
        type: 1,
        min_amount: 0.00,
        discount_amount: 15.00,
        total_count: 1500,
        used_count: 0,
        start_time: new Date('2026-01-01'),
        end_time: new Date('2026-01-31')
      }
    ];

    // 插入优惠券
    console.log('插入优惠券数据...\n');
    for (const coupon of testCoupons) {
      const [result] = await connection.execute(
        'INSERT INTO coupons (name, type, min_amount, discount_amount, total_count, used_count, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          coupon.name,
          coupon.type,
          coupon.min_amount,
          coupon.discount_amount,
          coupon.total_count,
          coupon.used_count,
          coupon.start_time,
          coupon.end_time
        ]
      );

      const typeText = coupon.type === 0 ? '满减' : '无门槛';
      const condition = coupon.type === 0 ? `满¥${coupon.min_amount.toFixed(2)}` : '无门槛';
      console.log(`✓ 插入优惠券: ${coupon.name} (${condition}, 减¥${coupon.discount_amount.toFixed(2)})`);
    }

    // 查询所有优惠券
    const [coupons] = await connection.execute(
      'SELECT id, name, type, min_amount, discount_amount, total_count, used_count, start_time, end_time FROM coupons ORDER BY id'
    );

    console.log('\n' + '='.repeat(100));
    console.log('优惠券列表:');
    console.log('='.repeat(100));
    coupons.forEach(c => {
      const typeText = c.type === 0 ? '满减' : '无门槛';
      const condition = c.type === 0 ? `满¥${parseFloat(c.min_amount).toFixed(2)}` : '无门槛';
      const remaining = c.total_count - c.used_count;
      const startDate = new Date(c.start_time).toISOString().split('T')[0];
      const endDate = new Date(c.end_time).toISOString().split('T')[0];
      console.log(
        `ID: ${c.id} | ${c.name.padEnd(12)} | ${typeText} | ${condition} | 减¥${parseFloat(c.discount_amount).toFixed(2)} | ` +
        `剩余: ${remaining}/${c.total_count} | 有效期: ${startDate} ~ ${endDate}`
      );
    });
    console.log('='.repeat(100));
    console.log(`\n总计 ${coupons.length} 张优惠券`);

  } catch (error) {
    console.error('插入优惠券数据失败:', error.message);
  } finally {
    await connection.end();
  }
}

// 执行插入
insertTestCoupons();
