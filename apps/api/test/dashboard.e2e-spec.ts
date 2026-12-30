// Set up environment before the app validates configuration at startup.
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/vocabulary';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-0123456789abcdef';

import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app-setup';

const uniqueEmail = (label: string): string =>
  `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

async function register(app: INestApplication, label: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/register')
    .send({ email: uniqueEmail(label), password: 'correct-horse-battery', displayName: label })
    .expect(201);
  return response.body.accessToken as string;
}

describe('Dashboard & statistics (e2e)', () => {
  let app: INestApplication;
  let tokenA: string;
  let tokenB: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, moduleRef.get(ConfigService));
    await app.init();

    tokenA = await register(app, 'DashA');
    tokenB = await register(app, 'DashB');
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires authentication (401)', async () => {
    await request(app.getHttpServer()).get('/api/v1/dashboard').expect(401);
    await request(app.getHttpServer()).get('/api/v1/statistics').expect(401);
  });

  it('shows an isolated empty overview for a fresh user', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);

    expect(response.body.words).toEqual({ total: 0, new: 0, learning: 0, mastered: 0 });
    expect(response.body.sessionsCompleted).toBe(0);
    expect(response.body.answers).toEqual({ known: 0, unknown: 0 });
    expect(response.body.recentSessions).toEqual([]);
    expect(response.body.recentWords).toEqual([]);
  });

  it('aggregates word statuses, sessions and answers for user A', async () => {
    const server = app.getHttpServer();

    const created = await request(server)
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'alpha', translation: 'альфа' })
      .expect(201);
    const entryAlpha = created.body.id as string;

    await request(server)
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'beta', translation: 'бета' })
      .expect(201);
    await request(server)
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'gamma', translation: 'гамма' })
      .expect(201);

    await request(server)
      .patch(`/api/v1/vocabulary/${entryAlpha}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'MASTERED' })
      .expect(200);

    // Complete a session: 1 KNOWN, 1 UNKNOWN
    const start = await request(server)
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', count: 10 })
      .expect(201);
    const sessionId = start.body.session.id as string;
    const questions = start.body.questions as Array<{ vocabularyId: string }>;

    await request(server)
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: questions[0]!.vocabularyId, answerType: 'SELF_ASSESSMENT', result: 'KNOWN' })
      .expect(201);
    await request(server)
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: questions[1]!.vocabularyId, answerType: 'SELF_ASSESSMENT', result: 'UNKNOWN' })
      .expect(201);

    const dashboard = await request(server)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    // beta and gamma were NEW and got answered during the session,
    // so the status transitions moved them to LEARNING (spec §6.4).
    expect(dashboard.body.words).toEqual({ total: 3, new: 0, learning: 2, mastered: 1 });
    expect(dashboard.body.sessionsCompleted).toBe(1);
    expect(dashboard.body.answers).toEqual({ known: 1, unknown: 1 });
    expect(dashboard.body.recentSessions).toHaveLength(1);
    expect(dashboard.body.recentSessions[0]).toMatchObject({ id: sessionId, correctCount: 1, incorrectCount: 1 });
    expect(dashboard.body.recentWords).toHaveLength(3);

    const statistics = await request(server)
      .get('/api/v1/statistics')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(statistics.body.words).toEqual(dashboard.body.words);
  });

  it("user B sees none of user A's data", async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/statistics')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);

    expect(response.body.words.total).toBe(0);
    expect(response.body.recentWords).toEqual([]);
  });
});
