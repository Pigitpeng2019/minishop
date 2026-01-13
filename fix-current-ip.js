const mysql = require('mysql2/promise');
const { execSync } = require('child_process');

async function fixCurrentIP() {
  // 获取当前IP地址
  const currentIP = execSync("ifconfig | grep 'inet ' | grep -v 127.0.0.1 | awk '{print $2}' | head -1")
    .toString()
    .trim();
  
  console.log(`🌐 当前IP地址: ${currentIP}`);
  
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  console.log('✅ 数据库连接成功');

  try {
    const newServerUrl = `http://${currentIP}:3000`;
    const oldIPs = ['192.168.0.4', '192.168.0.6', '192.168.0.5', '192.168.0.7'];

    // 更新轮播图URL
    for (const oldIP of oldIPs) {
      await connection.query(`
        UPDATE banners 
        SET image = REPLACE(image, 'http://${oldIP}:3000', ?)
        WHERE image LIKE 'http://${oldIP}:3000%'
      `, [newServerUrl]);
    }
    console.log('✅ 轮播图URL已更新');

    // 更新商品图片URL
    for (const oldIP of oldIPs) {
      await connection.query(`
        UPDATE products 
        SET cover_image = REPLACE(cover_image, 'http://${oldIP}:3000', ?)
        WHERE cover_image LIKE 'http://${oldIP}:3000%'
      `, [newServerUrl]);
    }
    console.log('✅ 商品图片URL已更新');

    // 查看更新结果
    const [banners] = await connection.query('SELECT id, image FROM banners');
    console.log('\n📢 轮播图:');
    banners.forEach(b => console.log(`  - ${b.image}`));

    const [products] = await connection.query('SELECT id, title, cover_image FROM products LIMIT 10');
    console.log('\n📦 商品图片:');
    products.forEach(p => console.log(`  - [${p.id}] ${p.title}: ${p.cover_image}`));

    console.log('\n✅ 所有URL已更新为:', newServerUrl);

  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
    console.log('\n✅ 数据库连接已关闭');
  }
}

fixCurrentIP().catch(console.error);
