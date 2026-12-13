const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'testrefreshsecret';

const app = require('../src/app');
const { connectDb, closeDb, clearDb } = require('./utils/db');
const User = require('../src/modules/auth/user.model');

jest.setTimeout(60000);

beforeAll(async () => {
  await connectDb();
});

afterEach(async () => {
  await clearDb();
});

afterAll(async () => {
  await closeDb();
});

const generateToken = (userId) => {
  return jwt.sign({ sub: userId.toString(), role: 'student' }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

describe('Integration Tests (API & Express 5)', () => {
  let token;

  beforeEach(async () => {
    const user = await User.create({
      name: 'Integration Student',
      email: 'int@uet.edu.pk',
      password: 'Password123',
      university: 'UET Lahore',
      isVerified: true,
    });
    token = generateToken(user._id);
  });

  it('GET /health returns connected DB status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.db).toBe('connected');
  });

  it('POST /api/v1/rides creates a ride and GET /api/v1/rides validates query safely under Express 5', async () => {
    const createRes = await request(app)
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${token}`)
      .send({
        origin: 'Johar Town',
        destination: 'UET Main Campus',
        departureTime: new Date(Date.now() + 86400000).toISOString(),
        totalSeats: 3,
        costShare: 250,
        ridePreference: 'any',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.origin).toBe('Johar Town');
    expect(createRes.body.data.costShare).toBe(250);

    const listRes = await request(app)
      .get('/api/v1/rides?minSeats=1&sort=departure_asc&limit=10');

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.rides).toHaveLength(1);
    expect(listRes.body.data.rides[0].driver.email).toBeUndefined();
  });
});
