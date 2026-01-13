const mysql = require('mysql2/promise');
const crypto = require('crypto');

// 数据库配置
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'peter003',
  database: 'minishop'
};

// MD5加密函数
function md5Hash(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

// 生成测试用户数据
async function insertTestUsers() {
  const connection = await mysql.createConnection(dbConfig);

  try {
    // 生成测试用户数据
    const testUsers = [
      {
        openid: 'test_openid_admin',
        nickname: '管理员',
        avatar: 'http://192.168.0.4:3000/images/avatar1.png',
        phone: '13800138000',
        points: 1000,
        username: 'admin',
        password: md5Hash('admin123')
      },
      {
        openid: 'test_openid_user001',
        nickname: '张三',
        avatar: 'http://192.168.0.4:3000/images/avatar2.png',
        phone: '13800138001',
        points: 500,
        username: 'user001',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user002',
        nickname: '李四',
        avatar: 'http://192.168.0.4:3000/images/avatar3.png',
        phone: '13800138002',
        points: 300,
        username: 'user002',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user003',
        nickname: '王五',
        avatar: 'http://192.168.0.4:3000/images/avatar4.png',
        phone: '13800138003',
        points: 800,
        username: 'user003',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user004',
        nickname: '赵六',
        avatar: 'http://192.168.0.4:3000/images/avatar5.png',
        phone: '13800138004',
        points: 200,
        username: 'user004',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user005',
        nickname: '钱七',
        avatar: 'http://192.168.0.4:3000/images/avatar6.png',
        phone: '13800138005',
        points: 450,
        username: 'user005',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user006',
        nickname: '孙八',
        avatar: 'http://192.168.0.4:3000/images/avatar7.png',
        phone: '13800138006',
        points: 600,
        username: 'user006',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user007',
        nickname: '周九',
        avatar: 'http://192.168.0.4:3000/images/avatar8.png',
        phone: '13800138007',
        points: 350,
        username: 'user007',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user008',
        nickname: '吴十',
        avatar: 'http://192.168.0.4:3000/images/avatar9.png',
        phone: '13800138008',
        points: 700,
        username: 'user008',
        password: md5Hash('user123')
      },
      {
        openid: 'test_openid_user009',
        nickname: '郑十一',
        avatar: 'http://192.168.0.4:3000/images/avatar10.png',
        phone: '13800138009',
        points: 900,
        username: 'user009',
        password: md5Hash('user123')
      }
    ];

    // 检查并插入每个用户
    for (const user of testUsers) {
      // 检查用户是否已存在
      const [existingUsers] = await connection.execute(
        'SELECT id FROM users WHERE openid = ?',
        [user.openid]
      );

      if (existingUsers.length > 0) {
        console.log(`用户 ${user.nickname} (openid: ${user.openid}) 已存在，跳过插入`);
        continue;
      }

      // 插入用户
      await connection.execute(
        'INSERT INTO users (openid, nickname, avatar, phone, points, username, password) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [user.openid, user.nickname, user.avatar, user.phone, user.points, user.username, user.password]
      );

      console.log(`✓ 成功插入用户: ${user.nickname} (积分: ${user.points})`);
    }

    // 查询所有用户
    const [allUsers] = await connection.execute('SELECT id, nickname, phone, points, created_at FROM users ORDER BY id');
    console.log('\n当前数据库中的所有用户:');
    console.log('='.repeat(80));
    allUsers.forEach(user => {
      console.log(`ID: ${user.id}, 昵称: ${user.nickname}, 手机: ${user.phone}, 积分: ${user.points}, 创建时间: ${user.created_at}`);
    });
    console.log('='.repeat(80));
    console.log(`\n总计 ${allUsers.length} 个用户`);

  } catch (error) {
    console.error('插入用户数据失败:', error.message);
  } finally {
    await connection.end();
  }
}

// 执行插入
insertTestUsers();
