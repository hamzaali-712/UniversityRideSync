const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'testrefreshsecret';

const app = require('../src/app');
const { connectDb, closeDb, clearDb } = require('./utils/db');
const authRepository = require('../src/modules/auth/auth.repository');

jest.setTimeout(30000);

beforeAll(async () => {
  await connectDb();
});

afterEach(async () => {
  await clearDb();
});

afterAll(async () => {
  await closeDb();
});

const generateToken = (userId) =>
  jwt.sign({ sub: userId, role: 'student' }, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('Integration Tests (PostgreSQL + Express 5)', () => {
  let driverToken;
  let riderToken;

  beforeEach(async () => {
    const driver = await authRepository.createUser({
      name: 'Driver Student',
      email: 'driver@uet.edu.pk',
      password: 'Password123',
      university: 'UET Lahore',
      isVerified: true,
    });
    const rider = await authRepository.createUser({
      name: 'Rider Student',
      email: 'rider@uet.edu.pk',
      password: 'Password123',
      university: 'UET Lahore',
      isVerified: true,
    });
    driverToken = generateToken(driver.id);
    riderToken = generateToken(rider.id);
  });

  it('GET /health returns connected DB status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.db).toBe('connected');
  });

  it('POST /api/v1/auth/register creates verified student session immediately without OTP', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'New Student',
      email: 'newstudent@cuiwah.edu.pk',
      password: 'Password123',
      university: 'COMSATS Wah',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.user.isVerified).toBe(true);
    expect(res.body.data.user.email).toBe('newstudent@cuiwah.edu.pk');
  });

  it('supports full ride create, list, request, accept, and withdraw flow in Postgres', async () => {
    const createRes = await request(app)
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        origin: 'Johar Town',
        destination: 'UET Main Campus',
        departureTime: new Date(Date.now() + 86400000).toISOString(),
        totalSeats: 1,
        costShare: 250,
        ridePreference: 'any',
      });

    expect(createRes.status).toBe(201);
    const rideId = createRes.body.data.id;

    const listRes = await request(app).get('/api/v1/rides?minSeats=1&sort=departure_asc&limit=10');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.rides).toHaveLength(1);
    expect(listRes.body.data.rides[0].driver.email).toBeUndefined();

    const reqRes = await request(app)
      .post(`/api/v1/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${riderToken}`)
      .send({});
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.data.id;

    const acceptRes = await request(app)
      .patch(`/api/v1/requests/${requestId}`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ action: 'accept' });
    expect(acceptRes.status).toBe(200);

    const detailAfterAccept = await request(app)
      .get(`/api/v1/rides/${rideId}`)
      .set('Authorization', `Bearer ${riderToken}`);
    expect(detailAfterAccept.status).toBe(200);
    expect(detailAfterAccept.body.data.status).toBe('full');
    expect(detailAfterAccept.body.data.availableSeats).toBe(0);

    const withdrawRes = await request(app)
      .patch(`/api/v1/requests/${requestId}/withdraw`)
      .set('Authorization', `Bearer ${riderToken}`);
    expect(withdrawRes.status).toBe(200);

    const detailAfterWithdraw = await request(app)
      .get(`/api/v1/rides/${rideId}`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(detailAfterWithdraw.body.data.status).toBe('open');
    expect(detailAfterWithdraw.body.data.availableSeats).toBe(1);
  });
});
