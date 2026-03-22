const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const options = {
            maxPoolSize: process.env.NODE_ENV === 'production' ? 50 : 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            autoIndex: process.env.NODE_ENV !== 'production' // Don't build indexes in production
        };

        const conn = await mongoose.connect(process.env.MONGO_URI, options);
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

        // Connection Events
        mongoose.connection.on('disconnected', () => {
            console.error('❌ MongoDB disconnected! Trying to reconnect...');
        });

        mongoose.connection.on('reconnected', () => {
            console.info('✅ MongoDB reconnected!');
        });

        mongoose.connection.on('error', (err) => {
            console.error(`❌ MongoDB connection error: ${err.message}`);
        });

        // Handle application termination
        process.on('SIGINT', async () => {
            await mongoose.connection.close();
            console.log('MongoDB connection closed due to app termination');
            process.exit(0);
        });

    } catch (error) {
        console.error(`❌ MongoDB Connection Error Initial: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
