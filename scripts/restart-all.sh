#!/bin/bash

# 快速重启所有服务脚本

echo ""
echo "🔄 重启所有服务..."
echo ""

# 停止所有服务
pkill -f "node.*src/index.js" 2>/dev/null && echo "✅ 已停止后端服务"
pkill -f "vite.*admin" 2>/dev/null && echo "✅ 已停止管理后台"

sleep 2

# 启动后端
echo ""
echo "🚀 启动后端服务..."
cd "$(dirname "$0")/.."
node src/index.js > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "✅ 后端服务已启动 (PID: $BACKEND_PID)"

# 启动管理后台
echo ""
echo "🚀 启动管理后台..."
cd admin
npm run dev > /tmp/admin.log 2>&1 &
ADMIN_PID=$!
echo "✅ 管理后台已启动 (PID: $ADMIN_PID)"

sleep 3

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🎉 所有服务启动完成！"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  📌 后端 API:  http://localhost:3000"
echo "  📌 管理后台:  http://localhost:5173"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 查看日志:"
echo "   tail -f /tmp/backend.log"
echo "   tail -f /tmp/admin.log"
echo ""
echo "💡 停止服务:"
echo "   kill $BACKEND_PID $ADMIN_PID"
echo ""
