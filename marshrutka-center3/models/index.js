import sequelize from '../config/database.js';
import User from './User.js';
import Route from './Route.js';
import Vehicle from './Vehicle.js';
import Booking from './Booking.js';

// Определение моделей
const models = {
    User,
    Route,
    Vehicle,
    Booking
};

// Вызов ассоциаций для моделей
Object.keys(models).forEach(modelName => {
    if (models[modelName].associate) {
        models[modelName].associate(models);
    }
});

export {
    sequelize,
    User,
    Route,
    Vehicle,
    Booking
};

export default models;