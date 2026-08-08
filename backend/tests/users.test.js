const request = require('supertest');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const UserPhoto = require('../src/models/UserPhoto');
const Room = require('../src/models/Room');
const RoomMember = require('../src/models/RoomMember');
const Task = require('../src/models/Task');
const StudySession = require('../src/models/StudySession');
const ChatMessage = require('../src/models/ChatMessage');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app;

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'Password123!',
};

const userB = {
  username: 'eshuai',
  name: 'Eric Shuai',
  email: 'eshuai@example.com',
  password: 'Password456!',
};

beforeAll(async () => {
  const uri = await setupTestDB();
  ({ app } = createApp(uri));
});

afterAll(async () => {
  await teardownTestDB();
});

afterEach(async () => {
  await clearCollections();
});

// Signs up a user and returns an authenticated agent plus the created user.
async function signupAgent(payload) {
  const agent = request.agent(app);
  const res = await agent.post('/auth/signup').send(payload);
  return { agent, user: res.body.user };
}

describe('PATCH /users/:userId (profile + email)', () => {
  it('updates name and username', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent
      .patch(`/users/${user._id}`)
      .send({ name: 'New Name', username: 'newname' });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('New Name');
    expect(res.body.user.username).toBe('newname');
  });

  it('changes the email to a valid address', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent
      .patch(`/users/${user._id}`)
      .send({ email: 'Alison.New@Example.com' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alison.new@example.com');
  });

  it('rejects an invalid email format', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent
      .patch(`/users/${user._id}`)
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_EMAIL');
  });

  it('rejects an email already in use', async () => {
    const { agent, user } = await signupAgent(userA);
    await signupAgent(userB);

    const res = await agent
      .patch(`/users/${user._id}`)
      .send({ email: userB.email });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it("forbids updating another user's profile", async () => {
    const { agent } = await signupAgent(userA);
    const { user: other } = await signupAgent(userB);

    const res = await agent
      .patch(`/users/${other._id}`)
      .send({ name: 'Hacker' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('profile photo endpoints', () => {
  // A real (tiny) PNG so sharp can process it.
  function makeTestImage() {
    return sharp({
      create: {
        width: 640,
        height: 480,
        channels: 3,
        background: { r: 120, g: 40, b: 200 },
      },
    })
      .png()
      .toBuffer();
  }

  it('uploads a photo, stores it resized, and serves it back', async () => {
    const { agent, user } = await signupAgent(userA);
    const image = await makeTestImage();

    const res = await agent
      .post(`/users/${user._id}/photo`)
      .attach('photo', image, { filename: 'me.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.user.profilePhoto).toMatch(
      new RegExp(`^/api/users/${user._id}/photo\\?v=\\d+$`)
    );

    const photoRes = await agent.get(`/users/${user._id}/photo`);
    expect(photoRes.status).toBe(200);
    expect(photoRes.headers['content-type']).toContain('image/webp');

    const stored = sharp(photoRes.body);
    const meta = await stored.metadata();
    expect(meta.width).toBe(256);
    expect(meta.height).toBe(256);
  });

  it('rejects non-image files', async () => {
    const { agent, user } = await signupAgent(userA);

    const res = await agent
      .post(`/users/${user._id}/photo`)
      .attach('photo', Buffer.from('not an image'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('rejects a corrupt image body', async () => {
    const { agent, user } = await signupAgent(userA);

    const res = await agent
      .post(`/users/${user._id}/photo`)
      .attach('photo', Buffer.from('garbage bytes'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_IMAGE');
  });

  it("forbids uploading to another user's profile", async () => {
    const { agent } = await signupAgent(userA);
    const { user: other } = await signupAgent(userB);
    const image = await makeTestImage();

    const res = await agent
      .post(`/users/${other._id}/photo`)
      .attach('photo', image, { filename: 'me.png', contentType: 'image/png' });

    expect(res.status).toBe(403);
  });

  it('removes the photo and clears profilePhoto', async () => {
    const { agent, user } = await signupAgent(userA);
    const image = await makeTestImage();

    await agent
      .post(`/users/${user._id}/photo`)
      .attach('photo', image, { filename: 'me.png', contentType: 'image/png' });

    const res = await agent.delete(`/users/${user._id}/photo`);
    expect(res.status).toBe(200);
    expect(res.body.user.profilePhoto).toBeNull();

    expect(await UserPhoto.countDocuments({ userId: user._id })).toBe(0);

    const photoRes = await agent.get(`/users/${user._id}/photo`);
    expect(photoRes.status).toBe(404);
  });

  it('deletes the photo bytes when the account is deleted', async () => {
    const { agent, user } = await signupAgent(userA);
    const image = await makeTestImage();

    await agent
      .post(`/users/${user._id}/photo`)
      .attach('photo', image, { filename: 'me.png', contentType: 'image/png' });

    await agent.delete(`/users/${user._id}`);

    expect(await UserPhoto.countDocuments({ userId: user._id })).toBe(0);
  });
});

describe('PATCH /users/:userId/password', () => {
  it('changes the password with the correct current password', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent
      .patch(`/users/${user._id}/password`)
      .send({
        currentPassword: userA.password,
        newPassword: 'NewPassword123!',
      });

    expect(res.status).toBe(200);

    // Old password no longer works, new one does
    const failed = await request(app)
      .post('/auth/login')
      .send({ email: userA.email, password: userA.password });
    expect(failed.status).toBe(401);

    const ok = await request(app)
      .post('/auth/login')
      .send({ email: userA.email, password: 'NewPassword123!' });
    expect(ok.status).toBe(200);
  });

  it('rejects an incorrect current password', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent.patch(`/users/${user._id}/password`).send({
      currentPassword: 'WrongPassword123!',
      newPassword: 'NewPassword123!',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_PASSWORD');
  });

  it('rejects a weak new password', async () => {
    const { agent, user } = await signupAgent(userA);
    const res = await agent.patch(`/users/${user._id}/password`).send({
      currentPassword: userA.password,
      newPassword: 'weak',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WEAK_PASSWORD');
  });

  it("forbids changing another user's password", async () => {
    const { agent } = await signupAgent(userA);
    const { user: other } = await signupAgent(userB);

    const res = await agent.patch(`/users/${other._id}/password`).send({
      currentPassword: userB.password,
      newPassword: 'NewPassword123!',
    });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /users/:userId', () => {
  it('deletes the account and ends the session', async () => {
    const { agent, user } = await signupAgent(userA);

    const res = await agent.delete(`/users/${user._id}`);
    expect(res.status).toBe(200);

    expect(await User.findById(user._id)).toBeNull();

    // Session should be destroyed
    const meRes = await agent.get('/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('cascade-cleans hosted rooms and the user\'s data', async () => {
    const { agent, user } = await signupAgent(userA);
    const { user: member } = await signupAgent(userB);

    // Host creates a room (room + host membership + timer + music created)
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;

    // Second user joins the hosted room
    await RoomMember.create({ roomId, userId: member._id, role: 'participant' });

    // Some data scoped to the room / owned by the host
    await Task.create({ roomId, userId: user._id, title: 'Task' });
    await StudySession.create({ roomId, userId: user._id, durationSeconds: 60 });
    await ChatMessage.create({ roomId, userId: user._id, body: 'hello' });

    const res = await agent.delete(`/users/${user._id}`);
    expect(res.status).toBe(200);

    expect(await Room.findById(roomId)).toBeNull();
    expect(await RoomMember.countDocuments({ roomId })).toBe(0);
    expect(await Task.countDocuments({ roomId })).toBe(0);
    expect(await StudySession.countDocuments({ userId: user._id })).toBe(0);
    expect(await ChatMessage.countDocuments({ userId: user._id })).toBe(0);
  });

  it("forbids deleting another user's account", async () => {
    const { agent } = await signupAgent(userA);
    const { user: other } = await signupAgent(userB);

    const res = await agent.delete(`/users/${other._id}`);
    expect(res.status).toBe(403);

    expect(await User.findById(other._id)).not.toBeNull();
  });
});
