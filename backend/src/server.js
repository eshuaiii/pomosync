const mongoose = require('mongoose');
const { createApp, startServer } = require('./app');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/pomosync';
const PORT = process.env.PORT || 3000;

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    const { app, sessionMiddleware } = createApp(MONGO_URI);
    const server = await startServer(app, sessionMiddleware, PORT);
    console.log(`Server is running on port ${server.address().port}`);
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });
