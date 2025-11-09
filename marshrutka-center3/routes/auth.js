import express from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Регистрация пользователя
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, role = 'passenger' } = req.body;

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

    // Создаем JWT токен
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Пользователь успешно зарегистрирован',
      token,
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
    console.error('Ошибка регистрации:', error);
    res.status(500).json({ message: 'Ошибка сервера при регистрации' });
  }
});

// Вход пользователя
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔑 Попытка входа:', email);

    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.log('❌ Пользователь не найден:', email);
      return res.status(400).json({ message: 'Неверный email или пароль' });
    }

    console.log('🔑 Найден пользователь:', user.email);
    console.log('🔑 Хеш пароля в БД:', user.password);

    const isPasswordValid = await user.checkPassword(password);
    console.log('🔑 Результат проверки пароля:', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ Неверный пароль для:', email);
      return res.status(400).json({ message: 'Неверный email или пароль' });
    }

    // Проверяем активность пользователя
    if (!user.is_active) {
      return res.status(400).json({ message: 'Аккаунт заблокирован' });
    }

    // Создаем JWT токен
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Успешный вход',
      token,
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
    console.error('Ошибка входа:', error);
    res.status(500).json({ message: 'Ошибка сервера при входе' });
  }
});

// Получение текущего пользователя
router.get('/me', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        first_name: req.user.first_name,
        last_name: req.user.last_name,
        phone: req.user.phone,
        role: req.user.role
      }
    });
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

export default router;