const mysql = require('mysql2/promise');

async function fixImageUrls() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });

  console.log('✅ 数据库连接成功');

  try {
    const serverUrl = 'http://192.168.0.4:3000';

    // 更新轮播图URL
    await connection.query(`
      UPDATE banners
      SET image = CASE
        WHEN image LIKE '%banner1.png%' THEN ?
        WHEN image LIKE '%banner2.png%' THEN ?
        WHEN image LIKE '%via.placeholder.com%' THEN ?
        ELSE image
      END
    `, [`${serverUrl}/images/banner1.png`, `${serverUrl}/images/banner2.png`, `${serverUrl}/images/default-avatar.png`]);
    console.log('✅ 轮播图URL已更新');

    // 更新商品图片URL
    const [products] = await connection.query('SELECT id, title, cover_image FROM products');

    for (const product of products) {
      if (product.cover_image.includes('via.placeholder.com') || product.cover_image.startsWith('/')) {
        // 使用示例图片
        const newImage = `${serverUrl}/images/banner${(product.id % 2) + 1}.png`;
        await connection.query(
          'UPDATE products SET cover_image = ? WHERE id = ?',
          [newImage, product.id]
        );
        console.log(`✅ 更新商品 ${product.title}: ${newImage}`);
      }
    }

    console.log('\n✅ 所有图片URL已更新');

    // 查看更新结果
    const [banners] = await connection.query('SELECT id, image FROM banners');
    console.log('\n📢 轮播图:', banners);

    const [newProducts] = await connection.query('SELECT id, title, cover_image FROM products LIMIT 5');
    console.log('\n📦 商品图片:', newProducts);

  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
    console.log('✅ 数据库连接已关闭');
  }
}

fixImageUrls();
