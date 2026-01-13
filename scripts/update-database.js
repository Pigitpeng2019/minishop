require('dotenv').config();
const db = require('../src/config/database');

async function updateDatabase() {
  try {
    console.log('开始更新数据库...');

    // 添加分类表字段
    console.log('添加分类表字段...');
    try {
      await db.query(`
        ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS icon varchar(255) DEFAULT NULL COMMENT '分类图标',
        ADD COLUMN IF NOT EXISTS parent_id bigint DEFAULT 0 COMMENT '父分类ID,0表示顶级分类',
        ADD COLUMN IF NOT EXISTS level tinyint DEFAULT 1 COMMENT '分类层级',
        ADD COLUMN IF NOT EXISTS sort_order int DEFAULT 0 COMMENT '排序'
      `);
      console.log('✅ 分类表字段添加成功');
    } catch (e) {
      console.log('⚠️ 分类表字段可能已存在:', e.message);
    }

    // 更新现有分类的默认值
    try {
      await db.query('UPDATE categories SET sort_order = id WHERE sort_order = 0');
      console.log('✅ 分类排序已更新');
    } catch (e) {
      console.log('⚠️ 分类排序更新失败:', e.message);
    }

    // 创建运费模板表
    console.log('创建运费模板表...');
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS shipping_templates (
          id bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
          name varchar(100) NOT NULL COMMENT '模板名称',
          type tinyint DEFAULT '0' COMMENT '类型 0按件数 1按重量 2按体积',
          default_free tinyint DEFAULT '0' COMMENT '是否包邮 0否 1是',
          free_amount decimal(10,2) DEFAULT NULL COMMENT '满额包邮金额',
          is_default tinyint DEFAULT '0' COMMENT '是否默认模板 0否 1是',
          created_at datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
          updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
          PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='运费模板表'
      `);
      console.log('✅ 运费模板表创建成功');
    } catch (e) {
      console.log('⚠️ 运费模板表创建失败:', e.message);
    }

    // 创建运费规则表
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS shipping_rules (
          id bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
          template_id bigint NOT NULL COMMENT '模板ID',
          first_unit int DEFAULT 1 COMMENT '首件/首重量',
          first_price decimal(10,2) NOT NULL COMMENT '首费',
          continue_unit int DEFAULT 1 COMMENT '续件/续重量',
          continue_price decimal(10,2) NOT NULL COMMENT '续费',
          areas text COMMENT '配送地区JSON（省份数组）',
          created_at datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
          updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
          PRIMARY KEY (id),
          KEY idx_template (template_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='运费规则表'
      `);
      console.log('✅ 运费规则表创建成功');
    } catch (e) {
      console.log('⚠️ 运费规则表创建失败:', e.message);
    }

    // 给products表添加shipping_template_id字段
    try {
      await db.query(`
        ALTER TABLE products
        ADD COLUMN IF NOT EXISTS shipping_template_id bigint DEFAULT NULL COMMENT '运费模板ID'
      `);
      console.log('✅ products表字段添加成功');
    } catch (e) {
      console.log('⚠️ products表字段可能已存在:', e.message);
    }

    // 插入默认运费模板
    try {
      const [templates] = await db.query('SELECT id FROM shipping_templates WHERE name = ?', ['默认运费模板']);
      if (templates.length === 0) {
        await db.query(`
          INSERT INTO shipping_templates (name, type, default_free, free_amount, is_default)
          VALUES ('默认运费模板', 0, 1, 99.00, 1)
        `);
        console.log('✅ 默认运费模板插入成功');

        // 插入默认运费规则
        const [result] = await db.query('SELECT id FROM shipping_templates WHERE name = ?', ['默认运费模板']);
        if (result.length > 0) {
          await db.query(`
            INSERT INTO shipping_rules (template_id, first_unit, first_price, continue_unit, continue_price, areas)
            VALUES (?, 1, 10.00, 1, 5.00, NULL)
          `, [result[0].id]);
          console.log('✅ 默认运费规则插入成功');
        }
      } else {
        console.log('ℹ️ 默认运费模板已存在');
      }
    } catch (e) {
      console.log('⚠️ 默认运费模板操作失败:', e.message);
    }

    console.log('\n✅ 数据库更新完成!');
  } catch (error) {
    console.error('❌ 数据库更新失败:', error);
    process.exit(1);
  }

  process.exit(0);
}

updateDatabase();
