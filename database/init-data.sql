-- 初始化测试数据

-- 插入测试用户
INSERT INTO `users` (`openid`, `nickname`, `avatar`, `points`) VALUES
('test_openid_001', '测试用户1', 'https://via.placeholder.com/100', 0),
('test_openid_002', '测试用户2', 'https://via.placeholder.com/100', 100);

-- 插入测试商品
INSERT INTO `products` (`title`, `subtitle`, `cover_image`, `category_id`, `description`, `sales`, `rating`, `status`) VALUES
('无线蓝牙耳机 Pro', '高品质音质 30小时续航', 'https://via.placeholder.com/400x400', 4, '采用最新蓝牙5.3技术，超低延迟，高保真音质。支持主动降噪，30小时超长续航。', 328, 4.8, 1),
('智能手表 GT', '健康监测 运动模式', 'https://via.placeholder.com/400x400', 4, '1.43英寸高清屏幕，支持心率、血氧监测。100+运动模式，7天超长续航。', 256, 4.7, 1),
('便携式充电宝', '20000mAh 快充', 'https://via.placeholder.com/400x400', 4, '20000mAh大容量，支持22.5W快充。双向快充，多设备兼容。', 512, 4.6, 1),
('保湿洗面奶', '温和清洁 深层补水', 'https://via.placeholder.com/400x400', 5, '温和不刺激，深层清洁同时保持肌肤水润。富含植物精华，适合所有肤质。', 189, 4.9, 1),
('氨基酸洗面奶', '控油祛痘 收缩毛孔', 'https://via.placeholder.com/400x400', 5, '温和氨基酸配方，有效控油祛痘，帮助收缩毛孔。敏感肌可用。', 267, 4.8, 1),
('有机大米 5kg', '东北大米 品质保证', 'https://via.placeholder.com/400x400', 6, '东北优质大米，一年一季，天然有机。颗粒饱满，口感香甜。', 445, 4.9, 1),
('新鲜水果礼盒', '产地直发 新鲜送达', 'https://via.placeholder.com/400x400', 6, '精选当季水果，产地直发。包含苹果、橙子、猕猴桃等，营养丰富。', 334, 4.7, 1),
('厨房收纳盒套装', '食品级PP材质 3件套', 'https://via.placeholder.com/400x400', 3, '食品级PP材质，安全无毒。密封防潮，可堆叠节省空间。', 223, 4.6, 1),
('便携保温杯', '316不锈钢 24h保温', 'https://via.placeholder.com/400x400', 3, '316不锈钢内胆，24小时长效保温保冷。500ml容量，轻便易携。', 389, 4.8, 1),
('新款连衣裙', '时尚修身 多色可选', 'https://via.placeholder.com/400x400', 1, '时尚修身设计，舒适透气面料。多色可选，适合各种场合。', 178, 4.7, 1);

-- 插入测试SKU (为前3个商品)
-- 商品1: 无线蓝牙耳机 Pro
INSERT INTO `product_skus` (`product_id`, `color`, `size`, `price`, `stock`, `sales`) VALUES
(1, '黑色', '标准版', 299.00, 100, 45),
(1, '白色', '标准版', 299.00, 80, 32),
(1, '黑色', 'Pro版', 399.00, 50, 18),
(1, '白色', 'Pro版', 399.00, 40, 15);

-- 商品2: 智能手表 GT
INSERT INTO `product_skus` (`product_id`, `color`, `size`, `price`, `stock`, `sales`) VALUES
(2, '黑色', '硅胶表带', 599.00, 80, 35),
(2, '白色', '硅胶表带', 599.00, 60, 28),
(2, '黑色', '金属表带', 699.00, 40, 12),
(2, '白色', '金属表带', 699.00, 30, 10);

-- 商品3: 便携式充电宝
INSERT INTO `product_skus` (`product_id`, `color`, `size`, `price`, `stock`, `sales`) VALUES
(3, '黑色', '20000mAh', 129.00, 150, 89),
(3, '白色', '20000mAh', 129.00, 120, 76),
(3, '黑色', '10000mAh', 89.00, 200, 123),
(3, '白色', '10000mAh', 89.00, 180, 110);

-- 商品4-10 默认SKU
INSERT INTO `product_skus` (`product_id`, `color`, `size`, `price`, `stock`, `sales`) VALUES
(4, '默认', '150ml', 59.00, 200, 45),
(5, '默认', '150ml', 79.00, 180, 38),
(6, '默认', '5kg', 89.00, 300, 145),
(7, '默认', '礼盒', 168.00, 150, 78),
(8, '默认', '3件套', 49.00, 250, 67),
(9, '默认', '500ml', 69.00, 200, 89),
(10, '默认', 'M码', 199.00, 100, 34),
(10, '默认', 'L码', 199.00, 100, 42),
(10, '默认', 'XL码', 199.00, 80, 28);

-- 插入测试轮播图
INSERT INTO `banners` (`image`, `link_type`, `link_value`, `sort_order`, `status`) VALUES
('https://via.placeholder.com/750x300/FF6B6B/FFFFFF?text=新品上市', 1, '1', 1, 1),
('https://via.placeholder.com/750x300/4ECDC4/FFFFFF?text=限时折扣', 2, 'discount', 2, 1),
('https://via.placeholder.com/750x300/45B7D1/FFFFFF?text=满减活动', 2, 'full-reduce', 3, 1);

-- 插入测试优惠券
INSERT INTO `coupons` (`name`, `type`, `min_amount`, `discount_amount`, `total_count`, `used_count`, `start_time`, `end_time`) VALUES
('新人专享券', 0, 0.00, 20.00, 1000, 50, '2024-01-01 00:00:00', '2024-12-31 23:59:59'),
('满100减10', 0, 100.00, 10.00, 500, 30, '2024-01-01 00:00:00', '2024-12-31 23:59:59'),
('满200减30', 0, 200.00, 30.00, 300, 20, '2024-01-01 00:00:00', '2024-12-31 23:59:59');

-- 插入测试收货地址
INSERT INTO `addresses` (`user_id`, `receiver`, `phone`, `province`, `city`, `district`, `address`, `is_default`) VALUES
(1, '张三', '13800138000', '广东省', '深圳市', '南山区', '科技园南路123号', 1),
(1, '张三', '13800138000', '广东省', '广州市', '天河区', '天河路456号', 0);
