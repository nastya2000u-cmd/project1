import express from 'express';
import { Route } from '../models/index.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/routes - все маршруты (публичный доступ)
router.get('/', async (req, res) => {
  try {
    const routes = await Route.findAll({
      where: { is_active: true },
      order: [['name', 'ASC']]
    });

    res.json(routes);
  } catch (error) {
    console.error('Ошибка при получении маршрутов:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// GET /api/routes/:id - конкретный маршрут (публичный доступ)
router.get('/:id', async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id);

    if (!route) {
      return res.status(404).json({ error: 'Маршрут не найден' });
    }

    res.json(route);
  } catch (error) {
    console.error('Ошибка:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// POST /api/routes - создать маршрут (только админ)
router.post('/', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { name, start_point, end_point, distance, duration, base_price } = req.body;

    // ИСПРАВЛЕНО: используем правильные названия полей для модели
    const route = await Route.create({
      name,
      startPoint: start_point,  // ← конвертируем в camelCase для модели
      endPoint: end_point,      // ← конвертируем в camelCase для модели
      distance,
      duration,
      basePrice: base_price,    // ← конвертируем в camelCase для модели
      is_active: true
    });

    res.status(201).json(route);
  } catch (error) {
    console.error('Ошибка при создании маршрута:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// PUT /api/routes/:id - обновить маршрут (только админ)
router.put('/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id);

    if (!route) {
      return res.status(404).json({ error: 'Маршрут не найден' });
    }

    // ИСПРАВЛЕНО: конвертируем поля для обновления
    const updateData = {
      ...req.body,
      startPoint: req.body.start_point || route.startPoint,
      endPoint: req.body.end_point || route.endPoint,
      basePrice: req.body.base_price || route.basePrice
    };

    await route.update(updateData);
    res.json(route);
  } catch (error) {
    console.error('Ошибка при обновлении маршрута:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// DELETE /api/routes/:id - удалить маршрут (только админ)
router.delete('/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id);

    if (!route) {
      return res.status(404).json({ error: 'Маршрут не найден' });
    }

    await route.destroy();
    res.json({ message: 'Маршрут удален' });
  } catch (error) {
    console.error('Ошибка при удалении маршрута:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;