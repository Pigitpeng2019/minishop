#!/usr/bin/env node

/**
 * 生成商品占位图片
 * 为不同商品生成不同颜色的占位图
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// 商品图片URL映射（使用免费的占位图服务）
const productImageUrls = {
  // 服装类
  '新款连衣裙': 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400',
  '春夏新款T恤': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
  
  // 数码类
  '无线蓝牙耳机 Pro': 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400',
  '智能手表 GT': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
  '便携式充电宝': 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400',
  '智能降噪耳机': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
  '时尚运动手表': 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400',
  '无线充电宝': 'https://images.unsplash.com/photo-1609592043389-6dfff7b2a1a6?w=400',
  '蓝牙音箱': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400',
  '智能台灯': 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400',
  
  // 美妆类
  '保湿洗面奶': 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400',
  '氨基酸洗面奶': 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400',
  
  // 食品类
  '有机大米 5kg': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
  '新鲜水果礼盒': 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400',
  '优质蜂蜜': 'https://images.unsplash.com/photo-1587049352846-4a222e784e38?w=400',
  '进口坚果大礼包': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400',
  '有机蔬菜礼盒': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400',
  
  // 生活用品
  '厨房收纳盒套装': 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400',
  '便携保温杯': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400',
  '迷你加湿器': 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400',
  '足疗': 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400',
};

// 下载图片
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    
    protocol.get(url, (response) => {
      if (response.statusCode === 200) {
        const file = fs.createWriteStream(filepath);
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      } else {
        reject(new Error(`Failed to download: ${response.statusCode}`));
      }
    }).on('error', reject);
  });
}

async function generateProductImages() {
  const imagesDir = path.join(__dirname, '..', 'public', 'uploads', 'products');
  
  // 确保目录存在
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  console.log('📦 开始生成商品图片...\n');

  // 读取.env文件获取数据库密码
  const envPath = path.join(__dirname, '..', '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  const dbPassword = envContent.match(/DB_PASSWORD=(.*)/)?.[1] || 'peter003';

  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: dbPassword,
    database: 'minishop'
  });

  try {
    const [products] = await connection.query('SELECT id, title FROM products');
    
    let downloaded = 0;
    let skipped = 0;
    
    for (const product of products) {
      const imageUrl = productImageUrls[product.title];
      
      if (imageUrl) {
        const filename = `product-${product.id}.jpg`;
        const filepath = path.join(imagesDir, filename);
        
        try {
          console.log(`⬇️  正在下载: ${product.title}...`);
          await downloadImage(imageUrl, filepath);
          
          // 更新数据库
          const newUrl = `http://192.168.0.6:3000/uploads/products/${filename}`;
          await connection.query(
            'UPDATE products SET cover_image = ? WHERE id = ?',
            [newUrl, product.id]
          );
          
          console.log(`✅ 成功: ${product.title} -> ${filename}`);
          downloaded++;
        } catch (err) {
          console.error(`❌ 失败: ${product.title} - ${err.message}`);
          skipped++;
        }
      } else {
        console.log(`⚠️  跳过: ${product.title} (未找到图片URL)`);
        skipped++;
      }
    }
    
    console.log(`\n📊 完成统计:`);
    console.log(`   ✅ 成功下载: ${downloaded} 张`);
    console.log(`   ⚠️  跳过: ${skipped} 个`);
    console.log(`\n💡 提示: 跳过的商品将继续使用当前图片\n`);
    
  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
  }
}

// 简化版：使用本地颜色占位图
async function generateColorPlaceholders() {
  console.log('🎨 使用彩色占位图方案...\n');
  
  const colors = [
    { name: 'blue', code: '#4A90E2' },
    { name: 'green', code: '#7ED321' },
    { name: 'orange', code: '#F5A623' },
    { name: 'purple', code: '#BD10E0' },
    { name: 'red', code: '#D0021B' },
    { name: 'pink', code: '#FF6B9D' },
  ];

  // 读取数据库
  const envPath = path.join(__dirname, '..', '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  const dbPassword = envContent.match(/DB_PASSWORD=(.*)/)?.[1] || 'peter003';

  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: dbPassword,
    database: 'minishop'
  });

  try {
    const [products] = await connection.query('SELECT id, title, category_id FROM products');
    
    console.log('📝 更新商品图片URL...\n');
    
    for (const product of products) {
      // 根据商品ID选择不同颜色
      const colorIndex = (product.id - 1) % colors.length;
      const color = colors[colorIndex];
      
      // 使用占位图服务
      const imageUrl = `https://via.placeholder.com/400x400/${color.code.replace('#', '')}/FFFFFF?text=${encodeURIComponent(product.title)}`;
      
      await connection.query(
        'UPDATE products SET cover_image = ? WHERE id = ?',
        [imageUrl, product.id]
      );
      
      console.log(`✅ [${product.id}] ${product.title} -> ${color.name}`);
    }
    
    console.log('\n✅ 所有商品图片URL已更新！');
    console.log('💡 刷新小程序即可看到彩色占位图\n');
    
  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  const useRealImages = args.includes('--real');
  
  if (useRealImages) {
    console.log('⚠️  注意: 从网络下载图片可能需要一些时间...\n');
    await generateProductImages();
  } else {
    console.log('💡 使用占位图方案（快速）\n');
    console.log('   如需下载真实图片，请运行: node scripts/generate-product-images.js --real\n');
    await generateColorPlaceholders();
  }
}

main().catch(console.error);
