const Router = require('koa-router');
const auth = require('../middlewares/auth');
const authController = require('../controllers/auth');
const userController = require('../controllers/user');
const productController = require('../controllers/product');
const cartController = require('../controllers/cart');
const orderController = require('../controllers/order');
const addressController = require('../controllers/address');
const couponController = require('../controllers/coupon');
const reviewController = require('../controllers/review');
const refundController = require('../controllers/refund');
const categoryController = require('../controllers/category');
const statisticsController = require('../controllers/statistics');
const shippingController = require('../controllers/shipping');
const db = require('../config/database');

const router = new Router({
  prefix: '/api'
});

// 用户相关
router.post('/auth/login', authController.login);
router.post('/auth/password-login', authController.passwordLogin);
router.post('/auth/register', authController.register);
router.post('/auth/reset-password', authController.resetPassword);
router.post('/auth/change-password', auth, authController.changePassword);
router.get('/user/info', auth, authController.getUserInfo);
router.put('/user/info', auth, authController.updateUserInfo);

// 商品相关
router.get('/home/banner', productController.getBanners);
router.get('/home/categories', productController.getCategories);
router.get('/products', productController.getProducts);
router.get('/products/:id', productController.getProductDetail);
router.get('/products/:id/reviews', productController.getProductReviews);

// 管理后台：商品管理（需要在 /products/:id 之前定义）
router.post('/admin/products', auth, productController.createProduct);
router.put('/admin/products/:id', auth, productController.updateProduct);
router.delete('/admin/products/:id', auth, productController.deleteProduct);

// 购物车相关
router.get('/cart', auth, cartController.getCart);
router.post('/cart', auth, cartController.addToCart);
router.put('/cart/:id', auth, cartController.updateCartItem);
router.put('/cart/toggle/:id', auth, cartController.toggleCartItem);
router.put('/cart/toggle-all', auth, cartController.toggleAllCartItems);
router.delete('/cart/:id', auth, cartController.deleteCartItem);
router.delete('/cart', auth, cartController.clearCart);

// 订单相关
router.post('/orders', auth, orderController.createOrder);
router.get('/orders', auth, orderController.getOrders);
router.get('/orders/:id', auth, orderController.getOrderDetail);
router.get('/admin/orders/:id', auth, orderController.getAdminOrderDetail);
router.post('/orders/:id/confirm', auth, orderController.confirmOrder);
router.post('/orders/:id/cancel', auth, orderController.cancelOrder);
router.post('/payment/create', auth, orderController.createPayment);
router.post('/payment/notify', orderController.paymentNotify);
router.get('/payment/status/:orderId', auth, orderController.queryPaymentStatus);

// 地址相关
router.get('/addresses', auth, addressController.getAddresses);
router.post('/addresses', auth, addressController.addAddress);
router.put('/addresses/:id', auth, addressController.updateAddress);
router.delete('/addresses/:id', auth, addressController.deleteAddress);
router.put('/addresses/:id/default', auth, addressController.setDefaultAddress);

// 优惠券相关
router.get('/coupons', auth, couponController.getMyCoupons);
router.get('/coupons/available', auth, couponController.getAvailableCoupons);
router.post('/coupons/claim', auth, couponController.claimCoupon);

// 优惠券管理相关（管理后台）
router.get('/admin/coupons', auth, couponController.getAdminCouponList);
router.get('/admin/coupons/:id', auth, couponController.getAdminCouponDetail);
router.post('/admin/coupons', auth, couponController.createCoupon);
router.put('/admin/coupons/:id', auth, couponController.updateCoupon);
router.delete('/admin/coupons/:id', auth, couponController.deleteCoupon);

// 评价相关
router.post('/reviews', auth, reviewController.submitReview);
router.get('/reviews/my', auth, reviewController.getMyReviews);
router.get('/reviews/pending', auth, reviewController.getPendingReviews);
router.delete('/reviews/:id', auth, reviewController.deleteReview);

// 用户管理相关（管理后台）
router.get('/admin/users', auth, userController.getUserList);
router.get('/admin/users/:id', auth, userController.getUserDetail);
router.put('/admin/users/:id', auth, userController.updateUser);
router.delete('/admin/users/:id', auth, userController.deleteUser);

// 退款/售后相关（小程序端）
router.post('/refunds', auth, refundController.createRefund);
router.get('/refunds', auth, refundController.getMyRefunds);
router.get('/refunds/:id', auth, refundController.getRefundDetail);
router.delete('/refunds/:id', auth, refundController.cancelRefund);
router.get('/shipping/:order_id', auth, refundController.getShippingInfo);

// 退款/售后相关（管理后台）
router.get('/admin/refunds', auth, refundController.getAdminRefunds);
router.get('/admin/refunds/:id', auth, refundController.getAdminRefundDetail);
router.put('/admin/refunds/:id', auth, refundController.auditRefund);

// 物流管理（管理后台）
router.post('/admin/orders/ship', auth, refundController.shipOrder);

// 分类管理相关（管理后台）
router.get('/admin/categories', auth, categoryController.getCategoryList);
router.get('/admin/categories/tree', auth, categoryController.getAllCategories);
router.get('/admin/categories/:id', auth, categoryController.getCategoryDetail);
router.post('/admin/categories', auth, categoryController.createCategory);
router.put('/admin/categories/:id', auth, categoryController.updateCategory);
router.delete('/admin/categories/:id', auth, categoryController.deleteCategory);

// 统计相关（管理后台）
router.get('/admin/statistics/overview', auth, statisticsController.getOverview);
router.get('/admin/statistics/sales-trend', auth, statisticsController.getSalesTrend);
router.get('/admin/statistics/product-ranking', auth, statisticsController.getProductRanking);
router.get('/admin/statistics/user-ranking', auth, statisticsController.getUserRanking);
router.get('/admin/statistics/order-status', auth, statisticsController.getOrderStatusDistribution);

// 运费模板相关（管理后台）
router.get('/admin/shipping-templates', auth, shippingController.getShippingTemplates);
router.get('/admin/shipping-templates/:id', auth, shippingController.getShippingTemplateDetail);
router.post('/admin/shipping-templates', auth, shippingController.createShippingTemplate);
router.put('/admin/shipping-templates/:id', auth, shippingController.updateShippingTemplate);
router.delete('/admin/shipping-templates/:id', auth, shippingController.deleteShippingTemplate);

// 运费计算（小程序端）
router.post('/shipping/calculate', auth, shippingController.calculateShipping);

// 测试路由：插入测试订单数据
router.post('/test/insert-orders', async (ctx) => {
  try {
    // 获取用户ID（从请求参数或JWT token中获取）
    let userId = ctx.state.user?.userId || ctx.request.body?.userId;

    if (!userId) {
      const [users] = await db.query('SELECT id FROM users LIMIT 1');
      if (users.length === 0) {
        ctx.body = { success: false, message: '没有用户' };
        return;
      }
      userId = users[0].id;
    }

    console.log('为用户 ID', userId, '插入测试订单');

    // 获取商品信息
    const [products] = await db.query('SELECT id, title, cover_image FROM products LIMIT 5');
    if (products.length === 0) {
      ctx.body = { success: false, message: '没有商品' };
      return;
    }

    // 插入测试订单
    const orderStatuses = [
      { status: 0, name: '待付款' },
      { status: 1, name: '待发货' },
      { status: 2, name: '待收货' },
      { status: 3, name: '已完成' },
      { status: 4, name: '已取消' }
    ];

    const insertedOrders = [];

    for (let i = 0; i < 5; i++) {
      const { status, name } = orderStatuses[i];
      const orderNo = 'ORD' + Date.now() + Math.floor(Math.random() * 1000);
      const totalAmount = (i + 1) * 99 + Math.floor(Math.random() * 100);
      const product = products[i % products.length];

      // 构建地址JSON
      const addressJson = JSON.stringify({
        name: '张三',
        phone: '13800138000',
        province: '北京市',
        city: '北京市',
        district: '朝阳区',
        detail: '建国路88号'
      });

      // 插入订单
      const [orderResult] = await db.query(
        `INSERT INTO orders (order_no, user_id, total_amount, pay_amount, status, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [orderNo, userId, totalAmount, totalAmount, status, addressJson]
      );

      const orderId = orderResult.insertId;

      // 插入订单商品
      await db.query(
        `INSERT INTO order_items (order_id, product_id, sku_id, product_title, cover_image, quantity, price)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, product.id, 1, product.title, product.cover_image, 1, totalAmount]
      );

      insertedOrders.push({
        orderNo,
        status,
        statusName: name,
        totalAmount,
        productName: product.title
      });
    }

    ctx.body = {
      success: true,
      message: '测试数据插入成功',
      data: insertedOrders
    };
  } catch (err) {
    console.error('插入测试数据失败:', err);
    ctx.body = { success: false, message: '插入失败', error: err.message };
  }
});

// 测试路由：修复admin用户
router.post('/test/fix-admin', async (ctx) => {
  try {
    const crypto = require('crypto');
    
    function hashPassword(password) {
      return crypto.createHash('md5').update(password + 'minishop_salt').digest('hex');
    }

    const [users] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      ['admin']
    );

    const hashedPassword = hashPassword('admin123');

    if (users.length === 0) {
      // 创建admin用户
      await db.query(
        'INSERT INTO users (openid, username, password, nickname, points) VALUES (?, ?, ?, ?, ?)',
        ['test_openid_admin', 'admin', hashedPassword, '管理员', 100]
      );
      ctx.body = { success: true, message: 'admin用户已创建', password: 'admin123' };
    } else {
      // 更新密码
      const user = users[0];
      await db.query(
        'UPDATE users SET password = ? WHERE username = ?',
        [hashedPassword, 'admin']
      );
      ctx.body = { 
        success: true, 
        message: 'admin用户密码已重置',
        oldPassword: user.password,
        newPassword: hashedPassword,
        loginInfo: '用户名: admin, 密码: admin123'
      };
    }
  } catch (err) {
    console.error('修复admin用户失败:', err);
    ctx.body = { success: false, message: '修复失败', error: err.message };
  }
});

// 测试路由：清理重复的测试用户
router.post('/test/cleanup-users', async (ctx) => {
  try {
    console.log('=== 查询所有测试用户 ===');
    const [users] = await db.query(
      "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%' ORDER BY id"
    );

    console.log('找到测试用户:');
    users.forEach(user => {
      console.log(`  ID: ${user.id}, OpenID: ${user.openid}`);
    });

    if (users.length > 1) {
      console.log('\n=== 开始清理 ===');
      const [result] = await db.query(
        "DELETE FROM users WHERE openid LIKE 'test_openid_%' AND openid != 'test_openid_dev_001'"
      );
      console.log(`删除了 ${result.affectedRows} 个测试用户`);

      console.log('\n=== 重置保留用户 ===');
      await db.query(
        "UPDATE users SET nickname = '测试用户', avatar = '', phone = NULL, points = 0 WHERE openid = 'test_openid_dev_001'"
      );
      console.log('已重置测试用户信息');

      console.log('\n=== 验证结果 ===');
      const [remaining] = await db.query(
        "SELECT id, openid, nickname FROM users WHERE openid LIKE 'test_openid_%'"
      );
      console.log('剩余测试用户:');
      remaining.forEach(user => {
        console.log(`  ID: ${user.id}, OpenID: ${user.openid}, 昵称: ${user.nickname}`);
      });

      ctx.body = {
        success: true,
        message: `已删除 ${result.affectedRows} 个重复用户，保留 1 个测试用户`,
        data: remaining
      };
    } else {
      ctx.body = {
        success: true,
        message: '用户已经清理过了',
        data: users
      };
    }
  } catch (err) {
    console.error('清理失败:', err);
    ctx.body = { success: false, message: '清理失败', error: err.message };
  }
});

module.exports = router;
