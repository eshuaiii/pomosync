const request = require('supertest');
const { createApp } = require('../src/app');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app;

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

describe('POST /auth/signup', () => {
  const validUser = {
    username: 'aco',
    name: 'Alison Co',
    email: 'aco@example.com',
    password: 'Password123!'
  };

  it('creates a new user and returns it without the password hash', async () => {
    const res = await request(app).post('/auth/signup').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('aco@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user._id).toBeDefined();
  });

  it('logs the user in immediately (session cookie set)', async () => {
    const res = await request(app).post('/auth/signup').send(validUser);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('rejects signup with missing fields', async () => {
    const res = await request(app).post('/auth/signup').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_FIELDS');
  });

  it('rejects an invalid email format', async () => {
    const res = await request(app)
      .post('/auth/signup')
      .send({ ...validUser, email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_EMAIL');
  });

  it('rejects a weak password', async () => {
    const res = await request(app)
      .post('/auth/signup')
      .send({ ...validUser, password: 'weak' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WEAK_PASSWORD');
  });

  it('rejects duplicate email', async () => {
    await request(app).post('/auth/signup').send(validUser);
    const res = await request(app).post('/auth/signup').send({
      ...validUser,
      username: 'different'
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });

  it('rejects duplicate username', async () => {
    await request(app).post('/auth/signup').send(validUser);
    const res = await request(app).post('/auth/signup').send({
      ...validUser,
      email: 'different@example.com'
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });
});

describe('POST /auth/login', () => {
  const validUser = {
    username: 'aco',
    name: 'Alison Co',
    email: 'aco@example.com',
    password: 'Password123!'
  };

  beforeEach(async () => {
    await request(app).post('/auth/signup').send(validUser);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(validUser.email);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('rejects incorrect password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: validUser.email, password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects unknown email', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('GET /auth/me', () => {
  const validUser = {
    username: 'aco',
    name: 'Alison Co',
    email: 'aco@example.com',
    password: 'Password123!'
  };

  it('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns the current user when authenticated', async () => {
    const agent = request.agent(app); // persists cookies across requests
    await agent.post('/auth/signup').send(validUser);

    const res = await agent.get('/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(validUser.email);
  });
});

describe('POST /auth/logout', () => {
  const validUser = {
    username: 'aco',
    name: 'Alison Co',
    email: 'aco@example.com',
    password: 'Password123!'
  };

  it('destroys the session so /auth/me returns 401 after logout', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(validUser);

    const logoutRes = await agent.post('/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const meRes = await agent.get('/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('returns 401 if not logged in', async () => {
    const res = await request(app).post('/auth/logout');
    expect(res.status).toBe(401);
  });
});