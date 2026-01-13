#!/usr/bin/env node

/**
 * 自动更新数据库中的IP地址
 * 用于网络变化后快速修复图片和接口地址
 */

const mysql = require('mysql2/promise');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function updateIPAddress() {
  // 获取当前IP地址
  const currentIP = execSync("ifconfig | grep 'inet ' | grep -v 127.0.0.1 | awk '{print $2}' | head -1")
    .toString()
    .trim();
  
  console.log('🌐 当前IP地址:', currentIP);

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

  console.log('✅ 数据库连接成功\n');

  try {
    const newServerUrl = `http://${currentIP}:3000`;
    const oldIPs = ['192.168.0.4', '192.168.0.5', '192.168.0.6', '192.168.0.7', '192.168.0.8'];

    let bannerUpdated = 0;
    let productUpdated = 0;

    // 更新轮播图URL
    for (const oldIP of oldIPs) {
      const [result] = await connection.query(`
        UPDATE banners 
        SET image = REPLACE(image, 'http://${oldIP}:3000', ?)
        WHERE image LIKE 'http://${oldIP}:3000%'
      `, [newServerUrl]);
      bannerUpdated += result.affectedRows;
    }
    
    if (bannerUpdated > 0) {
      console.log(`✅ 更新了 ${bannerUpdated} 条轮播图记录`);
    } else {
      console.log('ℹ️  轮播图URL无需更新');
    }

    // 更新商品图片URL
    for (const oldIP of oldIPs) {
      const [result] = await connection.query(`
        UPDATE products 
        SET cover_image = REPLACE(cover_image, 'http://${oldIP}:3000', ?)
        WHERE cover_image LIKE 'http://${oldIP}:3000%'
      `, [newServerUrl]);
      productUpdated += result.affectedRows;
    }
    
    if (productUpdated > 0) {
      console.log(`✅ 更新了 ${productUpdated} 条商品记录`);
    } else {
      console.log('ℹ️  商品图片URL无需更新');
    }

    // 更新小程序配置文件
    const appJsPath = path.join(__dirname, '..', 'miniprogram', 'app.js');
    if (fs.existsSync(appJsPath)) {
      let appJsContent = fs.readFileSync(appJsPath, 'utf8');
      const oldUrlMatch = appJsContent.match(/serverUrl: 'http:\/\/([0-9.]+):3000\/api'/);
      
      if (oldUrlMatch && oldUrlMatch[1] !== currentIP) {
        appJsContent = appJsContent.replace(
          /serverUrl: 'http:\/\/[0-9.]+:3000\/api'/,
          `serverUrl: 'http://${currentIP}:3000/api'`
        );
        fs.writeFileSync(appJsPath, appJsContent, 'utf8');
        console.log(`✅ 已更新小程序配置: ${oldUrlMatch[1]} -> ${currentIP}`);
      } else {
        console.log('ℹ️  小程序配置无需更新');
      }
    }

    console.log('\n📍 新的服务器地址:', newServerUrl);
    console.log('📱 小程序API地址:', `${newServerUrl}/api`);
    console.log('🎨 管理后台地址: http://localhost:5173\n');

  } catch (err) {
    console.error('❌ 错误:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

updateIPAddress().catch(err => {
  console.error('❌ 执行失败:', err.message);
  process.exit(1);
});
