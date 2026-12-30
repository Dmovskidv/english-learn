/**
 * Curated demo vocabulary for Guest/Demo mode (spec §3.2).
 * Mirrors the shape of the future Vocabulary entity (spec §6.2) so the
 * study/statistics previews can be reused with real data later.
 */
export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type WordStatus = 'NEW' | 'LEARNING' | 'MASTERED';

export interface DemoWord {
  id: string;
  word: string;
  translation: string;
  definition: string;
  transcription: string;
  partOfSpeech: string;
  example: string;
  exampleTranslation: string;
  level: CEFRLevel;
  status: WordStatus;
}

export const demoVocabulary: DemoWord[] = [
  {
    id: 'demo-1',
    word: 'achieve',
    translation: 'достигать',
    definition: 'To succeed in doing or getting something after effort.',
    transcription: '/əˈtʃiːv/',
    partOfSpeech: 'verb',
    example: 'She achieved her goal of running a marathon.',
    exampleTranslation: 'Она достигла своей цели — пробежать марафон.',
    level: 'B1',
    status: 'LEARNING',
  },
  {
    id: 'demo-2',
    word: 'borrow',
    translation: 'занимать, брать взаймы',
    definition: 'To take something from someone and return it later.',
    transcription: '/ˈbɒrəʊ/',
    partOfSpeech: 'verb',
    example: 'Can I borrow your pen for a minute?',
    exampleTranslation: 'Можно занять твою ручку на минуту?',
    level: 'A2',
    status: 'NEW',
  },
  {
    id: 'demo-3',
    word: 'confident',
    translation: 'уверенный',
    definition: 'Sure that something will work or that you can do something.',
    transcription: '/ˈkɒnfɪdənt/',
    partOfSpeech: 'adjective',
    example: 'He felt confident before the interview.',
    exampleTranslation: 'Он чувствовал себя уверенно перед собеседованием.',
    level: 'B1',
    status: 'LEARNING',
  },
  {
    id: 'demo-4',
    word: 'deadline',
    translation: 'крайний срок',
    definition: 'The latest time by which something must be finished.',
    transcription: '/ˈdedlaɪn/',
    partOfSpeech: 'noun',
    example: 'The deadline for the report is Friday.',
    exampleTranslation: 'Крайний срок сдачи отчёта — пятница.',
    level: 'B1',
    status: 'LEARNING',
  },
  {
    id: 'demo-5',
    word: 'improve',
    translation: 'улучшать',
    definition: 'To make something better, or to become better.',
    transcription: '/ɪmˈpruːv/',
    partOfSpeech: 'verb',
    example: 'Reading every day will improve your vocabulary.',
    exampleTranslation: 'Ежедневное чтение улучшит ваш словарный запас.',
    level: 'A2',
    status: 'NEW',
  },
  {
    id: 'demo-6',
    word: 'journey',
    translation: 'путешествие, поездка',
    definition: 'An act of travelling from one place to another.',
    transcription: '/ˈdʒɜːni/',
    partOfSpeech: 'noun',
    example: 'The journey took three hours by train.',
    exampleTranslation: 'Поездка на поезде заняла три часа.',
    level: 'A2',
    status: 'NEW',
  },
  {
    id: 'demo-7',
    word: 'reliable',
    translation: 'надёжный',
    definition: 'Able to be trusted to do what is expected.',
    transcription: '/rɪˈlaɪəbl/',
    partOfSpeech: 'adjective',
    example: 'She is a reliable colleague — she never misses a deadline.',
    exampleTranslation: 'Она надёжная коллега — никогда не срывает сроки.',
    level: 'B2',
    status: 'MASTERED',
  },
  {
    id: 'demo-8',
    word: 'schedule',
    translation: 'расписание; планировать',
    definition: 'A plan of times when things will happen; to plan this way.',
    transcription: '/ˈʃedjuːl/',
    partOfSpeech: 'noun / verb',
    example: 'The meeting is scheduled for Monday at 10.',
    exampleTranslation: 'Встреча запланирована на понедельник, 10:00.',
    level: 'A2',
    status: 'LEARNING',
  },
  {
    id: 'demo-9',
    word: 'surprised',
    translation: 'удивлённый',
    definition: 'Feeling something unexpected has happened.',
    transcription: '/səˈpraɪzd/',
    partOfSpeech: 'adjective',
    example: 'I was surprised by the news.',
    exampleTranslation: 'Я был удивлён этой новостью.',
    level: 'A1',
    status: 'NEW',
  },
  {
    id: 'demo-10',
    word: 'task',
    translation: 'задача',
    definition: 'A piece of work that must be done.',
    transcription: '/tɑːsk/',
    partOfSpeech: 'noun',
    example: 'My first task today is to answer emails.',
    exampleTranslation: 'Моя первая задача сегодня — ответить на письма.',
    level: 'A1',
    status: 'MASTERED',
  },
  {
    id: 'demo-11',
    word: 'useful',
    translation: 'полезный',
    definition: 'Able to help you do or get something.',
    transcription: '/ˈjuːsfl/',
    partOfSpeech: 'adjective',
    example: 'This app is useful for learning new words.',
    exampleTranslation: 'Это приложение полезно для изучения новых слов.',
    level: 'A1',
    status: 'LEARNING',
  },
  {
    id: 'demo-12',
    word: 'workload',
    translation: 'объём работы, нагрузка',
    definition: 'The amount of work a person has to do.',
    transcription: '/ˈwɜːkləʊd/',
    partOfSpeech: 'noun',
    example: 'My workload doubled before the holidays.',
    exampleTranslation: 'Моя нагрузка удвоилась перед праздниками.',
    level: 'B2',
    status: 'NEW',
  },
];

/** Demo study history shown on the guest dashboard/statistics. */
export interface DemoActivityEntry {
  date: string;
  activityKey: string;
  detail: string;
}

export const demoActivity: DemoActivityEntry[] = [
  { date: '2026-12-28', activityKey: 'activity.session', detail: 'EN → RU · 10 words' },
  { date: '2026-12-27', activityKey: 'activity.added', detail: 'workload, reliable' },
  { date: '2026-12-25', activityKey: 'activity.session', detail: 'Multiple choice · 5 words' },
  { date: '2026-12-23', activityKey: 'activity.mastered', detail: 'task' },
];

export const demoStats = {
  totalWords: demoVocabulary.length,
  newWords: demoVocabulary.filter((w) => w.status === 'NEW').length,
  learningWords: demoVocabulary.filter((w) => w.status === 'LEARNING').length,
  masteredWords: demoVocabulary.filter((w) => w.status === 'MASTERED').length,
  sessionsCompleted: 3,
  knownAnswers: 21,
  unknownAnswers: 6,
};
