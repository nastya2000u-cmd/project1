// create-fixed-users.js
import { User, sequelize } from './models/index.js';

async function createFixedUsers() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Удаляем старых пользователей
    await User.destroy({ where: {} });
    console.log('🗑️ Old users deleted');

    // Создаем пользователей через модель (чтобы пароли захэшировались)
    const admin = await User.create({
      email: "admin@marshrutka.ru",
      password: "123456",
      first_name: "Александр",    // snake_case!
      last_name: "Сидоров",       // snake_case!
      phone: "+375447891011",
      role: "admin"
    });

    const dispatcher = await User.create({
      email: "dispatcher@test.ru",
      password: "123456",
      first_name: "Анна",         // snake_case!
      last_name: "Иванова",       // snake_case!
      phone: "+375337654321",
      role: "dispatcher"
    });

    const passenger = await User.create({
      email: "passenger@test.ru",
      password: "123456",
      first_name: "Иван",         // snake_case!
      last_name: "Петров",        // snake_case!
      phone: "+375291234567",
      role: "passenger"
    });

    console.log('✅ Users created successfully!');
    console.log('👑 Admin: admin@marshrutka.ru / 123456');
    console.log('📋 Dispatcher: dispatcher@test.ru / 123456');
    console.log('👤 Passenger: passenger@test.ru / 123456');

    // Проверим хеши
    console.log('\n🔍 Проверка хешей:');
    console.log('Admin hash:', admin.password);
    console.log('Dispatcher hash:', dispatcher.password);
    console.log('Passenger hash:', passenger.password);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
  }
}

createFixedUsers();