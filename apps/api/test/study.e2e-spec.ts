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
    .send({
      email: uniqueEmail(label),
      password: 'correct-horse-battery',
      displayName: label,
    })
    .expect(201);
  return response.body.accessToken as string;
}

async function addWord(app: INestApplication, token: string, word: string, translation: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/vocabulary')
    .set('Authorization', `Bearer ${token}`)
    .send({ word, translation })
    .expect(201);
  return response.body.id as string;
}

describe('Study sessions (e2e)', () => {
  let app: INestApplication;
  let tokenA: string;
  let tokenB: string;
  let wordIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, moduleRef.get(ConfigService));
    await app.init();

    tokenA = await register(app, 'LearnerA');
    tokenB = await register(app, 'LearnerB');
    wordIds = [
      await addWord(app, tokenA, 'achieve', 'достигать'),
      await addWord(app, tokenA, 'borrow', 'занимать'),
      await addWord(app, tokenA, 'confident', 'уверенный'),
      await addWord(app, tokenA, 'deadline', 'крайний срок'),
    ];
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests (401)', async () => {
    await request(app.getHttpServer()).post('/api/v1/study/sessions').send({ mode: 'en-ru' }).expect(401);
  });

  it('validates session parameters (400)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'bad-mode' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', count: 100 })
      .expect(400);
  });

  it('returns 400 when no vocabulary matches the status filter', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', statuses: ['MASTERED'] })
      .expect(400);
  });

  it('starts an en-ru flashcard session and records self-assessment', async () => {
    const startResponse = await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', count: 2, statuses: ['NEW'] })
      .expect(201);

    expect(startResponse.body.session).toMatchObject({ mode: 'en-ru', totalQuestions: 2, completedQuestions: 0 });
    const questions = startResponse.body.questions as Array<{ vocabularyId: string; word?: string; translation?: string }>;
    expect(questions).toHaveLength(2);
    // Flashcard payloads include the answer for the reveal.
    expect(questions[0]?.word).toBeDefined();
    expect(questions[0]?.translation).toBeDefined();

    const first = questions[0]!;
    const answerResponse = await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${startResponse.body.session.id}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: first.vocabularyId, answerType: 'SELF_ASSESSMENT', result: 'KNOWN' })
      .expect(201);

    expect(answerResponse.body.answer.result).toBe('KNOWN');
    expect(answerResponse.body.session.completedQuestions).toBe(1);

    // NEW → LEARNING even on a known answer (spec §6.4).
    const vocabResponse = await request(app.getHttpServer())
      .get(`/api/v1/vocabulary/${first.vocabularyId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(vocabResponse.body.status).toBe('LEARNING');
  });

  it('completes a session and aggregates counts', async () => {
    const startResponse = await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', count: 10, statuses: ['NEW', 'LEARNING'] })
      .expect(201);
    const sessionId = startResponse.body.session.id;
    const questions = startResponse.body.questions as Array<{ vocabularyId: string }>;

    for (const question of questions) {
      await request(app.getHttpServer())
        .post(`/api/v1/study/sessions/${sessionId}/answers`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ vocabularyId: question.vocabularyId, answerType: 'SELF_ASSESSMENT', result: 'UNKNOWN' })
        .expect(201);
    }

    const summary = await request(app.getHttpServer())
      .get(`/api/v1/study/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(summary.body).toMatchObject({
      totalQuestions: questions.length,
      completedQuestions: questions.length,
      correctCount: 0,
      incorrectCount: questions.length,
    });
    expect(summary.body.completedAt).toEqual(expect.any(String));

    // Session is closed: further answers are rejected.
    await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: questions[0]!.vocabularyId, answerType: 'SELF_ASSESSMENT', result: 'KNOWN' })
      .expect(409);
  });

  it('validates multiple-choice answers server-side and hides the correct option', async () => {
    const startResponse = await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'multiple-choice', count: 4 })
      .expect(201);
    const sessionId = startResponse.body.session.id;
    const questions = startResponse.body.questions as Array<{ vocabularyId: string; word?: string; options?: string[]; translation?: string }>;

    for (const question of questions) {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      // The correct answer must not be derivable from the payload.
      expect(question).not.toHaveProperty('translation');
      expect(question).not.toHaveProperty('answer');
    }

    const first = questions[0]!;
    // Submit an option that is definitely wrong (not among the options → a fake string is rejected as INCORRECT, not an error).
    const wrongResponse = await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: first.vocabularyId, answerType: 'MULTIPLE_CHOICE', choice: 'definitely-wrong-translation' })
      .expect(201);
    expect(wrongResponse.body.answer.result).toBe('INCORRECT');
    // After answering, the correct option is revealed.
    expect(wrongResponse.body.correctAnswer).toBeDefined();

    // Duplicate answer for the same word in the same session → 409.
    await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: first.vocabularyId, answerType: 'MULTIPLE_CHOICE', choice: first.options![0] })
      .expect(409);

    // Missing choice → 400.
    const second = questions[1]!;
    await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ vocabularyId: second.vocabularyId, answerType: 'MULTIPLE_CHOICE' })
      .expect(400);
  });

  it('masters a word after the configured streak of successful answers', async () => {
    const wordId = await addWord(app, tokenA, 'journey', 'путешествие');

    for (let round = 0; round < 3; round++) {
      const startResponse = await request(app.getHttpServer())
        .post('/api/v1/study/sessions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ mode: 'en-ru', count: 50, statuses: ['NEW', 'LEARNING'] })
        .expect(201);
      const questions = startResponse.body.questions as Array<{ vocabularyId: string }>;
      const target = questions.find((q) => q.vocabularyId === wordId);
      if (!target) throw new Error('created word not included in session');

      await request(app.getHttpServer())
        .post(`/api/v1/study/sessions/${startResponse.body.session.id}/answers`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ vocabularyId: wordId, answerType: 'SELF_ASSESSMENT', result: 'KNOWN' })
        .expect(201);
    }

    const vocab = await request(app.getHttpServer())
      .get(`/api/v1/vocabulary/${wordId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(vocab.body.status).toBe('MASTERED');
  });

  it("user B cannot access user A's session (404)", async () => {
    const startResponse = await request(app.getHttpServer())
      .post('/api/v1/study/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'en-ru', count: 1 })
      .expect(201);
    const sessionId = startResponse.body.session.id;

    await request(app.getHttpServer())
      .get(`/api/v1/study/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/v1/study/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ vocabularyId: wordIds[0]!, answerType: 'SELF_ASSESSMENT', result: 'KNOWN' })
      .expect(404);
  });
});
