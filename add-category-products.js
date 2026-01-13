const db = require('./src/config/database');

const productsData = [
  // 限时折扣 (category_id: 2)
  { title: '智能降噪耳机', subtitle: '限时特惠 立省200元', category_id: 2, sales: 678, price: 299.00, color: '黑色', stock: 50 },
  { title: '时尚运动手表', subtitle: '防水防震 超长续航', category_id: 2, sales: 543, price: 399.00, color: '银色', stock: 30 },
  { title: '无线充电宝', subtitle: '快充安全 10000mAh', category_id: 2, sales: 821, price: 89.00, color: '白色', stock: 100 },
  { title: '蓝牙音箱', subtitle: '重低音环绕立体声', category_id: 2, sales: 432, price: 199.00, color: '蓝色', stock: 40 },
  { title: '智能台灯', subtitle: '护眼光感调节 多功能', category_id: 2, sales: 567, price: 159.00, color: '白色', stock: 60 },
  { title: '迷你加湿器', subtitle: '静音大雾量 便携式', category_id: 2, sales: 723, price: 79.00, color: '粉色', stock: 80 },
  { title: '车载充电器', subtitle: '双USB快充 智能识别', category_id: 2, sales: 654, price: 49.00, color: '黑色', stock: 120 },
  { title: 'LED台历电子钟', subtitle: '时间温度显示 夜光', category_id: 2, sales: 389, price: 69.00, color: '银色', stock: 45 },

  // 新品上市 (category_id: 1)
  { title: '春夏新款T恤', subtitle: '纯棉舒适 时尚百搭', category_id: 1, sales: 245, price: 99.00, color: '白色', stock: 70 },
  { title: '休闲运动裤', subtitle: '弹力面料 运动必备', category_id: 1, sales: 178, price: 159.00, color: '深灰', stock: 50 },
  { title: '时尚针织衫', subtitle: '精致做工 温暖舒适', category_id: 1, sales: 156, price: 199.00, color: '米色', stock: 40 },
  { title: '潮流卫衣', subtitle: '宽松版型 个性图案', category_id: 1, sales: 234, price: 179.00, color: '黑色', stock: 60 },

  // 生活用品 (category_id: 3)
  { title: '床上用品四件套', subtitle: '纯棉柔软 亲肤舒适', category_id: 3, sales: 456, price: 299.00, color: '蓝色', stock: 30 },
  { title: '智能垃圾桶', subtitle: '感应开盖 防臭密封', category_id: 3, sales: 345, price: 129.00, color: '白色', stock: 50 },
  { title: '落地置物架', subtitle: '多层收纳 稳固耐用', category_id: 3, sales: 278, price: 159.00, color: '黑色', stock: 40 },
  { title: '洗衣液套装', subtitle: '深层去污 护色柔顺', category_id: 3, sales: 678, price: 89.00, color: '透明', stock: 100 },

  // 数码家电 (category_id: 4)
  { title: '高清网络摄像头', subtitle: '1080P 广角 夜视', category_id: 4, sales: 345, price: 199.00, color: '黑色', stock: 45 },
  { title: '机械键盘', subtitle: '青轴手感 RGB背光', category_id: 4, sales: 567, price: 299.00, color: '黑色', stock: 40 },
  { title: '游戏鼠标', subtitle: '高DPI 炫彩灯效', category_id: 4, sales: 489, price: 149.00, color: '黑色', stock: 60 },
  { title: '无线鼠标套装', subtitle: '办公必备 稳定连接', category_id: 4, sales: 623, price: 129.00, color: '银色', stock: 80 },

  // 美妆个护 (category_id: 5)
  { title: '精华液套装', subtitle: '补水保湿 提亮肤色', category_id: 5, sales: 456, price: 299.00, color: '透明', stock: 50 },
  { title: '口红三支装', subtitle: '显色持久 滋润不干', category_id: 5, sales: 678, price: 199.00, color: '红色', stock: 60 },
  { title: '面膜组合套装', subtitle: '深层补水 紧致肌肤', category_id: 5, sales: 789, price: 159.00, color: '白色', stock: 100 },
  { title: '香水礼盒', subtitle: '清新淡雅 持久留香', category_id: 5, sales: 345, price: 399.00, color: '粉色', stock: 30 },

  // 食品生鲜 (category_id: 6)
  { title: '有机蔬菜礼盒', subtitle: '新鲜采摘 无农药残留', category_id: 6, sales: 567, price: 199.00, color: '绿色', stock: 40 },
  { title: '进口坚果大礼包', subtitle: '精选优质 营养美味', category_id: 6, sales: 823, price: 149.00, color: '棕色', stock: 80 },
  { title: '优质蜂蜜', subtitle: '纯天然 无添加', category_id: 6, sales: 456, price: 89.00, color: '黄色', stock: 60 },
  { title: '精品茶叶礼盒', subtitle: '高山原叶 香气浓郁', category_id: 6, sales: 345, price: 299.00, color: '绿色', stock: 40 }
];

async function addProducts() {
  try {
    console.log('开始添加商品数据...\n');

    for (const product of productsData) {
      // 插入商品
      const [productResult] = await db.query(
        'INSERT INTO products (title, subtitle, cover_image, category_id, description, sales, status) VALUES (?, ?, ?, ?, ?, ?, 1)',
        [
          product.title,
          product.subtitle,
          `http://192.168.0.6:3000/uploads/products/${product.category_id}.png`,
          product.category_id,
          `${product.title}，${product.subtitle}。质量保证，售后无忧。`,
          product.sales
        ]
      );

      const productId = productResult.insertId;
      console.log(`✅ 添加商品: ${product.title} (ID: ${productId})`);

      // 插入SKU
      await db.query(
        'INSERT INTO product_skus (product_id, color, size, price, stock, sales) VALUES (?, ?, ?, ?, ?, ?)',
        [productId, product.color, '默认', product.price, product.stock, product.sales]
      );

      console.log(`   └─ SKU: ${product.color} - ¥${product.price} - 库存: ${product.stock}`);
    }

    console.log('\n🎉 所有商品添加完成！');
  } catch (err) {
    console.error('❌ 添加商品失败:', err);
  } finally {
    process.exit(0);
  }
}

addProducts();
