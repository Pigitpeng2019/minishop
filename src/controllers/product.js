const db = require('../config/database');
const { success, error } = require('../utils/response');

// 临时修复：将 HTTPS 图片 URL 改为 HTTP
async function fixImageUrls() {
  try {
    // 修复 banners
    await db.query(
      "UPDATE banners SET image = REPLACE(image, 'https://localhost:3000', 'http://localhost:3000') WHERE image LIKE 'https://localhost:3000%'"
    );
    console.log('✅ 已修复 banners 图片 URL');

    // 修复 products
    await db.query(
      "UPDATE products SET cover_image = REPLACE(cover_image, 'https://localhost:3000', 'http://localhost:3000') WHERE cover_image LIKE 'https://localhost:3000%'"
    );
    console.log('✅ 已修复 products 图片 URL');

    return true;
  } catch (err) {
    console.error('❌ 修复图片 URL 失败:', err);
    return false;
  }
}

// 自动执行修复（只执行一次）
if (!global.__imageUrlsFixed__) {
  global.__imageUrlsFixed__ = true;
  fixImageUrls();
}

// 获取轮播图
exports.getBanners = async (ctx) => {
  try {
    const [banners] = await db.query(
      'SELECT * FROM banners WHERE status = 1 ORDER BY sort_order ASC'
    );

    // 处理图片URL，确保返回完整路径
    const baseUrl = process.env.BASE_URL || `http://${ctx.request.header.host || 'localhost:3000'}`;
    banners.forEach(banner => {
      if (banner.image && !banner.image.startsWith('http')) {
        // 如果是相对路径，转换为完整URL
        if (banner.image.startsWith('/')) {
          banner.image = baseUrl + banner.image;
        } else {
          banner.image = baseUrl + '/' + banner.image;
        }
      }
    });

    ctx.body = success(banners);
  } catch (err) {
    ctx.body = error('获取轮播图失败');
  }
};

// 获取分类列表
exports.getCategories = async (ctx) => {
  try {
    const [categories] = await db.query(
      'SELECT * FROM categories WHERE status = 1 ORDER BY sort_order ASC'
    );

    ctx.body = success(categories);
  } catch (err) {
    ctx.body = error('获取分类失败');
  }
};

// 获取商品列表
exports.getProducts = async (ctx) => {
  const { categoryId, keyword, sort, page = 1, pageSize = 10, all = false } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    // 如果是管理后台请求（all=true），不限制状态；否则只返回上架商品
    let sql = all === 'true' || all === true
      ? 'SELECT p.*, MIN(s.price) as min_price FROM products p LEFT JOIN product_skus s ON p.id = s.product_id WHERE 1=1'
      : 'SELECT p.*, MIN(s.price) as min_price FROM products p LEFT JOIN product_skus s ON p.id = s.product_id WHERE p.status = 1';
    const params = [];

    // 分类筛选
    if (categoryId) {
      sql += ' AND p.category_id = ?';
      params.push(categoryId);
    }

    // 关键词搜索
    if (keyword) {
      sql += ' AND p.title LIKE ?';
      params.push(`%${keyword}%`);
    }

    sql += ' GROUP BY p.id';

    // 排序
    switch (sort) {
      case 'price_asc':
        sql += ' ORDER BY min_price ASC';
        break;
      case 'price_desc':
        sql += ' ORDER BY min_price DESC';
        break;
      case 'sales':
        sql += ' ORDER BY p.sales DESC';
        break;
      case 'rating':
        sql += ' ORDER BY p.rating DESC';
        break;
      default:
        sql += ' ORDER BY p.created_at DESC';
    }

    // 分页
    sql += ' LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    const [products] = await db.query(sql, params);

    // 处理图片URL，确保返回完整路径
    const baseUrl = process.env.BASE_URL || `http://${ctx.request.header.host || 'localhost:3000'}`;
    products.forEach(product => {
      if (product.cover_image && !product.cover_image.startsWith('http')) {
        // 如果是相对路径，转换为完整URL
        if (product.cover_image.startsWith('/')) {
          product.cover_image = baseUrl + product.cover_image;
        } else {
          product.cover_image = baseUrl + '/' + product.cover_image;
        }
      }
    });

    // 获取总数
    let countSql = all === 'true' || all === true
      ? 'SELECT COUNT(DISTINCT p.id) as total FROM products p WHERE 1=1'
      : 'SELECT COUNT(DISTINCT p.id) as total FROM products p WHERE p.status = 1';
    const countParams = [];
    if (categoryId) {
      countSql += ' AND p.category_id = ?';
      countParams.push(categoryId);
    }
    if (keyword) {
      countSql += ' AND p.title LIKE ?';
      countParams.push(`%${keyword}%`);
    }
    const [countResult] = await db.query(countSql, countParams);

    ctx.body = success({
      list: products,
      total: countResult[0].total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (err) {
    console.error('获取商品列表错误:', err);
    ctx.body = error('获取商品列表失败');
  }
};

// 获取商品详情
exports.getProductDetail = async (ctx) => {
  const { id } = ctx.params;

  try {
    // 获取商品信息
    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ? AND status = 1',
      [id]
    );

    if (products.length === 0) {
      ctx.body = error('商品不存在');
      return;
    }

    const product = products[0];

    // 处理图片URL
    const baseUrl = process.env.BASE_URL || `http://${ctx.request.header.host || 'localhost:3000'}`;
    if (product.cover_image && !product.cover_image.startsWith('http')) {
      if (product.cover_image.startsWith('/')) {
        product.cover_image = baseUrl + product.cover_image;
      } else {
        product.cover_image = baseUrl + '/' + product.cover_image;
      }
    }

    // 获取SKU列表
    const [skus] = await db.query(
      'SELECT * FROM product_skus WHERE product_id = ?',
      [id]
    );

    // 获取评价数量
    const [reviewCount] = await db.query(
      'SELECT COUNT(*) as count, AVG(rating) as avg_rating FROM reviews WHERE product_id = ?',
      [id]
    );

    ctx.body = success({
      ...product,
      skus,
      reviewCount: reviewCount[0].count,
      avgRating: reviewCount[0].avg_rating || 5.0
    });
  } catch (err) {
    ctx.body = error('获取商品详情失败');
  }
};

// 获取商品评价
exports.getProductReviews = async (ctx) => {
  const { productId } = ctx.params;
  const { page = 1, pageSize = 10, rating } = ctx.query;
  const offset = (page - 1) * pageSize;

  try {
    let sql = `SELECT r.*, u.nickname, u.avatar FROM reviews r
               LEFT JOIN users u ON r.user_id = u.id
               WHERE r.product_id = ?`;
    const params = [productId];

    if (rating) {
      sql += ' AND r.rating = ?';
      params.push(rating);
    }

    sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    const [reviews] = await db.query(sql, params);

    // 获取总数
    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM reviews WHERE product_id = ?',
      [productId]
    );

    ctx.body = success({
      list: reviews,
      total: countResult[0].total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (err) {
    ctx.body = error('获取评价失败');
  }
};

// 管理后台：创建商品
exports.createProduct = async (ctx) => {
  const { title, subtitle, cover_image, category_id, description, price, stock, status = 1 } = ctx.request.body;

  if (!title || !category_id || !price) {
    ctx.body = error('商品名称、分类和价格不能为空');
    return;
  }

  try {
    // 插入商品
    const [result] = await db.query(
      'INSERT INTO products (title, subtitle, cover_image, category_id, description, status) VALUES (?, ?, ?, ?, ?, ?)',
      [title, subtitle, cover_image, category_id, description, status]
    );

    const productId = result.insertId;

    // 插入SKU
    await db.query(
      'INSERT INTO product_skus (product_id, color, price, stock) VALUES (?, ?, ?, ?)',
      [productId, '默认', price, stock || 0]
    );

    ctx.body = success({ id: productId }, '商品添加成功');
  } catch (err) {
    console.error('创建商品失败:', err);
    ctx.body = error('创建商品失败');
  }
};

// 管理后台：更新商品
exports.updateProduct = async (ctx) => {
  const { id } = ctx.params;
  const { title, subtitle, cover_image, category_id, description, price, stock, status } = ctx.request.body;

  if (!title || !category_id) {
    ctx.body = error('商品名称和分类不能为空');
    return;
  }

  try {
    // 更新商品信息
    await db.query(
      'UPDATE products SET title = ?, subtitle = ?, cover_image = ?, category_id = ?, description = ?, status = ? WHERE id = ?',
      [title, subtitle, cover_image, category_id, description, status, id]
    );

    // 更新SKU价格和库存
    if (price !== undefined || stock !== undefined) {
      const updateFields = [];
      const params = [];

      if (price !== undefined) {
        updateFields.push('price = ?');
        params.push(price);
      }
      if (stock !== undefined) {
        updateFields.push('stock = ?');
        params.push(stock);
      }

      params.push(id);
      await db.query(
        `UPDATE product_skus SET ${updateFields.join(', ')} WHERE product_id = ?`,
        params
      );
    }

    ctx.body = success(null, '商品更新成功');
  } catch (err) {
    console.error('更新商品失败:', err);
    ctx.body = error('更新商品失败');
  }
};

// 管理后台：删除商品
exports.deleteProduct = async (ctx) => {
  const { id } = ctx.params;

  try {
    // 删除商品SKU
    await db.query('DELETE FROM product_skus WHERE product_id = ?', [id]);

    // 删除商品
    await db.query('DELETE FROM products WHERE id = ?', [id]);

    ctx.body = success(null, '商品删除成功');
  } catch (err) {
    console.error('删除商品失败:', err);
    ctx.body = error('删除商品失败');
  }
};
