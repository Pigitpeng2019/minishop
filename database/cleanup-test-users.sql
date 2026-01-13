-- 清理开发环境的测试用户
-- 只保留 openid 为 test_openid_dev_001 的测试用户

USE minishop;

-- 删除所有 openid 以 test_openid_ 开头但不等于 test_openid_dev_001 的用户
DELETE FROM users WHERE openid LIKE 'test_openid_%' AND openid != 'test_openid_dev_001';

-- 重置 test_openid_dev_001 用户的信息
UPDATE users SET 
  nickname = '测试用户',
  avatar = '',
  phone = NULL,
  points = 0
WHERE openid = 'test_openid_dev_001';

-- 确保只保留一个测试用户
SELECT id, openid, nickname, phone, points FROM users WHERE openid LIKE 'test_openid_%';
