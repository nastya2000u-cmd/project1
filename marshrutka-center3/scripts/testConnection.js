import mysql from 'mysql2/promise';

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '12345678' 
    });

    console.log('✅ MySQL connection successful!');
    
    // Проверка существующих баз данных
    const [databases] = await connection.execute('SHOW DATABASES');
    console.log('📊 Available databases:');
    databases.forEach(db => console.log(` - ${db.Database}`));
    
    await connection.end();
    
  } catch (error) {
    console.error('❌ MySQL connection failed:', error.message);
    console.log('\n🔧 Troubleshooting tips:');
    console.log('1. Check if MySQL server is running');
    console.log('2. Verify your MySQL password in the script');
    console.log('3. Check if MySQL is on port 3306');
  }
}

testConnection();