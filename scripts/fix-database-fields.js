require('dotenv').config();
const db = require('../src/config/database');

async function fixDatabaseFields() {
  try {
    console.log('开始修复数据库字段...');

    // 添加categories表字段
    console.log('添加categories表字段...');
    try {
      await db.query('ALTER TABLE categories ADD COLUMN icon varchar(255) DEFAULT NULL COMMENT "分类图标"');
      console.log('✅ icon字段添加成功');
    } catch (e) {
      if (e.message.includes('Duplicate column name')) {
        console.log('ℹ️ icon字段已存在');
      } else {
        console.error('❌ icon字段添加失败:', e.message);
      }
    }

    try {
      await db.query('ALTER TABLE categories ADD COLUMN parent_id bigint DEFAULT 0 COMMENT "父分类ID,0表示顶级分类"');
      console.log('✅ parent_id字段添加成功');
    } catch (e) {
      if (e.message.includes('Duplicate column name')) {
        console.log('ℹ️ parent_id字段已存在');
      } else {
        console.error('❌ parent_id字段添加失败:', e.message);
      }
    }

    try {
      await db.query('ALTER TABLE categories ADD COLUMN level tinyint DEFAULT 1 COMMENT "分类层级"');
      console.log('✅ level字段添加成功');
    } catch (e) {
      if (e.message.includes('Duplicate column name')) {
        console.log('ℹ️ level字段已存在');
      } else {
        console.error('❌ level字段添加失败:', e.message);
      }
    }

    try {
      await db.query('ALTER TABLE categories ADD COLUMN sort_order int DEFAULT 0 COMMENT "排序"');
      console.log('✅ sort_order字段添加成功');
    } catch (e) {
      if (e.message.includes('Duplicate column name')) {
        console.log('ℹ️ sort_order字段已存在');
      } else {
        console.error('❌ sort_order字段添加失败:', e.message);
      }
    }

    // 添加products表字段
    console.log('\n添加products表字段...');
    try {
      await db.query('ALTER TABLE products ADD COLUMN shipping_template_id bigint DEFAULT NULL COMMENT "运费模板ID"');
      console.log('✅ shipping_template_id字段添加成功');
    } catch (e) {
      if (e.message.includes('Duplicate column name')) {
        console.log('ℹ️ shipping_template_id字段已存在');
      } else {
        console.error('❌ shipping_template_id字段添加失败:', e.message);
      }
    }

    console.log('\n✅ 数据库字段修复完成!');
  } catch (error) {
    console.error('❌ 数据库修复失败:', error);
    process.exit(1);
  }

  process.exit(0);
}

fixDatabaseFields();
