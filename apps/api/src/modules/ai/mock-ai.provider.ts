import type {
  AIProvider,
  EnrichWordInput,
  GeneratedVocabularyItem,
  GenerateVocabularyInput,
} from './ai-provider';
import { normalizeWord } from '../../common/normalize-word';

interface PoolEntry {
  word: string;
  translation: string;
  definition: string;
  transcription: string;
  partOfSpeech: string;
  example: string;
  exampleTranslation: string;
  topics: string[];
}

/**
 * Curated sample data for the mock provider: realistic entries across the
 * generator topics, with both words and phrases.
 */
const MOCK_POOL: PoolEntry[] = [
  { word: 'proposal', translation: 'предложение, план', definition: 'A formal plan or suggestion put forward for discussion.', transcription: '/prəˈpəʊzl/', partOfSpeech: 'noun', example: 'The team submitted a proposal to the client.', exampleTranslation: 'Команда передала клиенту своё предложение.', topics: ['business', 'work'] },
  { word: 'negotiate', translation: 'вести переговоры', definition: 'To discuss something in order to reach an agreement.', transcription: '/nɪˈɡəʊʃieɪt/', partOfSpeech: 'verb', example: 'They negotiated a lower price for the contract.', exampleTranslation: 'Они договорились о более низкой цене по контракту.', topics: ['business', 'work'] },
  { word: 'revenue', translation: 'выручка, доход', definition: 'The income that a business receives from its activities.', transcription: '/ˈrevənjuː/', partOfSpeech: 'noun', example: 'Revenue grew by ten percent this year.', exampleTranslation: 'Выручка выросла на десять процентов в этом году.', topics: ['business'] },
  { word: 'stakeholder', translation: 'заинтересованное лицо', definition: 'A person or group with an interest in a company or project.', transcription: '/ˈsteɪkhəʊldə/', partOfSpeech: 'noun', example: 'Every stakeholder was invited to the review.', exampleTranslation: 'Каждое заинтересованное лицо было приглашено на обзор.', topics: ['business'] },
  { word: 'quarterly report', translation: 'квартальный отчёт', definition: 'A financial report issued every three months.', transcription: '/ˈkwɔːtəli rɪˈpɔːt/', partOfSpeech: 'phrase', example: 'The quarterly report showed steady growth.', exampleTranslation: 'Квартальный отчёт показал стабильный рост.', topics: ['business'] },
  { word: 'commute', translation: 'ездить на работу', definition: 'To travel regularly between home and work.', transcription: '/kəˈmjuːt/', partOfSpeech: 'verb', example: 'I commute to the office by bike.', exampleTranslation: 'Я езжу в офис на велосипеде.', topics: ['daily', 'work'] },
  { word: 'groceries', translation: 'продукты, покупки', definition: 'Food and household goods bought at a store.', transcription: '/ˈɡrəʊsəriz/', partOfSpeech: 'noun', example: 'I buy groceries twice a week.', exampleTranslation: 'Я покупаю продукты дважды в неделю.', topics: ['daily'] },
  { word: 'chore', translation: 'домашнее дело, обязанность', definition: 'A small routine task around the house.', transcription: '/tʃɔː/', partOfSpeech: 'noun', example: 'Washing dishes is my least favourite chore.', exampleTranslation: 'Мытьё посуды — моё самое нелюбимое дело.', topics: ['daily'] },
  { word: 'run errands', translation: 'делать покупки и дела', definition: 'To go out to do short everyday tasks.', transcription: '/rʌn ˈerəndz/', partOfSpeech: 'phrase', example: 'I spent Saturday running errands around town.', exampleTranslation: 'Субботу я потратил на дела по городу.', topics: ['daily'] },
  { word: 'retrieve', translation: 'извлекать, получать', definition: 'To get data or something back from a place.', transcription: '/rɪˈtriːv/', partOfSpeech: 'verb', example: 'The app retrieves your saved words instantly.', exampleTranslation: 'Приложение мгновенно получает ваши сохранённые слова.', topics: ['technology'] },
  { word: 'reliable', translation: 'надёжный', definition: 'Able to be trusted to work or perform well.', transcription: '/rɪˈlaɪəbl/', partOfSpeech: 'adjective', example: 'The service has been reliable for years.', exampleTranslation: 'Сервис работает надёжно уже годы.', topics: ['technology'] },
  { word: 'update', translation: 'обновление; обновлять', definition: 'A new version of software; to make something current.', transcription: '/ˈʌpdeɪt/', partOfSpeech: 'noun / verb', example: 'Install the update to fix the bug.', exampleTranslation: 'Установите обновление, чтобы исправить ошибку.', topics: ['technology'] },
  { word: 'machine learning', translation: 'машинное обучение', definition: 'Software that learns patterns from data.', transcription: '/məˈʃiːn ˈlɜːnɪŋ/', partOfSpeech: 'phrase', example: 'Machine learning powers the recommendations.', exampleTranslation: 'Рекомендации работают на машинном обучении.', topics: ['technology'] },
  { word: 'itinerary', translation: 'маршрут, план поездки', definition: 'A detailed plan of a journey.', transcription: '/aɪˈtɪnərəri/', partOfSpeech: 'noun', example: 'Our itinerary includes two days in Rome.', exampleTranslation: 'Наш маршрут включает два дня в Риме.', topics: ['travel'] },
  { word: 'boarding pass', translation: 'посадочный талон', definition: 'A document that allows you to board a plane.', transcription: '/ˈbɔːdɪŋ pɑːs/', partOfSpeech: 'phrase', example: 'Keep your boarding pass until you land.', exampleTranslation: 'Сохраняйте посадочный талон до посадки.', topics: ['travel'] },
  { word: 'delay', translation: 'задержка; задерживать', definition: 'A period of later-than-planned time; to make late.', transcription: '/dɪˈleɪ/', partOfSpeech: 'noun / verb', example: 'The flight had a two-hour delay.', exampleTranslation: 'Рейс задержали на два часа.', topics: ['travel'] },
  { word: 'sightseeing', translation: 'осмотр достопримечательностей', definition: 'The activity of visiting interesting places as a tourist.', transcription: '/ˈsaɪtsiːɪŋ/', partOfSpeech: 'noun', example: 'We spent the afternoon sightseeing.', exampleTranslation: 'Мы провели день за осмотром достопримечательностей.', topics: ['travel'] },
  { word: 'scholarship', translation: 'стипендия', definition: 'Money given to a student to pay for study.', transcription: '/ˈskɒləʃɪp/', partOfSpeech: 'noun', example: 'She won a scholarship to study abroad.', exampleTranslation: 'Она получила стипендию на учёбу за границей.', topics: ['education'] },
  { word: 'assignment', translation: 'задание', definition: 'A piece of work given as part of your studies or job.', transcription: '/əˈsaɪnmənt/', partOfSpeech: 'noun', example: 'The assignment is due on Friday.', exampleTranslation: 'Задание нужно сдать к пятнице.', topics: ['education', 'work'] },
  { word: 'take notes', translation: 'делать записи', definition: 'To write down important information while listening or reading.', transcription: '/teɪk nəʊts/', partOfSpeech: 'phrase', example: 'Take notes during the lecture.', exampleTranslation: 'Делайте записи во время лекции.', topics: ['education'] },
  { word: 'assessment', translation: 'оценивание, проверка', definition: 'The process of judging the quality or level of something.', transcription: '/əˈsesmənt/', partOfSpeech: 'noun', example: 'The course ends with a final assessment.', exampleTranslation: 'Курс завершается итоговой проверкой.', topics: ['education'] },
  { word: 'deadline', translation: 'крайний срок', definition: 'The latest time by which something must be finished.', transcription: '/ˈdedlaɪn/', partOfSpeech: 'noun', example: 'The deadline for the report is Friday.', exampleTranslation: 'Крайний срок сдачи отчёта — пятница.', topics: ['work', 'business'] },
  { word: 'workload', translation: 'объём работы, нагрузка', definition: 'The amount of work a person has to do.', transcription: '/ˈwɜːkləʊd/', partOfSpeech: 'noun', example: 'My workload doubled before the holidays.', exampleTranslation: 'Моя нагрузка удвоилась перед праздниками.', topics: ['work'] },
  { word: 'colleague', translation: 'коллега', definition: 'A person you work with.', transcription: '/ˈkɒliːɡ/', partOfSpeech: 'noun', example: 'My colleague helped me finish the project.', exampleTranslation: 'Коллега помог мне закончить проект.', topics: ['work'] },
  { word: 'meet a deadline', translation: 'уложиться в срок', definition: 'To finish work by the required time.', transcription: '/miːt ə ˈdedlaɪn/', partOfSpeech: 'phrase', example: 'We met the deadline despite the delays.', exampleTranslation: 'Мы уложились в срок, несмотря на задержки.', topics: ['work', 'business'] },
  { word: 'useful', translation: 'полезный', definition: 'Able to help you do or get something.', transcription: '/ˈjuːsfl/', partOfSpeech: 'adjective', example: 'This app is useful for learning new words.', exampleTranslation: 'Это приложение полезно для изучения новых слов.', topics: ['daily', 'education'] },
];

/**
 * Deterministic mock provider: identical input always produces identical
 * output (no randomness), suitable for development and Guest preview.
 */
export class MockAIProvider implements AIProvider {
  async generateVocabulary(input: GenerateVocabularyInput): Promise<GeneratedVocabularyItem[]> {
    const topicKey = input.topic.trim().toLowerCase();
    const matchedTopic = MOCK_POOL.filter((entry) => entry.topics.includes(topicKey));
    const rest = MOCK_POOL.filter((entry) => !entry.topics.includes(topicKey));

    const selected: PoolEntry[] = [];
    for (const source of [matchedTopic, rest]) {
      for (const entry of source) {
        if (selected.length >= input.count) break;
        if (this.matchesContentType(entry, input.contentType) && !selected.includes(entry)) {
          selected.push(entry);
        }
      }
      if (selected.length >= input.count) break;
    }

    return selected.map((entry) => ({
      word: entry.word,
      translation: entry.translation,
      definition: entry.definition,
      transcription: entry.transcription,
      partOfSpeech: entry.partOfSpeech,
      example: entry.example,
      exampleTranslation: entry.exampleTranslation,
      level: input.level,
    }));
  }

  async enrichWord(input: EnrichWordInput): Promise<GeneratedVocabularyItem> {
    const normalized = normalizeWord(input.word);
    const entry = MOCK_POOL.find((item) => normalizeWord(item.word) === normalized);

    if (entry) {
      return {
        word: entry.word,
        translation: input.translation?.trim() || entry.translation,
        definition: entry.definition,
        transcription: entry.transcription,
        partOfSpeech: entry.partOfSpeech,
        example: entry.example,
        exampleTranslation: entry.exampleTranslation,
        level: 'B1',
      };
    }

    // Deterministic template for words outside the pool.
    const word = input.word.trim();
    return {
      word,
      translation: input.translation?.trim() || `${word} — sample translation`,
      definition: `Definition of "${word}".`,
      transcription: `/${word}/`,
      partOfSpeech: 'other',
      example: `Here is a sample sentence with ${word}.`,
      exampleTranslation: 'Пример предложения с этим словом.',
      level: 'B1',
    };
  }

  private matchesContentType(entry: PoolEntry, contentType: string): boolean {
    const isPhrase = entry.word.includes(' ');
    return contentType === 'phrase' ? isPhrase : !isPhrase;
  }
}
