# MiniShop 微信电商小程序

完整的电商小程序解决方案,包含小程序前端、管理后台和后端API服务。

## 功能特性

### 小程序端
- 📱 微信登录/用户名密码登录/用户注册
- 🔑 忘记密码/修改密码
- 🏠 首页轮播图/商品推荐
- 🔍 商品搜索/分类浏览
- 🛒 购物车/订单管理
- 💳 微信支付
- 📦 订单追踪/物流查询
- 💰 优惠券/积分系统
- ⭐ 商品评价
- 📝 地址管理
- 🔙 退款/售后

### 管理后台
- 📊 数据统计概览
- 📦 商品管理
- 📋 订单管理
- 👥 用户管理
- 🎟️ 优惠券管理
- 🖼️ 轮播图管理
- 📁 分类管理
- 🚚 运费模板管理
- 💸 退款/售后管理

## 技术栈

### 后端
- **框架**: Koa.js
- **数据库**: MySQL 8.0
- **认证**: JWT
- **支付**: 微信支付

### 小程序
- **框架**: 原生微信小程序
- **支付**: 微信支付API

### 管理后台
- **框架**: Vue 3
- **UI库**: Element Plus
- **路由**: Vue Router
- **HTTP**: Axios

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
npm install

# 安装管理后台依赖
cd admin && npm install
```

### 2. 配置环境变量

复制 `.env.example` 到 `.env` 并填写配置:

```bash
cp .env.example .env
```

`.env` 配置项:
```env
# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=minishop

# JWT密钥
JWT_SECRET=your_jwt_secret

# 微信小程序配置
WECHAT_APPID=your_appid
WECHAT_SECRET=your_secret

# 微信支付配置
WECHAT_MCHID=your_mchid
WECHAT_API_KEY=your_api_key
WECHAT_PAY_NOTIFY_URL=https://your-domain.com/api/payment/notify
```

### 3. 数据库初始化

```bash
# 创建数据库
mysql -u root -p -e "CREATE DATABASE minishop DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 导入表结构
mysql -u root -p minishop < database/schema.sql

# 运行数据库更新脚本
node scripts/update-database.js
```

### 4. 启动服务

**方式一: 启动所有服务(推荐)**
```bash
# 使用启动脚本
bash start-all.sh

# 或使用npm命令
npm run start:all
```

**方式二: 分别启动**
```bash
# 启动后端服务
npm start

# 启动管理后台 (新终端)
cd admin
npm run dev
```

服务地址:
- 后端API: http://localhost:3000
- 管理后台: http://localhost:5173

### 5. 打开小程序

使用微信开发者工具打开 `miniprogram` 目录

**开发者工具设置**:
- 开启"不校验合法域名、web-view(业务域名)、TLS版本以及HTTPS证书"
- 不校验URL时:关闭

## 管理后台登录

- 地址: http://localhost:5173
- 用户名: `admin`
- 密码: `admin123`

## 密码管理

系统使用 **MD5 + 盐值** 加密密码。详细说明请查看 [密码管理说明.md](./密码管理说明.md)

### 快速密码工具

```bash
# 计算密码哈希值
node scripts/hash-password.js "你的密码"

# 修改用户密码
node scripts/change-password.js admin 新密码

# 创建新用户
node scripts/create-user.js 新用户名 密码 昵称
```

### 测试用户账号

| 昵称 | 用户名 | 密码 |
|------|--------|------|
| 张三 | `user001` | `admin123` |
| 李四 | `user002` | `admin123` |
| 王五 | `user003` | `admin123` |

**重要**: 登录时使用用户名（如 `user001`），而非昵称（如"张三"）。

## 测试数据

插入测试数据(可选):

**方式一: 一键插入所有测试数据(推荐)**
```bash
bash scripts/insert-all-test-data.sh
```

**方式二: 分别插入**
```bash
# 插入测试用户
node insert-test-users.js

# 插入测试优惠券
node insert-test-coupons.js

# 插入测试订单
node insert-test-orders.js

# 插入退款/售后测试数据
node insert-test-refunds.js
```

**注意**: 退款测试数据需要先有订单数据,请按顺序执行上述脚本。

## 常见问题

### 1. 管理后台无法登录
- 检查后端服务是否启动
- 检查.env配置是否正确
- 查看浏览器控制台错误信息

### 2. 小程序无法加载图片
- 检查.env中的图片URL配置
- 开发时需要关闭URL校验
- 真机调试需要配置局域网IP

### 3. 小程序网络连接失败 (ERR_CONNECTION_REFUSED)
- 检查后端服务是否启动 (http://localhost:3000)
- **重要**: 检查小程序配置的服务器IP是否正确
  ```bash
  # 查看电脑实际IP
  ifconfig | grep "inet " | grep -v 127.0.0.1

  # 修改 miniprogram/app.js 中的 serverUrl 为实际IP
  ```
- 确认开发者工具开启了"不校验合法域名"

### 4. 微信支付失败
- 检查微信商户号和API密钥是否正确
- 检查回调地址是否可访问
- 查看后端日志获取详细错误

### 5. 统计数据加载失败
- 确保已运行数据库更新脚本
- 检查products表是否有数据
- 查看后端日志

## 项目结构

```
minishop/
├── src/                    # 后端源码
│   ├── config/            # 配置文件
│   ├── controllers/       # 控制器
│   ├── middlewares/       # 中间件
│   ├── routes/           # 路由
│   └── utils/            # 工具函数
├── admin/                # 管理后台
│   └── src/
│       ├── views/        # 页面组件
│       ├── router/       # 路由配置
│       └── utils/       # 工具函数
├── miniprogram/          # 小程序前端
│   ├── pages/           # 页面
│   ├── utils/           # 工具函数
│   └── app.js          # 小程序入口
├── database/            # 数据库脚本
├── scripts/             # 工具脚本
└── public/              # 静态资源
```

## API文档

详见 [功能完善总结.md](./功能完善总结.md)

## 相关文档

- [密码管理说明.md](./密码管理说明.md) - 密码加密机制、修改密码、创建用户
- [快速启动指南.md](./快速启动指南.md) - 详细的启动教程
- [功能完善总结.md](./功能完善总结.md) - 功能完善和Bug修复记录
- [商品管理功能说明.md](./商品管理功能说明.md) - 后台商品管理详细说明

## 已知问题和修复

详见 [功能完善总结.md - Bug修复记录](./功能完善总结.md#bug-修复记录)

### 已修复问题列表

1. ✅ 管理后台登录失败 - 响应格式兼容问题
2. ✅ Dashboard金额格式化错误 - 字符串转数字问题
3. ✅ favicon.ico 404错误 - 缺少图标文件
4. ✅ 商品排行接口字段错误 - products表无price字段
5. ✅ 统计数据Null值处理 - 使用COALESCE函数
6. ✅ 退款列表NaN错误 - 空字符串parseInt问题
7. ✅ 小程序网络连接错误 - IP地址配置错误

## 开发注意事项

1. **数据库注意事项**
   - products表没有price字段,价格在product_skus表中
   - 使用COALESCE处理可能为null的聚合字段
   - parseInt空字符串会返回NaN,需要先检查

2. **前端开发注意事项**
   - 所有接口返回格式为`{success: boolean, data: any, message: string}`
   - 数字格式化使用parseFloat转换后再toFixed
   - 使用`?.`可选链操作符避免undefined错误

3. **小程序开发注意事项**
   - 需要开启"不校验合法域名"
   - 真机调试需要配置正确的服务器IP
   - 支付功能需要配置正确的微信商户号和密钥

## 生产环境部署

1. 修改`.env`中的配置为生产环境配置
2. 修改JWT_SECRET为强密码
3. 配置HTTPS和正确的域名
4. 使用PM2启动后端服务
5. 构建管理后台并部署到Nginx

## 许可证

MIT License

## 联系方式

如有问题请提交Issue
