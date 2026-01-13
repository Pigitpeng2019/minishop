const db = require('./src/config/database');

async function fixImageUrls() {
  try {
    console.log('开始修复图片 URL...');

    // 修复 banners 表的图片 URL
    const [banners] = await db.query('SELECT * FROM banners');
    console.log('当前 banners 表中的图片:');
    banners.forEach(b => console.log(b.image));

    await db.query(
      "UPDATE banners SET image = REPLACE(image, 'https://localhost:3000', 'http://localhost:3000') WHERE image LIKE 'https://localhost:3000%'"
    );

    const [updatedBanners] = await db.query('SELECT * FROM banners');
    console.log('修复后的 banners 表中的图片:');
    updatedBanners.forEach(b => console.log(b.image));

    console.log('✅ 图片 URL 修复完成');
    process.exit(0);
  } catch (err) {
    console.error('❌ 修复失败:', err);
    process.exit(1);
  }
}

fixImageUrls();
