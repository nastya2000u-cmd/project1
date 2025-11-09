import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Импорт маршрутов
import authRoutes from './routes/auth.js';
import bookingRoutes from './routes/bookings.js';
import routeRoutes from './routes/routes.js';
import vehicleRoutes from './routes/vehicles.js';
import userRoutes from './routes/users.js';
import reportRoutes from './routes/reports.js';

// Импорт моделей
import { sequelize } from './models/index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Статические файлы
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Публичный эндпоинт для автомобилей (ДОБАВЬТЕ ЭТО ПЕРЕД ОСНОВНЫМ ОБРАБОТЧИКОМ)
app.get('/api/public/vehicles', async (req, res) => {
    try {
        const { Vehicle, User } = await import('./models/index.js');
        const vehicles = await Vehicle.findAll({
            include: [{
                model: User,
                as: 'driver',
                attributes: ['id', 'first_name', 'last_name']
            }],
            where: { is_active: true }
        });

        res.json(vehicles);
    } catch (error) {
        console.error('❌ Ошибка публичного эндпоинта vehicles:', error);
        res.status(500).json({ error: error.message });
    }
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
// Синхронизация моделей
await sequelize.sync({
    alter: false, // ИЗМЕНЕНО: отключаем alter для существующих таблиц
    force: false  // Не пересоздавать таблицы
});
console.log('✅ Database synced successfully.');

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connection established successfully.');
    
    // Используем безопасную синхронизацию
    await sequelize.sync({ 
      alter: false, // Не изменять существующие таблицы
      force: false  // Не пересоздавать таблицы
    });
    console.log('✅ Database connected successfully.');
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });
    
  } catch (error) {
    console.error('❌ Unable to start server:', error);
    process.exit(1);
  }
};

startServer();