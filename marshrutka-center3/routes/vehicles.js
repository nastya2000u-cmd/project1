import express from 'express';
import { Vehicle, User } from '../models/index.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/vehicles - все автомобили (доступно без авторизации)
router.get('/', async (req, res) => {
    try {
        console.log('📦 Запрос на получение автомобилей...');
        const vehicles = await Vehicle.findAll({
            include: [
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name', 'phone']
                }
            ],
            attributes: { exclude: [] } // Это предотвратит автоматическое добавление полей
        });

        console.log(`✅ Найдено автомобилей: ${vehicles.length}`);
        res.json(vehicles);
    } catch (error) {
        console.error('❌ Ошибка при получении автомобилей:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// GET /api/vehicles/available - только доступные автомобили
router.get('/available', async (req, res) => {
    try {
        console.log('📦 Запрос на получение ДОСТУПНЫХ автомобилей...');

        const vehicles = await Vehicle.findAll({
            where: {
                is_active: false // 🔧 Теперь должно работать
            },
            include: [{
                model: User,
                as: 'driver',
                attributes: ['id', 'first_name', 'last_name', 'phone']
            }],
            attributes: { exclude: [] }
        });

        console.log(`✅ Найдено ДОСТУПНЫХ автомобилей: ${vehicles.length}`);

        // Отладочная информация
        vehicles.forEach(v => {
            console.log(`🚗 Доступный: ${v.model} (${v.license_plate}) - is_active: ${v.is_active}, driver: ${v.driver ? 'есть' : 'нет'}`);
        });

        res.json(vehicles);
    } catch (error) {
        console.error('❌ Ошибка при получении доступных автомобилей:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// GET /api/vehicles - все автомобили (доступно без авторизации)
router.get('/', async (req, res) => {
    try {
        console.log('📦 Запрос на получение автомобилей...');
        const vehicles = await Vehicle.findAll({
            include: [
                {
                    model: User,
                    as: 'driver',
                    attributes: ['id', 'first_name', 'last_name', 'phone']
                }
            ]
            // 🔧 Убрали where фильтр - показываем ВСЕ автомобили
        });

        console.log(`✅ Найдено автомобилей: ${vehicles.length}`);
        res.json(vehicles);
    } catch (error) {
        console.error('❌ Ошибка при получении автомобилей:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// 🔧 ДОБАВЬТЕ новый endpoint для получения только доступных автомобилей
// GET /api/vehicles/available - только доступные автомобили (неактивные)
router.get('/available', async (req, res) => {
    try {
        console.log('📦 Запрос на получение ДОСТУПНЫХ автомобилей...');
        const vehicles = await Vehicle.findAll({
            where: {
                is_active: false // 🔧 Только неактивные автомобили
            },
            include: [{
                model: User,
                as: 'driver',
                attributes: ['id', 'first_name', 'last_name', 'phone']
            }]
        });

        console.log(`✅ Найдено ДОСТУПНЫХ автомобилей: ${vehicles.length}`);
        res.json(vehicles);
    } catch (error) {
        console.error('❌ Ошибка при получении доступных автомобилей:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// POST /api/vehicles - создать автомобиль
router.post('/', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
    try {
        console.log('🚗 Данные для создания автомобиля:', req.body);

        const { license_plate, model, capacity, color, year, driver_id } = req.body;

        // Валидация обязательных полей
        if (!license_plate || !model || !capacity) {
            return res.status(400).json({
                error: 'Заполните обязательные поля: гос. номер, модель, вместимость'
            });
        }

        const vehicle = await Vehicle.create({
            license_plate,
            model,
            capacity: parseInt(capacity),
            color: color || 'Не указан',
            year: year ? parseInt(year) : null,
            driverId: driver_id || null,
            isActive: false // 🔧 ИЗМЕНЕНО: новый автомобиль неактивен по умолчанию
        });

        const vehicleWithDriver = await Vehicle.findByPk(vehicle.id, {
            include: [{
                model: User,
                as: 'driver',
                attributes: ['id', 'first_name', 'last_name', 'phone']
            }],
            attributes: { exclude: [] }
        });

        console.log('✅ Автомобиль создан (неактивен):', {
            id: vehicleWithDriver.id,
            model: vehicleWithDriver.model,
            isActive: vehicleWithDriver.isActive, // 🔧 Проверь этот статус
            driverId: vehicleWithDriver.driverId
        });
        res.status(201).json(vehicleWithDriver);
    } catch (error) {
        console.error('❌ Ошибка при создании автомобиля:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

// PUT /api/vehicles/:id - обновить автомобиль (только админ/диспетчер)
router.put('/:id', auth, requireRole(['admin', 'dispatcher']), async (req, res) => {
    try {
        const vehicle = await Vehicle.findByPk(req.params.id);

        if (!vehicle) {
            return res.status(404).json({ error: 'Автомобиль не найден' });
        }

        await vehicle.update(req.body);

        const updatedVehicle = await Vehicle.findByPk(vehicle.id, {
            include: [{
                model: User,
                as: 'driver',
                attributes: ['id', 'first_name', 'last_name', 'phone']
            }]
        });

        res.json(updatedVehicle);
    } catch (error) {
        console.error('Ошибка при обновлении автомобиля:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// DELETE /api/vehicles/:id - удалить автомобиль (только админ)
router.delete('/:id', auth, requireRole(['admin']), async (req, res) => {
    try {
        const vehicle = await Vehicle.findByPk(req.params.id);

        if (!vehicle) {
            return res.status(404).json({ error: 'Автомобиль не найден' });
        }

        await vehicle.destroy();
        res.json({ message: 'Автомобиль удален' });
    } catch (error) {
        console.error('Ошибка при удалении автомобиля:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

export default router;