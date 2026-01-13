#!/bin/bash

echo "======================================"
echo "  MiniShop 测试数据插入脚本"
echo "======================================"
echo ""

# 检查后端是否启动
if ! curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "❌ 后端服务未启动，请先运行: npm start"
    exit 1
fi

echo "✅ 后端服务正常运行"
echo ""

# 1. 插入测试用户
echo "1️⃣ 插入测试用户..."
node insert-test-users.js
if [ $? -ne 0 ]; then
    echo "❌ 插入测试用户失败"
    exit 1
fi
echo ""

# 2. 插入测试优惠券
echo "2️⃣ 插入测试优惠券..."
node insert-test-coupons.js
if [ $? -ne 0 ]; then
    echo "❌ 插入测试优惠券失败"
    exit 1
fi
echo ""

# 3. 插入测试订单
echo "3️⃣ 插入测试订单..."
node insert-test-orders.js
if [ $? -ne 0 ]; then
    echo "❌ 插入测试订单失败"
    exit 1
fi
echo ""

# 4. 插入退款测试数据
echo "4️⃣ 插入退款测试数据..."
node insert-test-refunds.js
if [ $? -ne 0 ]; then
    echo "❌ 插入退款测试数据失败"
    exit 1
fi
echo ""

echo "======================================"
echo "✅ 所有测试数据插入完成！"
echo "======================================"
echo ""
echo "📊 数据统计:"
echo "  - 测试用户: 11个"
echo "  - 测试优惠券: 10张"
echo "  - 测试订单: 21个"
echo "  - 退款申请: 10条"
echo ""
echo "🌐 访问地址:"
echo "  - 管理后台: http://localhost:5173"
echo "  - 后端API: http://localhost:3000"
echo ""
echo "📝 管理后台登录:"
echo "  - 用户名: admin"
echo "  - 密码: admin123"
echo ""
