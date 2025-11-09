import { User, sequelize } from '../models/index.js';

async function checkPasswords() {
    try {
        const users = await User.findAll();

        console.log('🔍 Checking user passwords:');
        for (const user of users) {
            const isValid = await user.comparePassword('123456');
            console.log(`- ${user.email}: password "123456" is ${isValid ? 'VALID' : 'INVALID'}`);
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await sequelize.close();
    }
}

checkPasswords();