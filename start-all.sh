#!/usr/bin/env bash
set -e

# One-click launcher - starts backend and admin dev servers in background
# Use Ctrl+C to stop all services

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 Starting backend and admin services..."
echo ""

# Cleanup function to kill all background processes on exit
cleanup() {
    echo ""
    echo "🛑 Stopping all services..."
    kill $(jobs -p) 2>/dev/null || true
    exit
}

# Set trap to cleanup on script exit
trap cleanup SIGINT SIGTERM EXIT

# Start backend in background
echo "📦 Starting backend server (http://localhost:3000)..."
cd "$ROOT_DIR"
npm run dev > server.log 2>&1 &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 2

# Start admin in background
echo "🎨 Starting admin frontend (http://localhost:5173)..."
cd "$ROOT_DIR/admin"
npm run dev > admin.log 2>&1 &
ADMIN_PID=$!

echo ""
echo "✅ Services started successfully!"
echo ""
echo "📍 Access URLs:"
echo "   - Backend API: http://localhost:3000"
echo "   - Admin Panel: http://localhost:5173"
echo ""
echo "📋 Logs:"
echo "   - Backend: tail -f server.log"
echo "   - Admin:   tail -f admin/admin.log"
echo ""
echo "💡 Press Ctrl+C to stop all services"
echo ""

# Wait for background processes
wait 
