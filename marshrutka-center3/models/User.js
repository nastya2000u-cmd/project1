import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import bcrypt from 'bcryptjs';

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    role: {
        type: DataTypes.ENUM('passenger', 'dispatcher', 'admin', 'driver'), // ДОБАВЬТЕ 'driver'
        defaultValue: 'passenger'
    },
    first_name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    last_name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    phone: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'users',
    timestamps: true,
    hooks: {
        beforeCreate: async (user) => {
            if (user.password) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('password') && user.password) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

User.prototype.checkPassword = async function (password) {
    try {
        console.log('🔐 Проверка пароля для:', this.email);
        console.log('🔐 Введенный пароль:', password);
        console.log('🔐 Хеш в базе:', this.password);

        const result = await bcrypt.compare(password, this.password);
        console.log('🔐 Результат проверки:', result);

        return result;
    } catch (error) {
        console.error('❌ Ошибка проверки пароля:', error);
        throw new Error('Ошибка проверки пароля');
    }
};
// В models/User.js добавьте:
User.associate = function (models) {
    // У пользователя может быть много бронирований как пассажира
    User.hasMany(models.Booking, {
        foreignKey: 'passengerId',
        as: 'bookingsAsPassenger'
    });

    // У пользователя может быть много бронирований как водителя
    User.hasMany(models.Booking, {
        foreignKey: 'driverId',
        as: 'bookingsAsDriver'
    });

    // У пользователя может быть много автомобилей как водителя
    User.hasMany(models.Vehicle, {
        foreignKey: 'driverId',
        as: 'vehicles'
    });
};
export default User;