-- 为用户表添加登录字段
USE minishop;

-- 添加 username 和 password 字段（如果不存在）
ALTER TABLE users
ADD COLUMN IF NOT EXISTS username VARCHAR(50) DEFAULT NULL COMMENT '用户名',
ADD COLUMN IF NOT EXISTS password VARCHAR(100) DEFAULT NULL COMMENT '密码（MD5）',
ADD UNIQUE INDEX IF NOT EXISTS uk_username (username);

-- 创建测试管理员账号
-- 密码: admin123 (MD5加密后)
INSERT INTO users (openid, username, password, nickname, points, created_at)
VALUES ('test_openid_admin', 'admin', '0192023a7bbd73250516f069df18b500', '管理员', 100, NOW())
ON DUPLICATE KEY UPDATE username = 'admin', password = '0192023a7bbd73250516f069df18b500', nickname = '管理员';

-- 显示创建的用户
SELECT id, username, nickname FROM users WHERE username IS NOT NULL;
