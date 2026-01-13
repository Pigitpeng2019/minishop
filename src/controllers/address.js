const db = require('../config/database');
const { success, error } = require('../utils/response');

// 获取地址列表
exports.getAddresses = async (ctx) => {
  const userId = ctx.state.user.userId;

  try {
    const [addresses] = await db.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
      [userId]
    );

    ctx.body = success(addresses);
  } catch (err) {
    ctx.body = error('获取地址列表失败');
  }
};

// 新增地址
exports.addAddress = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { receiver, phone, province, city, district, address, isDefault = 0 } = ctx.request.body;

  if (!receiver || !phone || !address) {
    ctx.body = error('请填写完整信息');
    return;
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 如果设为默认地址，先取消其他默认地址
    if (isDefault === 1) {
      await connection.query(
        'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
        [userId]
      );
    }

    const [result] = await connection.query(
      'INSERT INTO addresses (user_id, receiver, phone, province, city, district, address, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, receiver, phone, province, city, district, address, isDefault]
    );

    await connection.commit();

    // 返回新增的地址信息
    const [newAddress] = await db.query(
      'SELECT * FROM addresses WHERE id = ?',
      [result.insertId]
    );

    ctx.body = success(newAddress[0], '添加成功');
  } catch (err) {
    await connection.rollback();
    console.error('添加地址错误:', err);
    ctx.body = error('添加失败');
  } finally {
    connection.release();
  }
};

// 更新地址
exports.updateAddress = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;
  const { receiver, phone, province, city, district, address, isDefault } = ctx.request.body;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 如果设为默认地址，先取消其他默认地址
    if (isDefault === 1) {
      await connection.query(
        'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
        [userId]
      );
    }

    await connection.query(
      'UPDATE addresses SET receiver = ?, phone = ?, province = ?, city = ?, district = ?, address = ?, is_default = ? WHERE id = ? AND user_id = ?',
      [receiver, phone, province, city, district, address, isDefault, id, userId]
    );

    await connection.commit();

    // 返回更新后的地址信息
    const [updatedAddress] = await db.query(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    ctx.body = success(updatedAddress[0], '更新成功');
  } catch (err) {
    await connection.rollback();
    ctx.body = error('更新失败');
  } finally {
    connection.release();
  }
};

// 删除地址
exports.deleteAddress = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  try {
    await db.query(
      'DELETE FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    ctx.body = success(null, '删除成功');
  } catch (err) {
    ctx.body = error('删除失败');
  }
};

// 设置默认地址
exports.setDefaultAddress = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { id } = ctx.params;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 取消其他默认地址
    await connection.query(
      'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
      [userId]
    );

    // 设置新的默认地址
    await connection.query(
      'UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    await connection.commit();

    ctx.body = success(null, '设置成功');
  } catch (err) {
    await connection.rollback();
    ctx.body = error('设置失败');
  } finally {
    connection.release();
  }
};
