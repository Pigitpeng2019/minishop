-- 添加退款/售后表
USE minishop;

-- 退款/售后申请表
CREATE TABLE IF NOT EXISTS `refunds` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
  `order_id` bigint NOT NULL COMMENT '订单ID',
  `order_item_id` bigint DEFAULT NULL COMMENT '订单明细ID',
  `user_id` bigint NOT NULL COMMENT '用户ID',
  `type` tinyint DEFAULT '0' COMMENT '类型 0仅退款 1退货退款',
  `reason` varchar(200) DEFAULT NULL COMMENT '退款原因',
  `refund_amount` decimal(10,2) NOT NULL COMMENT '退款金额',
  `status` tinyint DEFAULT '0' COMMENT '状态 0待审核 1审核通过 2审核拒绝 3退款成功 4退款失败',
  `images` text COMMENT '凭证图片JSON',
  `remark` varchar(500) DEFAULT NULL COMMENT '说明',
  `admin_remark` varchar(500) DEFAULT NULL COMMENT '管理员备注',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_order` (`order_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='退款/售后表';

-- 物流信息表
CREATE TABLE IF NOT EXISTS `shipping` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键',
  `order_id` bigint NOT NULL COMMENT '订单ID',
  `company` varchar(50) DEFAULT NULL COMMENT '物流公司',
  `tracking_number` varchar(100) DEFAULT NULL COMMENT '物流单号',
  `status` tinyint DEFAULT '0' COMMENT '状态 0待发货 1已发货 2运输中 3已签收',
  `shipping_time` datetime DEFAULT NULL COMMENT '发货时间',
  `signed_time` datetime DEFAULT NULL COMMENT '签收时间',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='物流信息表';
