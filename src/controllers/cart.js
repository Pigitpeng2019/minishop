const db = require('../config/database');
const { success, error } = require('../utils/response');

// 获取购物车
exports.getCart = async (ctx) => {
  const userId = ctx.state.user.userId;

  try {
    const [cartItems] = await db.query(`
      SELECT
        c.id as cart_id,
        c.quantity,
        c.selected,
        s.id as sku_id,
        s.price,
        s.stock,
        s.color,
        s.size,
        p.id as product_id,
        p.title,
        p.cover_image,
        p.sales
      FROM cart c
      LEFT JOIN product_skus s ON c.sku_id = s.id
      LEFT JOIN products p ON s.product_id = p.id
      WHERE c.user_id = ?
    `, [userId]);

    ctx.body = success(cartItems);
  } catch (err) {
    console.error('获取购物车错误:', err);
    ctx.body = error('获取购物车失败');
  }
};

// 添加到购物车
exports.addToCart = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { skuId, quantity = 1 } = ctx.request.body;

  try {
    // 检查商品是否存在
    const [skus] = await db.query(
      'SELECT stock FROM product_skus WHERE id = ?',
      [skuId]
    );

    if (skus.length === 0) {
      ctx.body = error('商品不存在');
      return;
    }

    if (skus[0].stock < quantity) {
      ctx.body = error('库存不足');
      return;
    }

    // 检查购物车是否已有此商品
    const [existing] = await db.query(
      'SELECT * FROM cart WHERE user_id = ? AND sku_id = ?',
      [userId, skuId]
    );

    if (existing.length > 0) {
      // 更新数量
      await db.query(
        'UPDATE cart SET quantity = quantity + ?, selected = 1 WHERE user_id = ? AND sku_id = ?',
        [quantity, userId, skuId]
      );
    } else {
      // 添加新商品
      await db.query(
        'INSERT INTO cart (user_id, sku_id, quantity, selected) VALUES (?, ?, ?, 1)',
        [userId, skuId, quantity]
      );
    }

    ctx.body = success(null, '添加成功');
  } catch (err) {
    console.error('添加购物车错误:', err);
    ctx.body = error('添加失败');
  }
};

// 更新购物车数量
exports.updateCartItem = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;
  const { quantity } = ctx.request.body;

  try {
    await db.query(
      'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
      [quantity, id, userId]
    );

    ctx.body = success(null, '更新成功');
  } catch (err) {
    ctx.body = error('更新失败');
  }
};

// 选择/取消选择购物车商品
exports.toggleCartItem = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;
  const { selected } = ctx.request.body;

  try {
    await db.query(
      'UPDATE cart SET selected = ? WHERE id = ? AND user_id = ?',
      [selected, id, userId]
    );

    ctx.body = success(null, '操作成功');
  } catch (err) {
    ctx.body = error('操作失败');
  }
};

// 全选/取消全选
exports.toggleAllCartItems = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { selected } = ctx.request.body;

  try {
    await db.query(
      'UPDATE cart SET selected = ? WHERE user_id = ?',
      [selected, userId]
    );

    ctx.body = success(null, '操作成功');
  } catch (err) {
    ctx.body = error('操作失败');
  }
};

// 删除购物车商品
exports.deleteCartItem = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    await db.query(
      'DELETE FROM cart WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    ctx.body = success(null, '删除成功');
  } catch (err) {
    ctx.body = error('删除失败');
  }
};

// 清空购物车
exports.clearCart = async (ctx) => {
  const userId = ctx.state.user.userId;

  try {
    await db.query(
      'DELETE FROM cart WHERE user_id = ? AND selected = 1',
      [userId]
    );

    ctx.body = success(null, '清空成功');
  } catch (err) {
    ctx.body = error('清空失败');
  }
};
