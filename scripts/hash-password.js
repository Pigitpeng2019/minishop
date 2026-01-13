const crypto = require('crypto');

/**
 * 密码加密函数
 * 使用 MD5 + 固定盐值 'minishop_salt'
 */
function hashPassword(password) {
  return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
}

// 获取命令行参数
const password = process.argv[2];

if (!password) {
  console.log('用法: node hash-password.js "密码"');
  console.log('示例: node hash-password.js "admin123"');
  process.exit(1);
}

console.log('原始密码:', password);
console.log('加密后密码:', hashPassword(password));
console.log('');
console.log('SQL 示例:');
console.log(`UPDATE users SET password = '${hashPassword(password)}' WHERE username = 'your_username';`);
