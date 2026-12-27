import type { LanguageCode } from '../types';

export interface LearningPhrase {
  id: string;
  category:
    | 'Greetings'
    | 'Daily Expressions'
    | 'Family'
    | 'Food & Restaurants'
    | 'Education'
    | 'Business'
    | 'Travel'
    | 'Culture & Traditions';
  english: string;
  ckb: { text: string; latin: string };
  kmr: { text: string; latin: string };
  hac: { text: string; latin: string };
  zza: { text: string; latin: string };
  sdh: { text: string; latin: string };
  lki: { text: string; latin: string };
  lrc: { text: string; latin: string };
  note?: string;
}

export const LEARNING_CATEGORIES = [
  'Greetings',
  'Daily Expressions',
  'Family',
  'Food & Restaurants',
  'Education',
  'Business',
  'Travel',
  'Culture & Traditions',
] as const;

export const LEARNING_PHRASES: LearningPhrase[] = [
  {
    id: 'greet-hello',
    category: 'Greetings',
    english: 'Hello, how are you?',
    ckb: { text: 'سڵاو، چۆنی؟', latin: 'Silaw, çonî?' },
    kmr: { text: 'Silav, tu çawa yî?', latin: 'Silav, tu çawa yî?' },
    hac: { text: 'سڵام، چەنیش؟', latin: 'Silam, çenîş?' },
    zza: { text: 'Selam, ti senên î?', latin: 'Selam, ti senên î?' },
    sdh: { text: 'سڵام، چوونی؟', latin: 'Silam, çûnî?' },
    lki: { text: 'سڵام، چوونی؟ خاسی؟', latin: 'Silam, çûnî? Xasî?' },
    lrc: { text: 'سلام، چطوری؟', latin: 'Selam, çetorî?' },
    note: 'Zazaki distinguishes addressee gender: "senên î?" (m.) / "senên a?" (f.).',
  },
  {
    id: 'greet-morning',
    category: 'Greetings',
    english: 'Good morning',
    ckb: { text: 'بەیانی باش', latin: 'Beyanî baş' },
    kmr: { text: 'Rojbaş / Sibeha te bi xêr', latin: 'Rojbaş / Sibeha te bi xêr' },
    hac: { text: 'سۆح وەش / سپێدە وەش', latin: 'Soh weş / Spêde weş' },
    zza: { text: 'Şodirê to xêr bo', latin: 'Şodirê to xêr bo' },
    sdh: { text: 'شەوەک خوەش', latin: 'Şewek xweş' },
    lki: { text: 'سۆح خوەش', latin: 'Soh xweş' },
    lrc: { text: 'شو بخیر / صبح بخیر', latin: 'Şow bekheyr / Sobh bekheyr' },
  },
  {
    id: 'greet-welcome',
    category: 'Greetings',
    english: 'Welcome',
    ckb: { text: 'بەخێر بێیت', latin: 'Bexêr bêyt' },
    kmr: { text: 'Bi xêr hatî', latin: 'Bi xêr hatî' },
    hac: { text: 'بە خێر بێی', latin: 'Be xêr bêy' },
    zza: { text: 'Ti xêr ameyî', latin: 'Ti xêr ameyî' },
    sdh: { text: 'و خێر هاتی', latin: 'We xêr hatî' },
    lki: { text: 'وە خێر هاتی', latin: 'We xêr hatî' },
    lrc: { text: 'خوش اومدی', latin: 'Xoş ûmedî' },
  },
  {
    id: 'daily-thanks',
    category: 'Daily Expressions',
    english: 'Thank you very much',
    ckb: { text: 'زۆر سوپاس', latin: 'Zor supas' },
    kmr: { text: 'Gelek spas', latin: 'Gelek spas' },
    hac: { text: 'فرە سپاس', latin: 'Fire spas' },
    zza: { text: 'Zaf spas / Berxudar be', latin: 'Zaf spas' },
    sdh: { text: 'فرە مەمنوون / دەست خوەش', latin: 'Fire memnûn / Dest xweş' },
    lki: { text: 'فرە مەمنوون / دەس خوەش', latin: 'Fire memnûn / Des xweş' },
    lrc: { text: 'خیلی ممنون', latin: 'Xeylî memnûn' },
  },
  {
    id: 'daily-understand',
    category: 'Daily Expressions',
    english: 'I understand',
    ckb: { text: 'تێدەگەم', latin: 'Têdegem' },
    kmr: { text: 'Ez fêm dikim', latin: 'Ez fêm dikim' },
    hac: { text: 'من یاووم / تێ مەیاووم', latin: 'Tê meyawûm' },
    zza: { text: 'Ez fam kena / keno', latin: 'Ez fam keno' },
    sdh: { text: 'تێدێم / فام کەم', latin: 'Têdêm / Fam kem' },
    lki: { text: 'ئەڕمەم / مەفامم', latin: 'Eřmem / Mefamim' },
    lrc: { text: 'می‌فهمم', latin: 'Mîfehmem' },
  },
  {
    id: 'family-love',
    category: 'Family',
    english: 'I love my family',
    ckb: { text: 'خێزانەکەم خۆش دەوێت', latin: 'Xêzanekem xoş dewêt' },
    kmr: { text: 'Ez ji malbata xwe hez dikim', latin: 'Ez ji malbata xwe hez dikim' },
    hac: { text: 'خانەوادەکەم وەش گەرەکەن', latin: 'Xanewadekem weş gereken' },
    zza: { text: 'Ez keyeyê xo ra hes kena', latin: 'Ez keyeyê xo ra hes kena' },
    sdh: { text: 'خانەوادەگەم خوەش تیەم', latin: 'Xanewadegem xweş tîyem' },
    lki: { text: 'خانەوادەم فرە خوەش ئەتێم', latin: 'Xanewadem fire xweş etêm' },
    lrc: { text: 'خانواده مو دوس دارم', latin: 'Xânevâdemo dûs dârem' },
  },
  {
    id: 'food-water',
    category: 'Food & Restaurants',
    english: 'Please bring water and tea',
    ckb: { text: 'تکایە ئاو و چام بۆ بێنە', latin: 'Tikaye aw û çam bo bêne' },
    kmr: { text: 'Ji kerema xwe av û çay bîne', latin: 'Ji kerema xwe av û çay bîne' },
    hac: { text: 'بە زەحمەت ئاوە و چای بارە', latin: 'Be zehmet awe û çay bare' },
    zza: { text: 'Kerem ke awe û çay bîyare', latin: 'Kerem ke awe û çay bîyare' },
    sdh: { text: 'تکا کەم ئاو و چای بار', latin: 'Tika kem aw û çay bar' },
    lki: { text: 'ئەرێ خوەش، ئاو و چای بار', latin: 'Erê xweş, aw û çay bar' },
    lrc: { text: 'لطفاً او و چای بیار', latin: 'Lotfen ow û çây bîyâr' },
  },
  {
    id: 'food-delicious',
    category: 'Food & Restaurants',
    english: 'The food is delicious',
    ckb: { text: 'خواردنەکە زۆر بەتامە', latin: 'Xwardineke zor betame' },
    kmr: { text: 'Xwarin gelek xweş e', latin: 'Xwarin gelek xweş e' },
    hac: { text: 'واردەکە فرە وەشتاما', latin: 'Wardeke fire weştama' },
    zza: { text: 'Werden zaf weş o', latin: 'Werden zaf weş o' },
    sdh: { text: 'خواردنەگە فرە خوەشە', latin: 'Xwardinege fire xweşe' },
    lki: { text: 'خواردنە فرە خوەشە', latin: 'Xwardine fire xweşe' },
    lrc: { text: 'غذا خیلی خوشمزه‌اس', latin: 'Qezâ xeylî xoşmeze-as' },
  },
  {
    id: 'edu-learn',
    category: 'Education',
    english: 'I want to learn Kurdish',
    ckb: { text: 'دەمەوێت فێری کوردی ببم', latin: 'Demewêt fêrî kurdî bibim' },
    kmr: { text: 'Ez dixwazim kurdî hîn bibim', latin: 'Ez dixwazim kurdî hîn bibim' },
    hac: { text: 'گەرەکمەن فێرو کوردی بوون', latin: 'Gerekmen fêrû kurdî bûn' },
    zza: { text: 'Ez wazenan kurdkî bimusî', latin: 'Ez wazenan kurdkî bimusî' },
    sdh: { text: 'توام فێر کوردی بووم', latin: 'Twam fêr kurdî bûm' },
    lki: { text: 'توام فێر کوردی لەکی بووم', latin: 'Twam fêr kurdî lekî bûm' },
    lrc: { text: 'می‌خوام کوردی یاد بگیرم', latin: 'Mîxâm kurdî yâd begîrem' },
  },
  {
    id: 'biz-meet',
    category: 'Business',
    english: 'Nice to meet you',
    ckb: { text: 'خۆشحاڵ بووم بە ناسینت', latin: 'Xoşhał bûm be nasînit' },
    kmr: { text: 'Bi naskirina te kêfxweş bûm', latin: 'Bi naskirina te kêfxweş bûm' },
    hac: { text: 'وەشحاڵ بێنی بە شناساییت', latin: 'Weşhał bênî be şinasayît' },
    zza: { text: 'Ez bi şinasnayîşê to şa bîya', latin: 'Ez bi şinasnayîşê to şa bîya' },
    sdh: { text: 'خوەشحاڵ بووم و ناسینت', latin: 'Xweşhał bûm we nasînit' },
    lki: { text: 'خوەشحاڵ بووم وە ناسیند', latin: 'Xweşhał bûm we nasînid' },
    lrc: { text: 'از آشنایی شما خوشحالم', latin: 'Az âşnâyî şomâ xoşhâlem' },
  },
  {
    id: 'travel-where',
    category: 'Travel',
    english: 'Where is the city center?',
    ckb: { text: 'سەنتەری شار لە کوێیە؟', latin: 'Senterî şar le kwêye?' },
    kmr: { text: 'Navenda bajêr li ku ye?', latin: 'Navenda bajêr li ku ye?' },
    hac: { text: 'ناوەندو شاری چەکۆن؟', latin: 'Nawendû şarî çekon?' },
    zza: { text: 'Merkezê bajarî kotî yo?', latin: 'Merkezê bajarî kotî yo?' },
    sdh: { text: 'ناوەند شار ها کوورە؟', latin: 'Nawend şar ha kûre?' },
    lki: { text: 'ناوەند شار ها کۆرە؟', latin: 'Nawend şar ha kore?' },
    lrc: { text: 'مرکز شهر کجاست؟', latin: 'Merkez-e şehr kojâst?' },
  },
  {
    id: 'culture-newroz',
    category: 'Culture & Traditions',
    english: 'Happy Newroz!',
    ckb: { text: 'نەورۆزتان پیرۆز بێت!', latin: 'Newroztan pîroz bêt!' },
    kmr: { text: 'Newroza we pîroz be!', latin: 'Newroza we pîroz be!' },
    hac: { text: 'نەورۆزتا پیرۆز بۆ!', latin: 'Newrozta pîroz bo!' },
    zza: { text: 'Newrozê şima pîroz bo!', latin: 'Newrozê şima pîroz bo!' },
    sdh: { text: 'نەورۆزتان پیرۆز بوود!', latin: 'Newroztan pîroz bûd!' },
    lki: { text: 'نەورۆزتان پیرۆز با!', latin: 'Newroztan pîroz ba!' },
    lrc: { text: 'نوروزتون مبارک!', latin: 'Nowrûzetûn mobârek!' },
    note: 'Newroz (March 21) celebrates spring, renewal, and light across Kurdish and Iranian cultures.',
  },
];

export interface GrammarTopic {
  id: string;
  title: string;
  summary: string;
  points: { variety: LanguageCode; detail: string; example: string }[];
}

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'gender-case',
    title: 'Grammatical Gender & Case',
    summary: 'One of the most important structural differences across the Kurdish language family is how nouns carry gender and case.',
    points: [
      {
        variety: 'kmr',
        detail: 'Preserves masculine and feminine gender as well as nominative and oblique cases.',
        example: 'keç (girl, nom.) → keçê (obl.) · kur (boy, nom.) → kurî (obl.)',
      },
      {
        variety: 'ckb',
        detail: 'No grammatical gender; relies on definite/indefinite suffixes (-eke / -êk) and pronominal clitics.',
        example: 'ktêb (book) → ktêbeke (the book) · ktêbêk (a book)',
      },
      {
        variety: 'zza',
        detail: 'Preserves masculine/feminine gender and oblique marking, especially in singular nouns.',
        example: 'lajek (boy) · kênek / kênay (girl)',
      },
      {
        variety: 'hac',
        detail: 'Maintains distinct masculine/feminine noun morphology and archaic case endings.',
        example: 'kûr (boy) · kinaçê (girl)',
      },
    ],
  },
  {
    id: 'writing-systems',
    title: 'Writing Systems & Alphabets',
    summary: 'Kurdify never forces all Kurdish varieties into a single alphabet — each uses its established script convention.',
    points: [
      {
        variety: 'ckb',
        detail: 'Modified Arabic script where vowels are written explicitly rather than omitted.',
        example: 'کوردستان (Kurdistan) · ئەو (ew)',
      },
      {
        variety: 'kmr',
        detail: '31-letter Latin Hawar alphabet featuring ç, ê, î, ş, û.',
        example: 'Ziman, çiya, şev, rûpel',
      },
      {
        variety: 'hac',
        detail: 'Written in Arabic-based Gorani/Hawrami script (including ڎ / ř conventions) alongside Latin transliteration.',
        example: 'هەورامی · Hawramî',
      },
      {
        variety: 'sdh',
        detail: 'Written in modified Arabic script reflecting Southern vowels such as ۊ / ۆ / ێ.',
        example: 'کەلهوڕی · Kelhuřî',
      },
    ],
  },
  {
    id: 'sound-shifts',
    title: 'Signature Sound Shifts',
    summary: 'Recognizing predictable consonant and vowel shifts helps speakers quickly understand related dialects.',
    points: [
      {
        variety: 'kmr',
        detail: 'Retains labiodental /v/ in words where southern varieties use bilabial /w/.',
        example: 'av (water) · şev (night) · nav (name)',
      },
      {
        variety: 'ckb',
        detail: 'Uses bilabial /w/ and maintains dark velarized /ɫ/ (ڵ) distinct from clear /l/ (ل).',
        example: 'aw (water) · şew (night) · mał (home)',
      },
      {
        variety: 'hac',
        detail: 'Often shifts intervocalic /m/ to /w/ and uses distinct verbal prefixes.',
        example: 'ziwan (language) · fire (very/many)',
      },
      {
        variety: 'lrc',
        detail: 'Shares Persian-adjacent vowel shifts while keeping distinct Luri lexical roots.',
        example: 'ow (water) · nun (bread) · zûn (language)',
      },
    ],
  },
];

export const DAILY_WORDS = [
  { id: 'water', word: 'ئاو · Av · Awe', meaning: 'Water', note: 'Compare labiodental -v in Kurmanji with bilabial -w in Sorani and Kalhuri.' },
  { id: 'peace', word: 'ئاشتی · Aştî · Haştî', meaning: 'Peace', note: 'Shared across every Kurdish variety as a core cultural keyword.' },
  { id: 'sun', word: 'خۆر · Roj · Wer', meaning: 'Sun', note: 'The golden 21-ray sun celebrates Newroz and spring renewal.' },
  { id: 'language', word: 'زمان · Ziman · Ziwan', meaning: 'Language / Tongue', note: 'Watch the classic m → w sound shift between Sorani/Kurmanji and Hawrami/Kalhuri.' },
  { id: 'mountain', word: 'چیا · Ko · Kîw', meaning: 'Mountain', note: 'Hawrami and Zazaki use the compact root "ko" while Sorani and Kurmanji use "çiya".' },
  { id: 'heart', word: 'دڵ · Dil · Zerrî', meaning: 'Heart', note: 'Zazaki uniquely uses "zerrî", while the other five varieties share the "dil/dił" root.' },
];
