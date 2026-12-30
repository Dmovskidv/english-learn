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

async function registerAndLogin(app: INestApplication, label: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/register')
    .send({
      email: uniqueEmail(label),
      password: 'correct-horse-battery',
      displayName: label,
    })
    .expect(201);
  return response.body.accessToken as string;
}

describe('Vocabulary (e2e)', () => {
  let app: INestApplication;
  let tokenA: string;
  let tokenB: string;
  let entryAId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, moduleRef.get(ConfigService));
    await app.init();

    tokenA = await registerAndLogin(app, 'UserA');
    tokenB = await registerAndLogin(app, 'UserB');
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires authentication (401)', async () => {
    await request(app.getHttpServer()).get('/api/v1/vocabulary').expect(401);
  });

  it('creates an entry for user A', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        word: '  Achieve ',
        translation: 'достигать',
        transcription: '/əˈtʃiːv/',
        partOfSpeech: 'verb',
        level: 'B1',
        example: 'She achieved her goal.',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      word: 'Achieve',
      normalizedWord: 'achieve',
      translation: 'достигать',
      level: 'B1',
      status: 'NEW',
    });
    expect(response.body.userId).toBeDefined();
    expect(response.body).not.toHaveProperty('passwordHash');
    entryAId = response.body.id;
  });

  it('rejects a duplicate word for the same user (409), allows it for user B', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'ACHIEVE', translation: 'достигать' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ word: 'achieve', translation: 'достигать' })
      .expect(201);
  });

  it('rejects invalid payloads with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: '', translation: 'x', level: 'Z9' })
      .expect(400);
  });

  it('lists, searches, filters and paginates the own vocabulary', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'borrow', translation: 'занимать', level: 'A2' })
      .expect(201);

    // Search matches translation too
    const searchResponse = await request(app.getHttpServer())
      .get('/api/v1/vocabulary?search=заним')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(searchResponse.body.items).toHaveLength(1);
    expect(searchResponse.body.items[0].word).toBe('borrow');

    // Level filter
    const levelResponse = await request(app.getHttpServer())
      .get('/api/v1/vocabulary?level=B1')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(levelResponse.body.total).toBe(1);
    expect(levelResponse.body.items[0].word).toBe('Achieve');

    // Pagination
    const pageResponse = await request(app.getHttpServer())
      .get('/api/v1/vocabulary?page=1&limit=1&sortBy=word&sortOrder=ASC')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(pageResponse.body.items).toHaveLength(1);
    expect(pageResponse.body.total).toBe(2);
    expect(pageResponse.body.pages).toBe(2);
    expect(pageResponse.body.items[0].word).toBe('Achieve');

    // Invalid query params
    await request(app.getHttpServer())
      .get('/api/v1/vocabulary?limit=1000')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/v1/vocabulary?sortBy=hack')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(400);
  });

  it("user B cannot read user A's entry (404)", async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  });

  it("user B cannot update or delete user A's entry (404)", async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ translation: 'hacked' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  });

  it('user A can update the entry, including manual status change', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'LEARNING', translation: 'достигать, добиваться' })
      .expect(200);

    expect(response.body.status).toBe('LEARNING');
    expect(response.body.translation).toBe('достигать, добиваться');
  });

  it('rejects renaming the entry into an existing word (409)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ word: 'borrow' })
      .expect(409);
  });

  it('user A deletes the entry; it is gone afterwards', async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/v1/vocabulary/${entryAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(404);
  });

  it('rejects malformed ids with 400', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/vocabulary/not-a-uuid')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(400);
  });
});
