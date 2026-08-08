process.env.PRESENCE_GRACE_MS = '100';
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let mongoServer;

async function setupTestDB() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  return uri;
}

async function teardownTestDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
}

async function clearCollections() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

async function createRoomAsUser(app, userPayload) {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userPayload);
  const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
  const roomId = roomRes.body.room._id;
  return { agent, roomId };
}

async function joinRoomAsUser(app, userPayload, roomCode) {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userPayload);
  await agent.post('/rooms/join').send({ code: roomCode });
  return agent;
}

module.exports = {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
  joinRoomAsUser,
};
