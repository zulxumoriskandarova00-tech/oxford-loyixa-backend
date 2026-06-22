require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const seedDatabase = require('./utils/seedData');
const socketManager = require('./utils/socket');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect to Database (MongoDB or fallback local JSON database)
    await connectDB();

    // 2. Preload/Seed initial data (Admin account, books, hundreds of questions, etc.)
    await seedDatabase();

    // 3. Create HTTP Server
    const server = http.createServer(app);

    // 4. Initialize Socket.IO
    socketManager.init(server);
    console.log('Socket.IO initialized successfully.');

    // 5. Start Server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log('==================================================');
      console.log(`API URL: http://localhost:${PORT}/api`);
      console.log(`Health Check: http://localhost:${PORT}/health`);
      console.log('==================================================');
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
