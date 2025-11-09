import { User, sequelize } from '../models/index.js';

async function fixUsers() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Удаляем старых пользователей
    await User.destroy({ where: {} });
    console.log('🗑️ Old users deleted');

    // Создаем новых пользователей
    const users = await User.bulkCreate([
      {
        email: "admin@marshrutka.ru",
        password: "123456",
        firstName: "Александр",
        lastName: "Сидоров",
        phone: "+375447891011",
        role: "admin"
      },
      {
        email: "dispatcher@test.ru",
        password: "123456",
        firstName: "Анна",
        lastName: "Иванова",
        phone: "+375337654321",
        role: "dispatcher"
      },
      {
        email: "passenger@test.ru",
        password: "123456",
        firstName: "Иван",
        lastName: "Петров",
        phone: "+375291234567",
        role: "passenger"
      }
    ], {
      validate: true,
      individualHooks: true // ВАЖНО: чтобы пароли захэшировались
    });

    console.log('✅ New users created successfully!');
    console.log('👑 Admin: admin@marshrutka.ru / admin123');
    console.log('📋 Dispatcher: dispatcher@test.ru / 123456');
    console.log('👤 Passenger: passenger@test.ru / 123456');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
  }
}

fixUsers();