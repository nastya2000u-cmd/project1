import { Op } from 'sequelize';
import express from 'express';
import { Booking, Route, Vehicle, User } from '../models/index.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/bookings/my-bookings - бронирования текущего пользователя
router.get('/my-bookings', auth, async (req, res) => {
    try {
        console.log('🎫 Запрос моих бронирований для пользователя:', req.user.id);

        const bookings = await Booking.findAll({
            where: { passengerId: req.user.id },
            include: [
                {
                    model: Route,
                    as: 'route', // ← ИСПРАВЛЕНО: 'route' вместо 'Route'
                    attributes: ['id', 'name', 'start_point', 'end_point', 'distance', 'duration', 'base_price']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model', 'capacity', 'color'],
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name', 'phone']
                    }]
                },
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name', 'phone']
                }
            ],
            order: [['bookingDate', 'DESC']]
        });

        console.log(`✅ Найдено бронирований: ${bookings.length}`);
        res.json(bookings);
    } catch (error) {
        console.error('❌ Ошибка при получении бронирований:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

// GET /api/bookings - все бронирования (только админ/диспетчер)
router.get('/', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
    try {
        const bookings = await Booking.findAll({
            include: [
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone']
                },
                {
                    model: Route,
                    as: 'route', // ← ИСПРАВЛЕНО
                    attributes: ['id', 'name', 'start_point', 'end_point']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model'],
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name']
                    }]
                },
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name']
                }
            ],
            order: [['bookingDate', 'DESC']]
        });

        res.json(bookings);
    } catch (error) {
        console.error('Ошибка при получении бронирований:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// GET /api/bookings/:id - конкретное бронирование
router.get('/:id', auth, async (req, res) => {
    try {
        const booking = await Booking.findByPk(req.params.id, {
            include: [
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone']
                },
                {
                    model: Route,
                    as: 'route', // ← ИСПРАВЛЕНО
                    attributes: ['id', 'name', 'start_point', 'end_point', 'distance', 'duration', 'base_price']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model', 'capacity', 'color'],
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name', 'phone']
                    }]
                },
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name', 'phone']
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем, что пользователь имеет доступ к этому бронированию
        if (req.user.role === 'passenger' && booking.passengerId !== req.user.id) {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        res.json(booking);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Остальные методы остаются без изменений
// POST /api/bookings - создать бронирование
router.post('/', auth, requireRole(['passenger']), async (req, res) => {
    try {
        const { route_id, booking_date, departure_time, seats } = req.body;

        // Находим маршрут чтобы получить цену
        const route = await Route.findByPk(route_id);
        if (!route) {
            return res.status(404).json({ error: 'Маршрут не найден' });
        }

        // РАССЧИТЫВАЕМ ОБЩУЮ ЦЕНУ
        const basePrice = route.base_price || route.basePrice || 0;
        const total_price = basePrice * seats;

        console.log('💰 Расчет цены:', {
            basePrice: basePrice,
            seats: seats,
            total_price: total_price
        });

        const booking = await Booking.create({
            passengerId: req.user.id,  // ← ИСПРАВЛЕНО: camelCase для модели
            routeId: route_id,         // ← ИСПРАВЛЕНО: camelCase для модели
            bookingDate: booking_date, // ← ИСПРАВЛЕНО: camelCase для модели
            departureTime: departure_time, // ← ИСПРАВЛЕНО: camelCase для модели
            seats: seats,
            totalPrice: total_price,   // ← ИСПРАВЛЕНО: camelCase для модели
            status: 'pending',
            paymentStatus: 'pending'
        });

        // Загружаем связанные данные для ответа
        const bookingWithDetails = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Route,
                    as: 'route',
                    attributes: ['id', 'name', 'start_point', 'end_point', 'base_price']
                },
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                }
            ]
        });

        res.status(201).json(bookingWithDetails);
    } catch (error) {
        console.error('Ошибка при создании бронирования:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});
// PATCH /api/bookings/:id/cancel - отменить бронирование
router.patch('/:id/cancel', auth, async (req, res) => {
    try {
        console.log('❌ Отмена бронирования:', req.params.id);

        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем права доступа
        if (req.user.role === 'passenger' && booking.passengerId !== req.user.id) {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        // Проверяем, можно ли отменить бронирование
        if (!['pending', 'confirmed'].includes(booking.status)) {
            return res.status(400).json({
                error: 'Невозможно отменить бронирование с текущим статусом'
            });
        }

        await booking.update({
            status: 'cancelled',
            paymentStatus: booking.paymentStatus === 'paid' ? 'refunded' : 'pending'
        });

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Route,
                    as: 'route',
                    attributes: ['id', 'name', 'start_point', 'end_point']
                },
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                }
            ]
        });

        console.log('✅ Бронирование отменено:', updatedBooking.id);
        res.json({
            message: 'Бронирование отменено',
            booking: updatedBooking
        });
    } catch (error) {
        console.error('❌ Ошибка при отмене бронирования:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});
// PUT /api/bookings/:id - обновить бронирование
router.put('/:id', auth, async (req, res) => {
    try {
        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем права доступа
        if (req.user.role === 'passenger' && booking.passengerId !== req.user.id) {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        await booking.update(req.body);

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Route,
                    as: 'route', // ← ИСПРАВЛЕНО
                    attributes: ['id', 'name', 'start_point', 'end_point', 'distance', 'duration', 'base_price']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model', 'capacity', 'color'],
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name', 'phone']
                    }]
                }
            ]
        });

        res.json(updatedBooking);
    } catch (error) {
        console.error('Ошибка при обновлении бронирования:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// PUT /api/bookings/:id/assign - назначить автомобиль и водителя (диспетчер/админ)
// PUT /api/bookings/:id/assign - назначить автомобиль и водителя
router.put('/:id/assign', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
    try {
        console.log('🚗 Назначение водителя для бронирования:', req.params.id, 'данные:', req.body);

        const { vehicleId, driverId } = req.body;
        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем существование автомобиля и водителя
        let vehicle = null;
        if (vehicleId) {
            vehicle = await Vehicle.findByPk(vehicleId);
            if (!vehicle) {
                return res.status(404).json({ error: 'Автомобиль не найден' });
            }
            console.log('🚗 Статус автомобиля ДО назначения:', {
                id: vehicle.id,
                license_plate: vehicle.license_plate,
                isActive: vehicle.isActive, // 🔧 ИСПРАВЛЕНО: isActive вместо is_active
                driverId: vehicle.driverId  // 🔧 ИСПРАВЛЕНО: driverId вместо driver_id
            });
        }

        if (driverId) {
            const driver = await User.findByPk(driverId);
            if (!driver) {
                return res.status(404).json({ error: 'Водитель не найден' });
            }
        }

        // 🔧 ОБНОВЛЯЕМ СТАТУС АВТОМОБИЛЯ
        if (vehicleId && driverId) {
            console.log('🔄 Обновление статуса автомобиля...');

            // Сначала снимаем водителя с предыдущего автомобиля
            await Vehicle.update(
                {
                    driverId: null,     // 🔧 ОСТАВЛЯЕМ camelCase
                    isActive: false     // 🔧 ОСТАВЛЯЕМ camelCase
                },
                {
                    where: {
                        driverId: driverId  // 🔧 ОСТАВЛЯЕМ camelCase
                    }
                }
            );

            // Затем назначаем на новый автомобиль
            const [affectedRows] = await Vehicle.update(
                {
                    driverId: driverId,  // 🔧 ИСПРАВЛЕНО: driverId вместо driver_id
                    isActive: true       // 🔧 ИСПРАВЛЕНО: isActive вместо is_active
                },
                { where: { id: vehicleId } }
            );

            console.log('✅ Статус автомобиля обновлен. Затронуто строк:', affectedRows);

            // 🔧 ПРОВЕРЯЕМ РЕЗУЛЬТАТ В БД
            const updatedVehicle = await Vehicle.findByPk(vehicleId);
            console.log('🚗 Статус автомобиля ПОСЛЕ обновления в БД:', {
                id: updatedVehicle.id,
                license_plate: updatedVehicle.license_plate,
                isActive: updatedVehicle.isActive,  // 🔧 ИСПРАВЛЕНО: isActive
                driverId: updatedVehicle.driverId   // 🔧 ИСПРАВЛЕНО: driverId
            });
        }

        // Обновляем бронирование
        await booking.update({
            vehicle_id: vehicleId,
            driver_id: driverId,
            status: 'assigned'
        });

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Route,
                    as: 'route',
                    attributes: ['id', 'name', 'start_point', 'end_point']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model', 'isActive'], // 🔧 ИСПРАВЛЕНО: isActive
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name']
                    }]
                },
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name']
                },
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                }
            ]
        });

        console.log('✅ Водитель назначен. Статус автомобиля в ответе:', updatedBooking.vehicle?.isActive); // 🔧 ИСПРАВЛЕНО: isActive

        res.json({
            message: 'Водитель и автомобиль назначены',
            booking: updatedBooking
        });
    } catch (error) {
        console.error('❌ Ошибка при назначении автомобиля:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

// DELETE /api/bookings/:id - отменить бронирование
router.delete('/:id', auth, async (req, res) => {
    try {
        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем права доступа
        if (req.user.role === 'passenger' && booking.passengerId !== req.user.id) {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        await booking.destroy();
        res.json({ message: 'Бронирование отменено' });
    } catch (error) {
        console.error('Ошибка при отмене бронирования:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});
// PATCH /api/bookings/:id/confirm - подтвердить бронирование (диспетчер/админ)
router.patch('/:id/confirm', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
    try {
        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        await booking.update({
            status: 'confirmed'
        });

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                },
                {
                    model: Route,
                    as: 'route',
                    attributes: ['id', 'name', 'start_point', 'end_point']
                }
            ]
        });

        res.json({
            message: 'Бронирование подтверждено',
            booking: updatedBooking
        });
    } catch (error) {
        console.error('Ошибка при подтверждении бронирования:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});
// PATCH /api/bookings/:id/review - оставить отзыв
router.patch('/:id/review', auth, async (req, res) => {
    try {
        console.log('📝 Оставление отзыва для бронирования:', req.params.id);

        const { rating, comment } = req.body;
        const booking = await Booking.findByPk(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        // Проверяем права доступа
        if (req.user.role === 'passenger' && booking.passengerId !== req.user.id) {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        // Проверяем, что поездка завершена
        if (booking.status !== 'completed') {
            return res.status(400).json({
                error: 'Отзыв можно оставить только для завершенных поездок'
            });
        }

        // Проверяем, что отзыв еще не оставлен
        if (booking.rating) {
            return res.status(400).json({
                error: 'Отзыв уже оставлен для этой поездки'
            });
        }

        // Проверяем валидность рейтинга
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                error: 'Рейтинг должен быть от 1 до 5'
            });
        }

        await booking.update({
            rating: parseInt(rating),
            reviewComment: comment || null
        });

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Route,
                    as: 'route',
                    attributes: ['id', 'name', 'start_point', 'end_point']
                },
                {
                    model: User,
                    as: 'passenger',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                },
                {
                    model: Vehicle,
                    as: 'vehicle',
                    attributes: ['id', 'license_plate', 'model'],
                    include: [{
                        model: User,
                        as: 'driver',
                        attributes: ['id', 'first_name', 'last_name']
                    }]
                }
            ]
        });

        console.log('✅ Отзыв сохранен:', updatedBooking.id);
        res.json({
            message: 'Отзыв успешно сохранен',
            booking: updatedBooking
        });
    } catch (error) {
        console.error('❌ Ошибка при сохранении отзыва:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

export default router;