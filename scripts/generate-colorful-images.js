#!/usr/bin/env node

/**
 * 使用 Canvas 生成彩色商品占位图
 * 每个商品有独特的颜色和文字显示
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');
const mysql = require('mysql2/promise');

// 商品分类颜色配置
const categoryColors = {
  1: { bg: '#FF6B9D', text: '#FFFFFF', name: '服装' },      // 粉色
  2: { bg: '#4A90E2', text: '#FFFFFF', name: '数码' },      // 蓝色
  3: { bg: '#F5A623', text: '#FFFFFF', name: '生活用品' },  // 橙色
  4: { bg: '#7ED321', text: '#FFFFFF', name: '数码家电' },  // 绿色
  5: { bg: '#BD10E0', text: '#FFFFFF', name: '美妆' },      // 紫色
  6: { bg: '#D0021B', text: '#FFFFFF', name: '食品' },      // 红色
};

// 默认颜色（如果分类不存在）
const defaultColors = [
  { bg: '#4A90E2', text: '#FFFFFF' },
  { bg: '#7ED321', text: '#FFFFFF' },
  { bg: '#F5A623', text: '#FFFFFF' },
  { bg: '#BD10E0', text: '#FFFFFF' },
  { bg: '#D0021B', text: '#FFFFFF' },
  { bg: '#FF6B9D', text: '#FFFFFF' },
];

// 创建渐变背景图片
function createProductImage(text, categoryId, productId, size = 500) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // 获取颜色配置
  const colors = categoryColors[categoryId] || defaultColors[(productId - 1) % defaultColors.length];

  // 创建渐变背景
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  const baseColor = colors.bg;
  gradient.addColorStop(0, baseColor);
  gradient.addColorStop(1, adjustBrightness(baseColor, -20));
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // 添加装饰圆形
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(size * 0.8, size * 0.2, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.2, size * 0.8, size * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // 绘制商品名称
  ctx.fillStyle = colors.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 计算字体大小
  const textLength = text.length;
  let fontSize = 60;
  if (textLength > 10) fontSize = 50;
  if (textLength > 15) fontSize = 40;
  if (textLength > 20) fontSize = 35;

  ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;

  // 文字换行处理
  const maxWidth = size * 0.8;
  const lines = wrapText(ctx, text, maxWidth);
  const lineHeight = fontSize * 1.3;
  const totalHeight = lines.length * lineHeight;
  const startY = (size - totalHeight) / 2 + lineHeight / 2;

  // 绘制文字（添加阴影效果）
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, size / 2, startY + index * lineHeight);
  });

  // 添加商品ID标签
  ctx.shadowColor = 'transparent';
  ctx.font = `bold 24px sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText(`#${productId}`, size / 2, size - 30);

  return canvas;
}

// 文字换行
function wrapText(ctx, text, maxWidth) {
  const words = text.split('');
  const lines = [];
  let currentLine = '';

  for (let word of words) {
    const testLine = currentLine + word;
    const metrics = ctx.measureText(testLine);
    
    if (metrics.width > maxWidth && currentLine !== '') {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

// 调整颜色亮度
function adjustBrightness(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  
  return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255))
    .toString(16)
    .slice(1);
}

async function generateColorfulImages() {
  const imagesDir = path.join(__dirname, '..', 'public', 'uploads', 'products');
  
  // 确保目录存在
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  console.log('🎨 开始生成彩色商品图片...\n');

  // 读取数据库配置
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
    const [products] = await connection.query('SELECT id, title, category_id FROM products ORDER BY id');
    
    console.log(`📦 找到 ${products.length} 个商品\n`);
    
    let successCount = 0;
    
    for (const product of products) {
      try {
        // 创建图片
        const canvas = createProductImage(product.title, product.category_id, product.id);
        
        // 保存图片
        const filename = `product-${product.id}.png`;
        const filepath = path.join(imagesDir, filename);
        const buffer = canvas.toBuffer('image/png');
        fs.writeFileSync(filepath, buffer);
        
        // 更新数据库
        const imageUrl = `http://192.168.0.6:3000/uploads/products/${filename}`;
        await connection.query(
          'UPDATE products SET cover_image = ? WHERE id = ?',
          [imageUrl, product.id]
        );
        
        const colorInfo = categoryColors[product.category_id] || { name: '其他' };
        console.log(`✅ [${product.id}] ${product.title} -> ${colorInfo.name} (${filename})`);
        successCount++;
      } catch (err) {
        console.error(`❌ [${product.id}] ${product.title} 失败:`, err.message);
      }
    }
    
    console.log(`\n📊 生成统计:`);
    console.log(`   ✅ 成功: ${successCount} 张`);
    console.log(`   ❌ 失败: ${products.length - successCount} 张`);
    console.log(`\n📁 图片位置: public/uploads/products/`);
    console.log(`💡 刷新小程序即可看到新的彩色图片！\n`);
    
  } catch (err) {
    console.error('❌ 错误:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

generateColorfulImages().catch(console.error);
