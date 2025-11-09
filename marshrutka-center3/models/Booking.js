import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Booking = sequelize.define('Booking', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    passengerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'passenger_id',
        references: {
            model: 'users',
            key: 'id'
        }
    },
    routeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'route_id',
        references: {
            model: 'routes',
            key: 'id'
        }
    },
    vehicleId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'vehicle_id',
        references: {
            model: 'vehicles',
            key: 'id'
        }
    },
    driverId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'driver_id',
        references: {
            model: 'users',
            key: 'id'
        }
    },
    bookingDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: 'booking_date'
    },
    departureTime: {
        type: DataTypes.TIME,
        allowNull: false,
        field: 'departure_time'
    },
    seats: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1
        }
    },
    totalPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: 'total_price'
    },
    status: {
        type: DataTypes.ENUM('pending', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'),
        defaultValue: 'pending'
    },
    paymentStatus: {
        type: DataTypes.ENUM('pending', 'paid', 'refunded'),
        defaultValue: 'pending',
        field: 'payment_status'
    },
    rating: {
        type: DataTypes.INTEGER,
        allowNull: true,
        validate: {
            min: 1,
            max: 5
        }
    },
    reviewComment: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'review_comment'
    }
}, {
    tableName: 'bookings',
    timestamps: true
});

Booking.associate = function(models) {
    // Бронирование принадлежит пассажиру
    Booking.belongsTo(models.User, {
        foreignKey: 'passengerId',
        as: 'passenger'
    });
    
    // Бронирование принадлежит маршруту
    Booking.belongsTo(models.Route, {
        foreignKey: 'routeId',
        as: 'route' // Обратите внимание на заглавную R
    });
    
    // Бронирование принадлежит автомобилю
    Booking.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle'
    });
    
    // Бронирование принадлежит водителю
    Booking.belongsTo(models.User, {
        foreignKey: 'driverId',
        as: 'driver'
    });
};

export default Booking;