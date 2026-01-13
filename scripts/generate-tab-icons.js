#!/usr/bin/env node

/**
 * 生成底部导航栏图标
 * 使用 Canvas 绘制简洁现代的图标
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');

const iconSize = 81; // 推荐尺寸 81x81
const outputDir = path.join(__dirname, '../miniprogram/images/tab');

// 确保输出目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 图标配置
const icons = [
  {
    name: 'home',
    draw: (ctx, color) => {
      // 房子图标
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      // 屋顶
      ctx.beginPath();
      ctx.moveTo(20, 42);
      ctx.lineTo(40.5, 22);
      ctx.lineTo(61, 42);
      ctx.stroke();
      
      // 房子主体
      ctx.beginPath();
      ctx.rect(25, 38, 31, 26);
      ctx.stroke();
      
      // 门
      ctx.beginPath();
      ctx.rect(35, 50, 11, 14);
      ctx.stroke();
    }
  },
  {
    name: 'category',
    draw: (ctx, color) => {
      // 分类网格图标
      ctx.fillStyle = color;
      const size = 12;
      const gap = 6;
      const startX = 24;
      const startY = 24;
      
      // 2x2 网格
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
          const x = startX + col * (size + gap);
          const y = startY + row * (size + gap);
          ctx.beginPath();
          ctx.roundRect(x, y, size, size, 3);
          ctx.fill();
        }
      }
    }
  },
  {
    name: 'cart',
    draw: (ctx, color) => {
      // 购物车图标
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      // 购物车主体
      ctx.beginPath();
      ctx.moveTo(24, 26);
      ctx.lineTo(28, 26);
      ctx.lineTo(33, 50);
      ctx.lineTo(56, 50);
      ctx.lineTo(59, 36);
      ctx.lineTo(30, 36);
      ctx.stroke();
      
      // 轮子
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(36, 58, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(52, 58, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  {
    name: 'mine',
    draw: (ctx, color) => {
      // 用户图标
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      
      // 头部
      ctx.beginPath();
      ctx.arc(40.5, 30, 8, 0, Math.PI * 2);
      ctx.stroke();
      
      // 身体
      ctx.beginPath();
      ctx.arc(40.5, 60, 16, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
  }
];

// 生成图标
icons.forEach(icon => {
  // 普通状态 - 灰色
  const canvas1 = createCanvas(iconSize, iconSize);
  const ctx1 = canvas1.getContext('2d');
  icon.draw(ctx1, '#999999');
  const buffer1 = canvas1.toBuffer('image/png');
  fs.writeFileSync(path.join(outputDir, `${icon.name}.png`), buffer1);
  console.log(`✅ 生成图标: ${icon.name}.png`);
  
  // 选中状态 - 紫色渐变（实际是单色，因为小程序不支持渐变）
  const canvas2 = createCanvas(iconSize, iconSize);
  const ctx2 = canvas2.getContext('2d');
  icon.draw(ctx2, '#667eea');
  const buffer2 = canvas2.toBuffer('image/png');
  fs.writeFileSync(path.join(outputDir, `${icon.name}-active.png`), buffer2);
  console.log(`✅ 生成图标: ${icon.name}-active.png`);
});

console.log('\n🎉 所有 tabBar 图标生成完成！');
console.log(`📁 输出目录: ${outputDir}`);
