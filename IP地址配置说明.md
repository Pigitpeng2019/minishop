# IP地址配置说明

## 问题说明

小程序在开发时需要连接后端API，但本地IP地址（如 `192.168.0.6`）会在以下情况下发生变化：
- 重启路由器
- 重新连接WiFi
- 电脑重启
- 切换网络

每次IP变化后，小程序会无法连接后端，图片也会加载失败。

## 解决方案

### 方案1：自动更新脚本（推荐）✅

每次IP变化后，运行以下命令自动更新所有配置：

```bash
npm run update-ip
```

这个脚本会自动：
- ✅ 检测当前IP地址
- ✅ 更新数据库中的所有图片URL
- ✅ 更新小程序配置文件

### 方案2：手动更新

如果自动脚本出现问题，可以手动更新：

#### 1. 查看当前IP地址
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}'
```

#### 2. 更新小程序配置
编辑 `miniprogram/config.js`：
```javascript
const config = {
  development: {
    serverUrl: 'http://你的IP:3000/api',  // 改成实际IP
    uploadUrl: 'http://你的IP:3000/api/upload',
  }
};
```

#### 3. 更新数据库图片URL
```bash
cd /Users/pengmaobo/Desktop/minishop
node fix-current-ip.js
```

### 方案3：使用固定IP（最稳定）

在路由器设置中为你的电脑分配固定IP：

1. 登录路由器管理页面（通常是 `192.168.0.1` 或 `192.168.1.1`）
2. 找到 DHCP 设置或 IP/MAC 绑定
3. 将你电脑的MAC地址绑定到固定IP（如 `192.168.0.100`）
4. 重启电脑，确认IP固定
5. 最后运行一次 `npm run update-ip` 更新所有配置

设置固定IP后，以后就不需要再修改配置了！

## 快速检查

### 检查后端服务
```bash
# 后端启动时会显示当前IP地址
npm run dev
```

输出示例：
```
🚀 服务已启动
📍 本地地址: http://localhost:3000
📍 网络地址: http://192.168.0.6:3000

📱 小程序配置: 请在 miniprogram/config.js 中设置
   serverUrl: 'http://192.168.0.6:3000/api'
```

### 检查图片是否可访问
```bash
# 替换成实际IP
curl -I http://192.168.0.6:3000/images/banner1.png
```

应该返回 `HTTP/1.1 200 OK`

### 检查小程序配置
查看 `miniprogram/config.js` 中的 `serverUrl` 是否与后端显示的一致。

## 常见问题

### Q: 小程序提示网络连接失败
A: 
1. 检查后端服务是否启动
2. 检查小程序配置中的IP是否正确
3. 运行 `npm run update-ip` 更新配置

### Q: 图片显示404错误
A: 运行 `npm run update-ip` 更新数据库中的图片URL

### Q: 每次都要手动修改太麻烦
A: 建议在路由器中设置固定IP（方案3）

## 相关文件

- `miniprogram/config.js` - 小程序配置文件（统一管理服务器地址）
- `scripts/update-ip-address.js` - 自动更新IP的脚本
- `fix-current-ip.js` - 临时修复脚本
- `src/index.js` - 后端入口（启动时显示当前IP）

## 使用建议

1. **开发阶段**：每次网络变化后运行 `npm run update-ip`
2. **长期开发**：建议设置路由器固定IP
3. **手机预览**：必须使用局域网IP（`192.168.x.x`），不能用 `localhost`
4. **生产部署**：使用域名，不要用IP地址
