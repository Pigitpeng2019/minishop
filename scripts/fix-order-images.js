#!/usr/bin/env node

/**
 * 修复订单项目中的图片URL
 * 将 via.placeholder 和旧IP地址的图片更新为当前商品的封面图
 */

const mysql = require('mysql2/promise');
const os = require('os');

// 获取本机IP地址
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

async function fixOrderImages() {
  const localIP = getLocalIP();
  console.log(`\n🌐 当前IP地址: ${localIP}`);
  
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  console.log('✅ 数据库连接成功\n');

  try {
    // 1. 获取所有需要更新的订单项
    const [orderItems] = await connection.execute(`
      SELECT oi.id, oi.product_id, oi.cover_image, p.cover_image as product_image
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.cover_image LIKE '%via.placeholder%' 
         OR oi.cover_image LIKE '%192.168.0.4%'
         OR oi.cover_image NOT LIKE CONCAT('%', ?)
    `, [localIP]);

    console.log(`📦 找到 ${orderItems.length} 条需要更新的订单项\n`);

    if (orderItems.length === 0) {
      console.log('✨ 所有订单项图片都是最新的！');
      await connection.end();
      return;
    }

    // 2. 批量更新
    let updateCount = 0;
    for (const item of orderItems) {
      if (item.product_image) {
        await connection.execute(
          'UPDATE order_items SET cover_image = ? WHERE id = ?',
          [item.product_image, item.id]
        );
        updateCount++;
        console.log(`  ✓ 订单项 #${item.id}: ${item.cover_image} → ${item.product_image}`);
      } else {
        console.log(`  ⚠️  订单项 #${item.id}: 商品不存在，跳过`);
      }
    }

    console.log(`\n✅ 成功更新 ${updateCount} 条订单项图片`);
    console.log(`📍 新的服务器地址: http://${localIP}:3000\n`);

  } catch (error) {
    console.error('❌ 错误:', error.message);
  } finally {
    await connection.end();
  }
}

fixOrderImages().catch(console.error);
