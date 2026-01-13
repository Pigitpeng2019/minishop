const db = require('../config/database');

/**
 * 获取分类列表（管理后台）
 */
exports.getCategoryList = async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword, status } = ctx.query;
    const offset = (page - 1) * pageSize;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (keyword) {
      whereClause += ' AND (name LIKE ?)';
      params.push(`%${keyword}%`);
    }

    if (status !== undefined && status !== '') {
      whereClause += ' AND status = ?';
      params.push(parseInt(status));
    }

    const [categories] = await db.query(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), parseInt(offset)]
    );

    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM categories c ${whereClause}`,
      params
    );

    ctx.body = {
      success: true,
      data: {
        list: categories,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };
  } catch (error) {
    console.error('获取分类列表失败:', error);
    ctx.body = {
      success: false,
      message: '获取分类列表失败',
      error: error.message
    };
  }
};

/**
 * 获取所有分类（树形结构，用于下拉选择）
 */
exports.getAllCategories = async (ctx) => {
  try {
    const [categories] = await db.query(
      'SELECT * FROM categories WHERE status = 1 ORDER BY sort_order ASC'
    );

    // 构建树形结构
    const categoryTree = buildCategoryTree(categories);

    ctx.body = {
      success: true,
      data: categoryTree
    };
  } catch (error) {
    console.error('获取分类树失败:', error);
    ctx.body = {
      success: false,
      message: '获取分类树失败',
      error: error.message
    };
  }
};

/**
 * 构建分类树
 */
function buildCategoryTree(categories, parentId = 0) {
  return categories
    .filter(c => c.parent_id === parentId)
    .map(c => ({
      ...c,
      children: buildCategoryTree(categories, c.id)
    }));
}

/**
 * 获取分类详情
 */
exports.getCategoryDetail = async (ctx) => {
  const { id } = ctx.params;

  try {
    const [categories] = await db.query(
      'SELECT * FROM categories WHERE id = ?',
      [id]
    );

    if (categories.length === 0) {
      ctx.body = {
        success: false,
        message: '分类不存在'
      };
      return;
    }

    ctx.body = {
      success: true,
      data: categories[0]
    };
  } catch (error) {
    console.error('获取分类详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取分类详情失败',
      error: error.message
    };
  }
};

/**
 * 创建分类
 */
exports.createCategory = async (ctx) => {
  const { name, icon, parent_id = 0, sort_order = 0, status = 1 } = ctx.request.body;

  try {
    // 计算层级
    let level = 1;
    if (parent_id > 0) {
      const [parentCategories] = await db.query(
        'SELECT level FROM categories WHERE id = ?',
        [parent_id]
      );

      if (parentCategories.length === 0) {
        ctx.body = {
          success: false,
          message: '父分类不存在'
        };
        return;
      }

      level = parentCategories[0].level + 1;
    }

    const [result] = await db.query(
      'INSERT INTO categories (name, icon, parent_id, level, sort_order, status) VALUES (?, ?, ?, ?, ?, ?)',
      [name, icon, parent_id, level, sort_order, status]
    );

    ctx.body = {
      success: true,
      message: '创建分类成功',
      data: { id: result.insertId }
    };
  } catch (error) {
    console.error('创建分类失败:', error);
    ctx.body = {
      success: false,
      message: '创建分类失败',
      error: error.message
    };
  }
};

/**
 * 更新分类
 */
exports.updateCategory = async (ctx) => {
  const { id } = ctx.params;
  const { name, icon, parent_id, sort_order, status } = ctx.request.body;

  try {
    const [categories] = await db.query(
      'SELECT * FROM categories WHERE id = ?',
      [id]
    );

    if (categories.length === 0) {
      ctx.body = {
        success: false,
        message: '分类不存在'
      };
      return;
    }

    // 如果修改了父分类,需要重新计算层级
    let level = categories[0].level;
    if (parent_id !== undefined) {
      if (parent_id == id) {
        ctx.body = {
          success: false,
          message: '不能将分类设置为自己的子分类'
        };
        return;
      }

      if (parent_id > 0) {
        const [parentCategories] = await db.query(
          'SELECT level FROM categories WHERE id = ?',
          [parent_id]
        );

        if (parentCategories.length === 0) {
          ctx.body = {
            success: false,
            message: '父分类不存在'
          };
          return;
        }

        level = parentCategories[0].level + 1;
      } else {
        level = 1;
      }
    }

    await db.query(
      'UPDATE categories SET name = ?, icon = ?, parent_id = ?, level = ?, sort_order = ?, status = ? WHERE id = ?',
      [name, icon, parent_id !== undefined ? parent_id : categories[0].parent_id, level, sort_order, status, id]
    );

    ctx.body = {
      success: true,
      message: '更新分类成功'
    };
  } catch (error) {
    console.error('更新分类失败:', error);
    ctx.body = {
      success: false,
      message: '更新分类失败',
      error: error.message
    };
  }
};

/**
 * 删除分类
 */
exports.deleteCategory = async (ctx) => {
  const { id } = ctx.params;

  try {
    // 检查是否有子分类
    const [childCategories] = await db.query(
      'SELECT COUNT(*) as count FROM categories WHERE parent_id = ?',
      [id]
    );

    if (childCategories[0].count > 0) {
      ctx.body = {
        success: false,
        message: '该分类下有子分类,无法删除'
      };
      return;
    }

    // 检查是否有商品
    const [products] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
      [id]
    );

    if (products[0].count > 0) {
      ctx.body = {
        success: false,
        message: '该分类下有商品,无法删除'
      };
      return;
    }

    await db.query('DELETE FROM categories WHERE id = ?', [id]);

    ctx.body = {
      success: true,
      message: '删除分类成功'
    };
  } catch (error) {
    console.error('删除分类失败:', error);
    ctx.body = {
      success: false,
      message: '删除分类失败',
      error: error.message
    };
  }
};
