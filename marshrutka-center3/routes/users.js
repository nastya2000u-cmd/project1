import express from 'express';
import { User } from '../models/index.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users - все пользователи (только админ)
router.get('/', auth, requireRole(['admin']), async (req, res) => {
  try {
    console.log('👥 Запрос на получение пользователей...');

    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });

    console.log(`✅ Найдено пользователей: ${users.length}`);
    res.json(users);
  } catch (error) {
    console.error('❌ Ошибка при получении пользователей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});
// GET /api/users/drivers - получить всех водителей
router.get('/drivers', auth, async (req, res) => {
  try {
    const drivers = await User.findAll({
      where: {
        role: 'driver',
        is_active: true
      },
      attributes: { exclude: ['password'] },
      order: [['first_name', 'ASC']]
    });

    res.json(drivers);
  } catch (error) {
    console.error('Error fetching drivers:', error);
    res.status(500).json({ error: 'Ошибка при загрузке водителей' });
  }
});
// POST /api/users/staff - создать сотрудника (только админ)
router.post('/staff', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, role = 'dispatcher' } = req.body;

    // Проверяем, существует ли пользователь
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
    }

    // Создаем пользователя
    const user = await User.create({
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      phone,
      role,
      is_active: true
    });

    res.status(201).json({
      message: 'Сотрудник успешно создан',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('❌ Ошибка при создании сотрудника:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// PATCH /api/users/:id/role - изменить роль пользователя
router.patch('/:id/role', auth, requireRole(['admin']), async (req, res) => {
  try {
    console.log('🔄 Изменение роли пользователя:', req.params.id, 'данные:', req.body);

    const { role } = req.body;
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    // Проверяем валидность роли
    const validRoles = ['passenger', 'dispatcher', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Неверная роль. Допустимые значения: passenger, dispatcher, admin' });
    }

    await user.update({ role });

    console.log('✅ Роль пользователя обновлена');

    res.json({
      message: 'Роль пользователя обновлена',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('❌ Ошибка при изменении роли:', error);
    res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
  }
});

// PATCH /api/users/:id/block - заблокировать пользователя (только админ)
router.patch('/:id/block', auth, requireRole(['admin']), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    await user.update({ is_active: false });

    res.json({
      message: 'Пользователь заблокирован',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        is_active: user.is_active
      }
    });
  } catch (error) {
    console.error('❌ Ошибка при блокировке пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// PATCH /api/users/:id/activate - активировать пользователя (только админ)
router.patch('/:id/activate', auth, requireRole(['admin']), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    await user.update({ is_active: true });

    res.json({
      message: 'Пользователь активирован',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        is_active: user.is_active
      }
    });
  } catch (error) {
    console.error('❌ Ошибка при активации пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;