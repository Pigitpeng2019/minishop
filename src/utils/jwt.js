const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'minishop-secret-key';

// 生成JWT token
exports.generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

// 验证JWT token
exports.verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};
