-- 运费模板表
USE minishop;

CREATE TABLE IF NOT EXISTS `shipping_templates` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name` varchar(100) NOT NULL COMMENT '模板名称',
  `type` tinyint DEFAULT '0' COMMENT '类型 0按件数 1按重量 2按体积',
  `default_free` tinyint DEFAULT '0' COMMENT '是否包邮 0否 1是',
  `free_amount` decimal(10,2) DEFAULT NULL COMMENT '满额包邮金额',
  `is_default` tinyint DEFAULT '0' COMMENT '是否默认模板 0否 1是',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='运费模板表';

-- 运费规则表
CREATE TABLE IF NOT EXISTS `shipping_rules` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
  `template_id` bigint NOT NULL COMMENT '模板ID',
  `first_unit` int DEFAULT 1 COMMENT '首件/首重量',
  `first_price` decimal(10,2) NOT NULL COMMENT '首费',
  `continue_unit` int DEFAULT 1 COMMENT '续件/续重量',
  `continue_price` decimal(10,2) NOT NULL COMMENT '续费',
  `areas` text COMMENT '配送地区JSON（省份数组）',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_template` (`template_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='运费规则表';

-- 给products表添加shipping_template_id字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS shipping_template_id bigint DEFAULT NULL COMMENT '运费模板ID';

-- 插入默认运费模板
INSERT INTO shipping_templates (name, type, default_free, free_amount, is_default)
VALUES ('默认运费模板', 0, 1, 99.00, 1)
ON DUPLICATE KEY UPDATE id=id;

-- 插入默认运费规则
INSERT INTO shipping_rules (template_id, first_unit, first_price, continue_unit, continue_price, areas)
SELECT id, 1, 10.00, 1, 5.00, NULL FROM shipping_templates WHERE name = '默认运费模板'
ON DUPLICATE KEY UPDATE id=id;
