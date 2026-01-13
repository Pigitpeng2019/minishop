// 统一响应格式
exports.success = (data = null, message = 'success') => {
  return {
    code: 0,
    success: true,
    message,
    data
  };
};

exports.error = (message = 'error', code = -1) => {
  return {
    code,
    success: false,
    message,
    data: null
  };
};
