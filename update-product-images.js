const mysql = require('mysql2/promise');

(async () => {
  const db = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'peter003',
    database: 'minishop'
  });
  
  await db.query("UPDATE products SET cover_image = REPLACE(cover_image, 'http://localhost:3000', 'http://192.168.0.4:3000')");
  
  const [products] = await db.query('SELECT id, title, cover_image FROM products LIMIT 5');
  console.log('商品图片:', products);
  
  await db.end();
})();
