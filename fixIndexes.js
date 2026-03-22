require('dotenv').config();
const mongoose = require('mongoose');

const fix = async () => {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/erp_system');
    try {
        await mongoose.connection.db.collection('students').dropIndex('enrollmentNo_1');
        console.log('Dropped enrollmentNo_1 index');
    } catch (e) {
        console.log('Index not found or already dropped:', e.message);
    }
    process.exit(0);
};
fix();
