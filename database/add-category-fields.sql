-- 添加商品分类管理字段
USE minishop;

-- 检查categories表是否已有icon和parent_id字段,如果没有则添加
ALTER TABLE categories
ADD COLUMN IF NOT EXISTS icon varchar(255) DEFAULT NULL COMMENT '分类图标',
ADD COLUMN IF NOT EXISTS parent_id bigint DEFAULT 0 COMMENT '父分类ID,0表示顶级分类',
ADD COLUMN IF NOT EXISTS level tinyint DEFAULT 1 COMMENT '分类层级',
ADD COLUMN IF NOT EXISTS sort_order int DEFAULT 0 COMMENT '排序';

-- 更新现有分类的默认值
UPDATE categories SET sort_order = id WHERE sort_order = 0;
