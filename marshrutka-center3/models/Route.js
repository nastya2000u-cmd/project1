import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Route = sequelize.define('Route', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    startPoint: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'start_point'
    },
    endPoint: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'end_point'
    },
    distance: {
        type: DataTypes.FLOAT,
        allowNull: true
    },
    duration: {
        type: DataTypes.INTEGER, // в минутах
        allowNull: true
    },
    basePrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: 'base_price'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    }
}, {
    tableName: 'routes',
    timestamps: true
});
// В models/Route.js добавьте:
Route.associate = function(models) {
    // У маршрута может быть много бронирований
    Route.hasMany(models.Booking, {
        foreignKey: 'routeId',
        as: 'bookings'
    });
};
export default Route;