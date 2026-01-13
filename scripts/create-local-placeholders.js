#!/usr/bin/env node

/**
 * 创建本地占位图片
 * 生成带有商品名称的彩色占位图
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');
const mysql = require('mysql2/promise');

// 颜色配置
const colors = [
  { name: 'blue', bg: '#4A90E2', text: '#FFFFFF' },
  { name: 'green', bg: '#7ED321', text: '#FFFFFF' },
  { name: 'orange', bg: '#F5A623', text: '#FFFFFF' },
  { name: 'purple', bg: '#BD10E0', text: '#FFFFFF' },
  { name: 'red', bg: '#D0021B', text: '#FFFFFF' },
  { name: 'pink', bg: '#FF6B9D', text: '#FFFFFF' },
];

// 创建图片
function createPlaceholderImage(text, bgColor, textColor, size = 400) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // 绘制背景
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  // 绘制文字
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // 根据文字长度调整字体大小
  const fontSize = text.length > 8 ? 40 : 50;
  ctx.font = `bold ${fontSize}px sans-serif`;

  // 文字换行
  const maxWidth = size - 40;
  const lines = wrapText(ctx, text, maxWidth);
  const lineHeight = fontSize + 10;
  const totalHeight = lines.length * lineHeight;
  const startY = (size - totalHeight) / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, size / 2, startY + index * lineHeight);
  });

  return canvas;
}

// 文字换行
function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let currentLine = '';

  for (let char of text) {
    const testLine = currentLine + char;
    const metrics = ctx.measureText(testLine);
    
    if (metrics.width > maxWidth && currentLine !== '') {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine = testLine;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

async function generateLocalPlaceholders() {
  const imagesDir = path.join(__dirname, '..', 'public', 'uploads', 'products');
  
  // 确保目录存在
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  console.log('🎨 开始生成本地商品占位图...\n');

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
    const [products] = await connection.query('SELECT id, title FROM products ORDER BY id');
    
    console.log(`📦 找到 ${products.length} 个商品\n`);
    
    for (const product of products) {
      const colorIndex = (product.id - 1) % colors.length;
      const color = colors[colorIndex];
      
      // 创建图片
      const canvas = createPlaceholderImage(product.title, color.bg, color.text);
      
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
      
      console.log(`✅ [${product.id}] ${product.title} -> ${color.name} (${filename})`);
    }
    
    console.log(`\n✅ 成功生成 ${products.length} 张商品图片！`);
    console.log('📁 图片位置: public/uploads/products/');
    console.log('💡 刷新小程序即可看到本地图片\n');
    
  } catch (err) {
    console.error('❌ 错误:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

// 检查是否安装了 canvas 模块
try {
  require.resolve('canvas');
  generateLocalPlaceholders().catch(console.error);
} catch (e) {
  console.log('⚠️  未安装 canvas 模块，使用简化方案...\n');
  useSimplifiedApproach();
}

// 简化方案：复制现有图片
async function useSimplifiedApproach() {
  const imagesDir = path.join(__dirname, '..', 'public', 'uploads', 'products');
  const sourceImage = path.join(__dirname, '..', 'public', 'images', 'banner1.png');
  
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  console.log('📦 使用简化方案：复制示例图片...\n');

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
    const [products] = await connection.query('SELECT id, title FROM products ORDER BY id');
    
    for (const product of products) {
      const filename = `product-${product.id}.png`;
      const filepath = path.join(imagesDir, filename);
      
      // 复制图片
      fs.copyFileSync(sourceImage, filepath);
      
      // 更新数据库
      const imageUrl = `http://192.168.0.6:3000/uploads/products/${filename}`;
      await connection.query(
        'UPDATE products SET cover_image = ? WHERE id = ?',
        [imageUrl, product.id]
      );
      
      console.log(`✅ [${product.id}] ${product.title} -> ${filename}`);
    }
    
    console.log(`\n✅ 成功生成 ${products.length} 张商品图片！`);
    console.log('📁 图片位置: public/uploads/products/');
    console.log('💡 刷新小程序即可看到本地图片\n');
    
  } catch (err) {
    console.error('❌ 错误:', err.message);
  } finally {
    await connection.end();
  }
}
