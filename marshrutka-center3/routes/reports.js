import express from 'express';
import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Booking, Route, User } from '../models/index.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/statistics - общая статистика
router.get('/statistics', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
  try {
    console.log('📊 Запрос статистики с параметрами:', req.query);
    
    const { startDate, endDate } = req.query;
    
    let bookingWhere = {};
    let dateWhere = {};
    
    // Добавляем фильтр по дате если указаны
    if (startDate && endDate) {
      dateWhere = {
        booking_date: {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
      };
      console.log('📅 Фильтр по дате:', startDate, 'до', endDate);
    }

    const totalBookings = await Booking.count({
      where: dateWhere
    });
    
    const completedTrips = await Booking.count({ 
      where: { 
        ...dateWhere,
        status: 'completed' 
      }
    });
    
    // Общий доход
    const revenueResult = await Booking.findOne({
      where: { 
        ...dateWhere,
        status: 'completed' 
      },
      attributes: [
        [sequelize.fn('SUM', sequelize.col('total_price')), 'totalRevenue']
      ],
      raw: true
    });
    
    // Средний рейтинг
    const ratingResult = await Booking.findOne({
      where: { 
        ...dateWhere,
        rating: { [Op.ne]: null } 
      },
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'averageRating']
      ],
      raw: true
    });

    const stats = {
      totalBookings,
      completedTrips,
      totalRevenue: revenueResult?.totalRevenue || 0,
      averageRating: ratingResult?.averageRating ? 
        parseFloat(ratingResult.averageRating).toFixed(1) : '0.0'
    };

    console.log('✅ Статистика сформирована:', stats);
    res.json(stats);
  } catch (error) {
    console.error('❌ Ошибка при получении статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
  }
});

// GET /api/reports/trips - отчет по поездкам
router.get('/trips', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let whereCondition = { status: 'completed' };
    
    if (startDate && endDate) {
      whereCondition.booking_date = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const trips = await Booking.findAll({
      where: whereCondition,
      include: [
        {
          model: Route,
          attributes: ['id', 'name', 'start_point', 'end_point']
        },
        {
          model: User,
          as: 'passenger',
          attributes: ['id', 'first_name', 'last_name']
        },
        {
          model: User,
          as: 'driver',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['booking_date', 'DESC']]
    });

    res.json(trips);
  } catch (error) {
    console.error('❌ Ошибка при получении отчета по поездкам:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// GET /api/reports/reviews - отчет по отзывам
router.get('/reviews', auth, requireRole(['admin']), async (req, res) => {
  try {
    const reviews = await Booking.findAll({
      where: {
        rating: { [Op.ne]: null }
      },
      include: [
        {
          model: Route,
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'passenger',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['updatedAt', 'DESC']]
    });

    res.json(reviews);
  } catch (error) {
    console.error('❌ Ошибка при получении отчета по отзывам:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;