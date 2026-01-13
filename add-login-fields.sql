-- 为 users 表添加 username 和 password 字段
USE minishop;

-- 添加 username 字段（唯一索引）
ALTER TABLE `users` ADD COLUMN `username` VARCHAR(50) UNIQUE AFTER `openid`;

-- 添加 password 字段
ALTER TABLE `users` ADD COLUMN `password` VARCHAR(255) AFTER `username`;

-- 插入测试用户 admin
INSERT INTO `users` (`openid`, `username`, `password`, `nickname`, `points`) 
VALUES ('test_openid_admin', 'admin', MD5('admin123'), '管理员', 100)
ON DUPLICATE KEY UPDATE `password` = MD5('admin123');
