import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDatabase() {
  let connection;
  
  try {
    console.log('🔌 Connecting to MySQL...');
    
    // Подключение к MySQL
    connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '12345678', // ЗАМЕНИТЕ НА ВАШ ПАРОЛЬ!
      multipleStatements: true // Разрешаем множественные запросы
    });


    console.log('✅ Connected to MySQL server');

    // Проверяем существование SQL файла
    const sqlPath = path.join(__dirname, '../sql/init_database.sql');
    
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`SQL file not found: ${sqlPath}`);
    }

    // Чтение SQL файла
    const sqlScript = fs.readFileSync(sqlPath, 'utf8');
    console.log('📖 SQL script loaded successfully');

    // Разделяем скрипт на логические блоки
    const blocks = sqlScript.split(';').filter(block => block.trim().length > 0);
    
    console.log(`🔄 Executing ${blocks.length} SQL blocks...`);

    // Выполняем каждый блок
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i].trim();
      if (block) {
        try {
          // Используем query вместо execute для DDL команд
          await connection.query(block);
          console.log(`✅ [${i + 1}/${blocks.length}] Executed successfully`);
        } catch (error) {
          console.log(`⚠️ [${i + 1}/${blocks.length}] Error: ${error.message}`);
          // Продолжаем выполнение несмотря на ошибки
        }
      }
    }

    console.log('🎉 Database initialization completed!');
    
    // Проверим, что база создалась
    const [databases] = await connection.query('SHOW DATABASES');
    const dbExists = databases.some(db => db.Database === 'marshrutka_db');
    
    if (dbExists) {
      console.log('✅ marshrutka_db database created successfully!');
    } else {
      console.log('❌ marshrutka_db database was not created');
    }
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

initDatabase();