// Set up environment before the app validates configuration at startup.
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/vocabulary';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-0123456789abcdef';
process.env.AI_PROVIDER ??= 'mock';

import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app-setup';

const uniqueEmail = (label: string): string =>
  `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

describe('AI generator (e2e, mock mode)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, moduleRef.get(ConfigService));
    await app.init();

    const registerResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: uniqueEmail('AiUser'),
        password: 'correct-horse-battery',
        displayName: 'Ai User',
      })
      .expect(201);
    token = registerResponse.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires authentication (401)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .send({ count: 3, level: 'B1', topic: 'business', contentType: 'word' })
      .expect(401);
  });

  it('validates parameters (400)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ count: 11, level: 'B1', topic: 'business', contentType: 'word' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ count: 3, level: 'Z9', topic: 'business', contentType: 'word' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ count: 3, level: 'B1', topic: 'business', contentType: 'paragraph' })
      .expect(400);
  });

  it('generates structured vocabulary suggestions without persisting anything', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ count: 3, level: 'B1', topic: 'business', contentType: 'word' })
      .expect(201);

    const items = response.body.items as Array<Record<string, string>>;
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(Object.keys(item).sort()).toEqual(
        ['definition', 'example', 'exampleTranslation', 'level', 'partOfSpeech', 'transcription', 'translation', 'word'].sort(),
      );
      expect(item.level).toBe('B1');
      expect(item.word.trim()).not.toContain(' ');
    }

    // Nothing was persisted automatically (spec §6.7).
    const list = await request(app.getHttpServer())
      .get('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body.total).toBe(0);
  });

  it('is deterministic across identical requests', async () => {
    const payload = { count: 4, level: 'A2', topic: 'travel', contentType: 'phrase' };
    const first = await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(second.body.items).toEqual(first.body.items);
  });

  it('enriches an existing word with missing fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/enrich')
      .set('Authorization', `Bearer ${token}`)
      .send({ word: 'itinerary' })
      .expect(201);

    expect(response.body).toMatchObject({
      word: 'itinerary',
      partOfSpeech: 'noun',
      level: 'B1',
    });
    expect(response.body.definition).toBeTruthy();
    expect(response.body.example).toBeTruthy();
  });

  it('rejects an empty word for enrichment (400)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/enrich')
      .set('Authorization', `Bearer ${token}`)
      .send({ word: '' })
      .expect(400);
  });

  it('saving selected entries goes through the regular vocabulary endpoint with duplicate handling', async () => {
    const generateResponse = await request(app.getHttpServer())
      .post('/api/v1/ai/vocabulary/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ count: 2, level: 'A2', topic: 'daily', contentType: 'word' })
      .expect(201);
    const items = generateResponse.body.items as Array<{ word: string; translation: string }>;

    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${token}`)
      .send({ word: items[0]!.word, translation: items[0]!.translation })
      .expect(201);

    // Saving the same suggestion again → 409 (duplicate detection).
    await request(app.getHttpServer())
      .post('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${token}`)
      .send({ word: items[0]!.word, translation: items[0]!.translation })
      .expect(409);

    const list = await request(app.getHttpServer())
      .get('/api/v1/vocabulary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body.total).toBe(1);
  });
});
