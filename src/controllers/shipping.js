const db = require('../config/database');

/**
 * 获取运费模板列表
 */
exports.getShippingTemplates = async (ctx) => {
  try {
    const [templates] = await db.query(
      'SELECT * FROM shipping_templates ORDER BY is_default DESC, id ASC'
    );

    // 获取每个模板的规则数量
    for (const template of templates) {
      const [ruleCount] = await db.query(
        'SELECT COUNT(*) as count FROM shipping_rules WHERE template_id = ?',
        [template.id]
      );
      template.rule_count = ruleCount[0].count;
    }

    ctx.body = {
      success: true,
      data: templates
    };
  } catch (error) {
    console.error('获取运费模板失败:', error);
    ctx.body = {
      success: false,
      message: '获取运费模板失败',
      error: error.message
    };
  }
};

/**
 * 获取运费模板详情
 */
exports.getShippingTemplateDetail = async (ctx) => {
  const { id } = ctx.params;

  try {
    const [templates] = await db.query(
      'SELECT * FROM shipping_templates WHERE id = ?',
      [id]
    );

    if (templates.length === 0) {
      ctx.body = {
        success: false,
        message: '运费模板不存在'
      };
      return;
    }

    const template = templates[0];

    // 获取模板规则
    const [rules] = await db.query(
      'SELECT * FROM shipping_rules WHERE template_id = ? ORDER BY id ASC',
      [id]
    );

    template.rules = rules;

    ctx.body = {
      success: true,
      data: template
    };
  } catch (error) {
    console.error('获取运费模板详情失败:', error);
    ctx.body = {
      success: false,
      message: '获取运费模板详情失败',
      error: error.message
    };
  }
};

/**
 * 创建运费模板
 */
exports.createShippingTemplate = async (ctx) => {
  const { name, type, default_free, free_amount, is_default, rules } = ctx.request.body;

  try {
    // 如果设置为默认模板，先取消其他默认模板
    if (is_default) {
      await db.query('UPDATE shipping_templates SET is_default = 0');
    }

    // 创建模板
    const [result] = await db.query(
      'INSERT INTO shipping_templates (name, type, default_free, free_amount, is_default) VALUES (?, ?, ?, ?, ?)',
      [name, type, default_free || 0, free_amount || null, is_default || 0]
    );

    const templateId = result.insertId;

    // 创建规则
    if (rules && rules.length > 0) {
      for (const rule of rules) {
        await db.query(
          'INSERT INTO shipping_rules (template_id, first_unit, first_price, continue_unit, continue_price, areas) VALUES (?, ?, ?, ?, ?, ?)',
          [templateId, rule.first_unit, rule.first_price, rule.continue_unit, rule.continue_price, rule.areas ? JSON.stringify(rule.areas) : null]
        );
      }
    }

    ctx.body = {
      success: true,
      message: '创建运费模板成功',
      data: { id: templateId }
    };
  } catch (error) {
    console.error('创建运费模板失败:', error);
    ctx.body = {
      success: false,
      message: '创建运费模板失败',
      error: error.message
    };
  }
};

/**
 * 更新运费模板
 */
exports.updateShippingTemplate = async (ctx) => {
  const { id } = ctx.params;
  const { name, type, default_free, free_amount, is_default, rules } = ctx.request.body;

  try {
    const [templates] = await db.query(
      'SELECT * FROM shipping_templates WHERE id = ?',
      [id]
    );

    if (templates.length === 0) {
      ctx.body = {
        success: false,
        message: '运费模板不存在'
      };
      return;
    }

    // 如果设置为默认模板，先取消其他默认模板
    if (is_default) {
      await db.query('UPDATE shipping_templates SET is_default = 0');
    }

    // 更新模板
    await db.query(
      'UPDATE shipping_templates SET name = ?, type = ?, default_free = ?, free_amount = ?, is_default = ? WHERE id = ?',
      [name, type, default_free, free_amount, is_default, id]
    );

    // 删除旧规则
    await db.query('DELETE FROM shipping_rules WHERE template_id = ?', [id]);

    // 创建新规则
    if (rules && rules.length > 0) {
      for (const rule of rules) {
        await db.query(
          'INSERT INTO shipping_rules (template_id, first_unit, first_price, continue_unit, continue_price, areas) VALUES (?, ?, ?, ?, ?, ?)',
          [id, rule.first_unit, rule.first_price, rule.continue_unit, rule.continue_price, rule.areas ? JSON.stringify(rule.areas) : null]
        );
      }
    }

    ctx.body = {
      success: true,
      message: '更新运费模板成功'
    };
  } catch (error) {
    console.error('更新运费模板失败:', error);
    ctx.body = {
      success: false,
      message: '更新运费模板失败',
      error: error.message
    };
  }
};

/**
 * 删除运费模板
 */
exports.deleteShippingTemplate = async (ctx) => {
  const { id } = ctx.params;

  try {
    // 检查是否有商品使用该模板
    const [products] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE shipping_template_id = ?',
      [id]
    );

    if (products[0].count > 0) {
      ctx.body = {
        success: false,
        message: '该模板已被商品使用，无法删除'
      };
      return;
    }

    // 删除规则
    await db.query('DELETE FROM shipping_rules WHERE template_id = ?', [id]);

    // 删除模板
    await db.query('DELETE FROM shipping_templates WHERE id = ?', [id]);

    ctx.body = {
      success: true,
      message: '删除运费模板成功'
    };
  } catch (error) {
    console.error('删除运费模板失败:', error);
    ctx.body = {
      success: false,
      message: '删除运费模板失败',
      error: error.message
    };
  }
};

/**
 * 计算运费（小程序端）
 */
exports.calculateShipping = async (ctx) => {
  const userId = ctx.state.user.userId;
  const { items, amount } = ctx.request.body;

  try {
    // 获取商品运费模板
    const productIds = items.map(item => item.productId);
    const [products] = await db.query(
      'SELECT id, shipping_template_id FROM products WHERE id IN (?)',
      [productIds]
    );

    if (products.length === 0) {
      ctx.body = {
        success: false,
        message: '商品不存在'
      };
      return;
    }

    // 检查是否有包邮
    let totalShipping = 0;
    let templateId = null;

    for (const product of products) {
      if (product.shipping_template_id) {
        templateId = product.shipping_template_id;
        break;
      }
    }

    if (!templateId) {
      // 使用默认模板
      const [defaultTemplate] = await db.query(
        'SELECT id FROM shipping_templates WHERE is_default = 1 LIMIT 1'
      );
      templateId = defaultTemplate[0]?.id;
    }

    if (templateId) {
      const [template] = await db.query(
        'SELECT * FROM shipping_templates WHERE id = ?',
        [templateId]
      );

      if (template.length > 0) {
        const t = template[0];

        // 检查是否满足包邮条件
        if (t.default_free && t.free_amount && amount >= parseFloat(t.free_amount)) {
          totalShipping = 0;
        } else {
          // 获取运费规则（简化处理，使用第一条规则）
          const [rules] = await db.query(
            'SELECT * FROM shipping_rules WHERE template_id = ? LIMIT 1',
            [templateId]
          );

          if (rules.length > 0) {
            const rule = rules[0];
            const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

            if (totalQuantity <= rule.first_unit) {
              totalShipping = parseFloat(rule.first_price);
            } else {
              const continueUnits = Math.ceil((totalQuantity - rule.first_unit) / rule.continue_unit);
              totalShipping = parseFloat(rule.first_price) + continueUnits * parseFloat(rule.continue_price);
            }
          }
        }
      }
    }

    ctx.body = {
      success: true,
      data: {
        shipping: totalShipping,
        templateId
      }
    };
  } catch (error) {
    console.error('计算运费失败:', error);
    ctx.body = {
      success: false,
      message: '计算运费失败',
      error: error.message
    };
  }
};
