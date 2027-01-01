// Set up environment before the app validates configuration at startup.
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/vocabulary';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-0123456789abcdef';

import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app-setup';

const REFRESH_COOKIE = 'refresh_token';

/** Unique email per call so repeated runs never collide with existing rows. */
const uniqueEmail = (label: string): string =>
  `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, moduleRef.get(ConfigService));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a user, returns tokens and sets the refresh cookie', async () => {
    const email = uniqueEmail('register');
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Alice' })
      .expect(201);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ email, name: 'Alice' });
    expect(response.body.user).not.toHaveProperty('password');

    const cookies = response.headers['set-cookie'] as unknown as string[];
    const refreshCookie = cookies.find((c) => c.startsWith(`${REFRESH_COOKIE}=`));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain('Path=/api/v1/auth');
  });

  it('rejects duplicate email registration with 409', async () => {
    const email = uniqueEmail('duplicate');
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Bob' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'another-password', name: 'Bob' })
      .expect(409);
    expect(response.body.message).toContain('already registered');
  });

  it('rejects registration with validation errors (400)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', name: '' })
      .expect(400);
  });

  it('logs in and retrieves the profile via /auth/me', async () => {
    const email = uniqueEmail('login');
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Carol' })
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'correct-horse-battery' })
      .expect(200);

    expect(loginResponse.body.user.email).toBe(email);

    const meResponse = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .expect(200);
    expect(meResponse.body).toMatchObject({ email, name: 'Carol' });
    expect(meResponse.body).not.toHaveProperty('password');
  });

  it('rejects login with wrong password (401) and unknown email (401)', async () => {
    const email = uniqueEmail('badlogin');
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Dave' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-password' })
      .expect(401);
  });

  it('protects /auth/me without a token (401)', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('refresh rotates the token and invalidates the previous one', async () => {
    const email = uniqueEmail('refresh');
    const registerResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Erin' })
      .expect(201);

    const firstCookie = (registerResponse.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith(`${REFRESH_COOKIE}=`),
    )!;

    const refreshResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie)
      .expect(200);

    expect(refreshResponse.body.accessToken).toEqual(expect.any(String));

    // Reusing the rotated (now revoked) token signals token theft:
    // the server revokes ALL sessions of that user, including the fresh one.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie)
      .expect(401);

    const secondCookie = (refreshResponse.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith(`${REFRESH_COOKIE}=`),
    )!;
    const reuseResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', secondCookie)
      .expect(401);
    expect(reuseResponse.body.message).toContain('revoked');
  });

  it('refresh without a cookie returns 401', async () => {
    await request(app.getHttpServer()).post('/api/v1/auth/refresh').expect(401);
  });

  it('blocks refresh requests from disallowed origins (CSRF protection)', async () => {
    const email = uniqueEmail('csrf');
    const registerResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Grace' })
      .expect(201);

    const cookie = (registerResponse.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith(`${REFRESH_COOKIE}=`),
    )!;

    // Attacker site: Origin outside the allowlist.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example.com')
      .expect(403);

    // Opaque origin (sandboxed iframe, redirect): also rejected.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', 'null')
      .expect(403);

    // A request from the frontend origin (even cross-site to the API,
    // as in production) still passes and rotates the token.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173')
      .expect(200);
  });

  it('logout revokes the session and clears the cookie', async () => {
    const email = uniqueEmail('logout');
    const registerResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'correct-horse-battery', name: 'Frank' })
      .expect(201);

    const cookie = (registerResponse.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith(`${REFRESH_COOKIE}=`),
    )!;

    const logoutResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', cookie)
      .expect(204);

    const clearCookie = (logoutResponse.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith(`${REFRESH_COOKIE}=;`),
    );
    expect(clearCookie).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(401);
  });
});
