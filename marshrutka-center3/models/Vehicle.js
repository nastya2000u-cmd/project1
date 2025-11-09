import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Vehicle = sequelize.define('Vehicle', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    license_plate: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
        field: 'license_plate'
    },
    model: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    capacity: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    color: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    year: {
        type: DataTypes.INTEGER,
        allowNull: true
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
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_active'
    }
}, {
    tableName: 'vehicles',
    timestamps: true
});

Vehicle.associate = function (models) {
    Vehicle.hasMany(models.Booking, {
        foreignKey: 'vehicleId',
        as: 'bookings'
    });

    Vehicle.belongsTo(models.User, {
        foreignKey: 'driverId',
        as: 'driver'
    });
};

export default Vehicle;