const crypto = require('crypto');

// 测试密码加密
const password = 'test123';
const salt = 'minishop_salt';
const hashed = crypto.createHash('md5').update(password + salt).digest('hex');

console.log('原始密码:', password);
console.log('盐值:', salt);
console.log('加密后的密码:', hashed);
console.log('');
console.log('SQL INSERT 语句:');
console.log(`INSERT INTO users (openid, username, password, nickname, points) VALUES ('test_openid_admin', 'admin', '${hashed}', '张三', 100);`);
// 输出示例结果                     id
// 主键/bigint
// *openid
// 微信openid/varchar(128)
// username
// varchar(50)
// password
// varchar(255)
// nickname
// 昵称/varchar(100)
// avatar
// 头像URL/varchar(500)
// phone
// 手机号/varchar(20)
// points
// 积分/int
// created_at
// 创建时间/datetime
// updated_at
// 更                  

// 53	test_openid_user001	user001	6ad14ba9986e3615423dfca256d04e3f	张三
//node add-category-products.js. test-password-hash.js.   2f90234d302e960e1aa5264c16c844ab

node -e "const crypto = require('crypto'); function hashPassword(p) { return crypto.createHash('md5').update(p + 'minishop_salt').digest('hex'); } console.log('user001 密码测试:'); console.log('数据库密码: 1f8dbff35e273808be1b121a2f450066'); console.log('admin123 加密后:', hashPassword('admin123')); console.log('123456 加密后:', hashPassword('123456')); console.log('张三 加密后:', hashPassword('张三')); "