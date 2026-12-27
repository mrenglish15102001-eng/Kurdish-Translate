import type { DictionaryEntry, LanguageCode } from '../types';

export interface VerifiedWordRecord {
  id: string;
  english: string;
  partOfSpeech: string;
  definition: string;
  alternativeMeanings: string[];
  forms: Partial<
    Record<
      LanguageCode,
      {
        word: string;
        latinScript?: string;
        latinPronunciation: string;
        ipa: string;
        note?: string;
      }
    >
  >;
  synonyms: string[];
  antonyms: string[];
  examples: { original: string; latin: string; translation: string; context?: string }[];
  usageNote: string;
  dialectNote: string;
}

export const VERIFIED_LEXICON: VerifiedWordRecord[] = [
  {
    id: 'water',
    english: 'water',
    partOfSpeech: 'Noun',
    definition: 'Clear, essential liquid forming rivers, rain, and drinking supplies.',
    alternativeMeanings: ['stream', 'liquid', 'irrigation water'],
    forms: {
      ckb: { word: 'ئاو', latinPronunciation: 'Aw', ipa: '/ɑːw/' },
      kmr: { word: 'Av', latinPronunciation: 'Av', ipa: '/ɑːv/' },
      hac: { word: 'ئاوە / ئاو', latinScript: 'Awe / Aw', latinPronunciation: 'Awe', ipa: '/ɑːwæ/', note: 'Regional final -e common in Hawrami nouns' },
      zza: { word: 'Aw / Awe', latinPronunciation: 'Awe', ipa: '/ɑːwæ/', note: 'Grammatically feminine in Zazaki' },
      sdh: { word: 'ئاو', latinScript: 'Aw', latinPronunciation: 'Aw', ipa: '/ɑːw/' },
      lrc: { word: 'او / آو', latinPronunciation: 'Ow / Âw', ipa: '/oːw/' },
      en: { word: 'Water', latinPronunciation: 'Water', ipa: '/ˈwɔːtər/' },
      fa: { word: 'آب', latinPronunciation: 'Âb', ipa: '/ɒːb/' },
      ar: { word: 'ماء', latinPronunciation: "Mā'", ipa: '/maːʔ/' },
      tr: { word: 'Su', latinPronunciation: 'Su', ipa: '/su/' },
    },
    synonyms: ['rainwater', 'spring water', 'liquid'],
    antonyms: ['drought', 'dryness'],
    examples: [
      { original: 'تکایە کەمێک ئاوم بدەرێ.', latin: 'Tikaye kemêk awim biderê.', translation: 'Please give me a little water.', context: 'Sorani' },
      { original: 'Ji kerema xwe hinek av bide min.', latin: 'Ji kerema xwe hinek av bide min.', translation: 'Please give me some water.', context: 'Kurmanji' },
    ],
    usageNote: 'One of the clearest phonetic markers distinguishing Kurmanji (av, labiodental -v) from Sorani/Kalhuri (aw, bilabial -w).',
    dialectNote: 'Hawrami and Zazaki commonly retain the feminine ending -e (awe). Luri often shifts vowel quality toward ow.',
  },
  {
    id: 'bread',
    english: 'bread',
    partOfSpeech: 'Noun',
    definition: 'Staple baked food made from flour and water, central to Kurdish hospitality.',
    alternativeMeanings: ['flatbread', 'meal', 'sustenance'],
    forms: {
      ckb: { word: 'نان', latinPronunciation: 'Nan', ipa: '/nɑːn/' },
      kmr: { word: 'Nan', latinPronunciation: 'Nan', ipa: '/nɑːn/' },
      hac: { word: 'نان', latinScript: 'Nan', latinPronunciation: 'Nan', ipa: '/nɑːn/' },
      zza: { word: 'Nan', latinPronunciation: 'Nan', ipa: '/nɑːn/' },
      sdh: { word: 'نان', latinScript: 'Nan', latinPronunciation: 'Nan', ipa: '/nɑːn/' },
      lrc: { word: 'نون', latinPronunciation: 'Nun', ipa: '/nuːn/' },
      en: { word: 'Bread', latinPronunciation: 'Bread', ipa: '/brɛd/' },
      fa: { word: 'نان', latinPronunciation: 'Nân', ipa: '/nɒːn/' },
      ar: { word: 'خبز', latinPronunciation: 'Khubz', ipa: '/xubz/' },
      tr: { word: 'Ekmek', latinPronunciation: 'Ekmek', ipa: '/ecˈmec/' },
    },
    synonyms: ['flatbread', 'loaf', 'food'],
    antonyms: ['hunger', 'famine'],
    examples: [
      { original: 'نانی بەیانی ئامادەیە.', latin: 'Nanî beyanî amadeye.', translation: 'Breakfast is ready.', context: 'Sorani (lit. morning bread)' },
      { original: 'Nan û çay amade ne.', latin: 'Nan û çay amade ne.', translation: 'Bread and tea are ready.', context: 'Kurmanji' },
    ],
    usageNote: 'Across Kurdish varieties, "nan" also idiomatically refers to a full meal (e.g., nan xwarin — to eat a meal).',
    dialectNote: 'Remarkably shared as "nan" across Sorani, Kurmanji, Hawrami, Zazaki, and Kalhuri; Luri typically raises the vowel to "nun".',
  },
  {
    id: 'sun',
    english: 'sun',
    partOfSpeech: 'Noun',
    definition: 'The star providing light and warmth; an enduring symbol in Kurdish heritage.',
    alternativeMeanings: ['sunlight', 'daylight'],
    forms: {
      ckb: { word: 'خۆر / ڕۆژ', latinPronunciation: 'Xor / Roj', ipa: '/xoːr/ · /roːʒ/', note: '"Xor" means sun specifically; "roj" means both sun and day' },
      kmr: { word: 'Roj / Tav', latinPronunciation: 'Roj / Tav', ipa: '/roːʒ/ · /tɑːv/' },
      hac: { word: 'وەر / ڕۆج', latinScript: 'Wer / Roc', latinPronunciation: 'Wer', ipa: '/wæɾ/' },
      zza: { word: 'Tîje / Roc', latinPronunciation: 'Tîje / Roc', ipa: '/tiːʒæ/ · /ɾoːdʒ/' },
      sdh: { word: 'خوەر / ڕووژ', latinScript: 'Xwer / Rûj', latinPronunciation: 'Xwer', ipa: '/xwæɾ/' },
      lrc: { word: 'افتو / خور', latinPronunciation: 'Aftow / Xor', ipa: '/æfˈtoːw/' },
      en: { word: 'Sun', latinPronunciation: 'Sun', ipa: '/sʌn/' },
      fa: { word: 'خورشید', latinPronunciation: 'Khorshîd', ipa: '/xoɾˈʃiːd/' },
      ar: { word: 'شمس', latinPronunciation: 'Shams', ipa: '/ʃams/' },
      tr: { word: 'Güneş', latinPronunciation: 'Güneş', ipa: '/ɟyˈneʃ/' },
    },
    synonyms: ['sunlight', 'daystar'],
    antonyms: ['moon', 'darkness', 'night'],
    examples: [
      { original: 'خۆر لە ڕۆژهەڵات هەڵدێت.', latin: 'Xor le rojhelat heldêt.', translation: 'The sun rises in the east.', context: 'Sorani' },
      { original: 'Roj li esmanan dibiriqe.', latin: 'Roj li esmanan dibiriqe.', translation: 'The sun shines in the skies.', context: 'Kurmanji' },
    ],
    usageNote: 'In Kurdish culture, the golden 21-ray sun represents renewal and Newroz (spring equinox).',
    dialectNote: 'Note the cognates "xor" (Sorani), "xwer" (Kalhuri), "wer" (Hawrami), and "roj/roc" across varieties.',
  },
  {
    id: 'peace',
    english: 'peace',
    partOfSpeech: 'Noun',
    definition: 'A state of harmony, freedom from conflict, and tranquil coexistence.',
    alternativeMeanings: ['harmony', 'truce', 'reconciliation'],
    forms: {
      ckb: { word: 'ئاشتی', latinPronunciation: 'Aştî', ipa: '/ɑːʃˈtiː/' },
      kmr: { word: 'Aştî', latinPronunciation: 'Aştî', ipa: '/ɑːʃˈtiː/' },
      hac: { word: 'ئاشتی', latinScript: 'Aştî', latinPronunciation: 'Aştî', ipa: '/ɑːʃˈtiː/' },
      zza: { word: 'Aştîye / Haştî', latinPronunciation: 'Haştî', ipa: '/hɑːʃˈtiː/' },
      sdh: { word: 'ئاشتی', latinScript: 'Aştî', latinPronunciation: 'Aştî', ipa: '/ɑːʃˈtiː/' },
      lrc: { word: 'آشتی / صلح', latinPronunciation: 'Âştî / Solh', ipa: '/ɒːʃˈtiː/' },
      en: { word: 'Peace', latinPronunciation: 'Peace', ipa: '/piːs/' },
      fa: { word: 'صلح / آشتی', latinPronunciation: 'Solh / Âshtî', ipa: '/solh/' },
      ar: { word: 'سلام', latinPronunciation: 'Salām', ipa: '/saˈlaːm/' },
      tr: { word: 'Barış', latinPronunciation: 'Barış', ipa: '/bɑˈɾɯʃ/' },
    },
    synonyms: ['harmony', 'calm', 'reconciliation'],
    antonyms: ['war', 'conflict', 'strife'],
    examples: [
      { original: 'ئێمە هەموومان ئاشتیمان دەوێت.', latin: 'Ême hemûman aştîman dewêt.', translation: 'We all want peace.', context: 'Sorani' },
      { original: 'Em hemû aştî dixwazin.', latin: 'Em hemû aştî dixwazin.', translation: 'We all want peace.', context: 'Kurmanji' },
    ],
    usageNote: 'A deeply unifying word across Kurdish varieties, often paired with "azadî" (freedom).',
    dialectNote: 'Zazaki variants sometimes add an initial h- (haştî) or feminine ending -ye (aştîye).',
  },
  {
    id: 'home',
    english: 'home',
    partOfSpeech: 'Noun',
    definition: 'A dwelling place where one lives with family; a house or household.',
    alternativeMeanings: ['house', 'household', 'homeland'],
    forms: {
      ckb: { word: 'ماڵ', latinPronunciation: 'Mal / Mał', ipa: '/mɑːɫ/' },
      kmr: { word: 'Mal', latinPronunciation: 'Mal', ipa: '/mɑːl/' },
      hac: { word: 'یانە / ماڵ', latinScript: 'Yane / Mał', latinPronunciation: 'Yane', ipa: '/jɑːnæ/', note: 'Yane is widely used for house in Hawrami' },
      zza: { word: 'Keye', latinPronunciation: 'Keye', ipa: '/cæˈjæ/' },
      sdh: { word: 'ماڵ', latinScript: 'Mał', latinPronunciation: 'Mał', ipa: '/mɑːɫ/' },
      lrc: { word: 'هوونه / مال', latinPronunciation: 'Hûne / Mâl', ipa: '/huːnæ/' },
      en: { word: 'Home / House', latinPronunciation: 'Home', ipa: '/hoʊm/' },
      fa: { word: 'خانه', latinPronunciation: 'Khâneh', ipa: '/xɒːˈne/' },
      ar: { word: 'بيت / منزل', latinPronunciation: 'Bayt / Manzil', ipa: '/bajt/' },
      tr: { word: 'Ev', latinPronunciation: 'Ev', ipa: '/ev/' },
    },
    synonyms: ['house', 'residence', 'family'],
    antonyms: ['homelessness', 'exile'],
    examples: [
      { original: 'دەگەڕێمەوە ماڵەوە.', latin: 'Degerêmewe małewa.', translation: 'I am returning home.', context: 'Sorani' },
      { original: 'Ez vedigerim malê.', latin: 'Ez vedigerim malê.', translation: 'I am returning home.', context: 'Kurmanji' },
    ],
    usageNote: 'In Sorani and Kalhuri, "mał" uses the dark/velarized L (ڵ), whereas Kurmanji writes "mal".',
    dialectNote: 'Notice how Zazaki ("keye"), Hawrami ("yane"), and Luri ("hûne") have distinct native roots.',
  },
  {
    id: 'heart',
    english: 'heart',
    partOfSpeech: 'Noun',
    definition: 'The vital organ of circulation; metaphorically, the center of emotion and love.',
    alternativeMeanings: ['mind', 'affection', 'courage'],
    forms: {
      ckb: { word: 'دڵ', latinPronunciation: 'Dił', ipa: '/dɪɫ/' },
      kmr: { word: 'Dil', latinPronunciation: 'Dil', ipa: '/dɪl/' },
      hac: { word: 'دڵ / دڵە', latinScript: 'Dił / Diłe', latinPronunciation: 'Dił', ipa: '/dɪɫ/' },
      zza: { word: 'Zerrî / Zerre', latinPronunciation: 'Zerrî', ipa: '/zæˈriː/' },
      sdh: { word: 'دڵ', latinScript: 'Dił', latinPronunciation: 'Dił', ipa: '/dɪɫ/' },
      lrc: { word: 'دل', latinPronunciation: 'Del', ipa: '/del/' },
      en: { word: 'Heart', latinPronunciation: 'Heart', ipa: '/hɑːrt/' },
      fa: { word: 'دل', latinPronunciation: 'Del', ipa: '/del/' },
      ar: { word: 'قلب', latinPronunciation: 'Qalb', ipa: '/qalb/' },
      tr: { word: 'Kalp / Yürek', latinPronunciation: 'Kalp', ipa: '/kɑlp/' },
    },
    synonyms: ['soul', 'spirit', 'core'],
    antonyms: ['indifference'],
    examples: [
      { original: 'بە هەموو دڵمەوە سوپاست دەکەم.', latin: 'Be hemû diłimewe supasit dekem.', translation: 'I thank you with all my heart.', context: 'Sorani' },
      { original: 'Ji dil û can spasiya te dikim.', latin: 'Ji dil û can spasiya te dikim.', translation: 'I thank you with heart and soul.', context: 'Kurmanji' },
    ],
    usageNote: 'In Kurdish poetry and everyday affection, "diłim / dilê min" (my heart) is a common term of endearment.',
    dialectNote: 'Zazaki uniquely uses "zerrî / zerre" instead of the "dil/dił" root shared by the other varieties.',
  },
  {
    id: 'morning',
    english: 'morning',
    partOfSpeech: 'Noun',
    definition: 'The early part of the day between dawn and midday.',
    alternativeMeanings: ['dawn', 'daybreak'],
    forms: {
      ckb: { word: 'بەیانی', latinPronunciation: 'Beyanî', ipa: '/bæjɑːˈniː/' },
      kmr: { word: 'Sibeh / Beyanî', latinPronunciation: 'Sibeh', ipa: '/sɪˈbæh/' },
      hac: { word: 'سۆح / سپێدە', latinScript: 'Soh / Spêde', latinPronunciation: 'Spêde', ipa: '/spɛːdæ/' },
      zza: { word: 'Şodir', latinPronunciation: 'Şodir', ipa: '/ʃoːˈdɪɾ/' },
      sdh: { word: 'شەوەک / سوب', latinScript: 'Şewek / Sub', latinPronunciation: 'Şewek', ipa: '/ʃæˈwæk/' },
      lrc: { word: 'شو / صبح', latinPronunciation: 'Şow / Sobh', ipa: '/sobˈh/' },
      en: { word: 'Morning', latinPronunciation: 'Morning', ipa: '/ˈmɔːrnɪŋ/' },
      fa: { word: 'صبح', latinPronunciation: 'Sobh', ipa: '/sobh/' },
      ar: { word: 'صباح', latinPronunciation: 'Sabāh', ipa: '/sˤaˈbaːħ/' },
      tr: { word: 'Sabah', latinPronunciation: 'Sabah', ipa: '/sɑˈbɑh/' },
    },
    synonyms: ['dawn', 'daybreak'],
    antonyms: ['evening', 'night'],
    examples: [
      { original: 'بەیانی باش!', latin: 'Beyanî baş!', translation: 'Good morning!', context: 'Sorani' },
      { original: 'Rojbaş! / Sibeha te bi xêr!', latin: 'Rojbaş! / Sibeha te bi xêr!', translation: 'Good day / Good morning!', context: 'Kurmanji' },
    ],
    usageNote: 'In Sorani, "beyanî" can mean both "morning" and "tomorrow" depending on context.',
    dialectNote: 'Kurmanji speakers often greet with "Rojbaş" (Good day) or "Sibeha te bi xêr" (May your morning be blessed).',
  },
  {
    id: 'mother',
    english: 'mother',
    partOfSpeech: 'Noun',
    definition: 'A female parent who gives birth to or raises a child.',
    alternativeMeanings: ['mom', 'mama'],
    forms: {
      ckb: { word: 'دایک', latinPronunciation: 'Dayik', ipa: '/dɑːˈjɪk/' },
      kmr: { word: 'Dayik / Dê', latinPronunciation: 'Dayik / Dê', ipa: '/dɑːˈjɪk/' },
      hac: { word: 'ئەڎا / دایە', latinScript: 'Eđa / Daye', latinPronunciation: 'Eđa / Daye', ipa: '/æˈðɑː/', note: 'Classic Hawrami form uses the voiced interdental stop/fricative' },
      zza: { word: 'Maye / Daye', latinPronunciation: 'Maye', ipa: '/mɑːˈjæ/' },
      sdh: { word: 'داڵگ / دایە', latinScript: 'Dałig / Daye', latinPronunciation: 'Dałig', ipa: '/dɑːˈɫɪɡ/' },
      lrc: { word: 'دالکه / دا', latinPronunciation: 'Dâlke / Dâ', ipa: '/dɒːlˈke/' },
      en: { word: 'Mother', latinPronunciation: 'Mother', ipa: '/ˈmʌðər/' },
      fa: { word: 'مادر', latinPronunciation: 'Mâdar', ipa: '/mɒːˈdæɾ/' },
      ar: { word: 'أم', latinPronunciation: 'Umm', ipa: '/ʔumː/' },
      tr: { word: 'Anne', latinPronunciation: 'Anne', ipa: '/ɑnˈne/' },
    },
    synonyms: ['mom', 'mama', 'matriarch'],
    antonyms: ['father'],
    examples: [
      { original: 'دایکم زۆر میهرەبانە.', latin: 'Dayikim zor mîhrebane.', translation: 'My mother is very kind.', context: 'Sorani' },
      { original: 'Dayika min gelek dilovan e.', latin: 'Dayika min gelek dilovan e.', translation: 'My mother is very kind.', context: 'Kurmanji' },
    ],
    usageNote: 'Affectionate vocative forms like "Dayê" (Sorani/Kurmanji/Kalhuri) and "Daye" (Hawrami/Zazaki) are widely shared.',
    dialectNote: 'Kalhuri ("dałig") and Luri ("dâlke") show a striking shared Southern/Luri morphological link.',
  },
  {
    id: 'language',
    english: 'language',
    partOfSpeech: 'Noun',
    definition: 'A structured system of spoken or written human communication; also the tongue.',
    alternativeMeanings: ['tongue', 'dialect', 'speech'],
    forms: {
      ckb: { word: 'زمان', latinPronunciation: 'Ziman', ipa: '/zɪˈmɑːn/' },
      kmr: { word: 'Ziman', latinPronunciation: 'Ziman', ipa: '/zɪˈmɑːn/' },
      hac: { word: 'زوان', latinScript: 'Ziwan', latinPronunciation: 'Ziwan', ipa: '/zɪˈwɑːn/' },
      zza: { word: 'Zon / Ziwan', latinPronunciation: 'Zon / Ziwan', ipa: '/zoːn/' },
      sdh: { word: 'زوان', latinScript: 'Ziwan', latinPronunciation: 'Ziwan', ipa: '/zɪˈwɑːn/' },
      lrc: { word: 'زوون / زوونە', latinPronunciation: 'Zûn', ipa: '/zuːn/' },
      en: { word: 'Language', latinPronunciation: 'Language', ipa: '/ˈlæŋɡwɪdʒ/' },
      fa: { word: 'زبان', latinPronunciation: 'Zabân', ipa: '/zæˈbɒːn/' },
      ar: { word: 'لغة', latinPronunciation: 'Lugha', ipa: '/ˈluɣa/' },
      tr: { word: 'Dil', latinPronunciation: 'Dil', ipa: '/dil/' },
    },
    synonyms: ['tongue', 'speech', 'idiom'],
    antonyms: ['silence'],
    examples: [
      { original: 'زمانی کوردی زۆر دەوڵەمەندە.', latin: 'Zimanî kurdî zor dewłemende.', translation: 'The Kurdish language is very rich.', context: 'Sorani' },
      { original: 'Zimanê kurdî gelek dewlemend e.', latin: 'Zimanê kurdî gelek dewlemend e.', translation: 'The Kurdish language is very rich.', context: 'Kurmanji' },
    ],
    usageNote: 'In all Kurdish varieties, this word means both the anatomical tongue and a spoken language.',
    dialectNote: 'Note the regular consonant shift m → w across dialects: Sorani/Kurmanji "ziman" vs. Hawrami/Kalhuri/Zazaki "ziwan / zon".',
  },
  {
    id: 'thank_you',
    english: 'thank you',
    partOfSpeech: 'Expression',
    definition: 'A polite expression of gratitude or appreciation.',
    alternativeMeanings: ['thanks', 'much obliged'],
    forms: {
      ckb: { word: 'سوپاس / دەستت خۆش', latinPronunciation: 'Supas / Destit xoş', ipa: '/suˈpɑːs/' },
      kmr: { word: 'Spas / Mala te ava', latinPronunciation: 'Spas', ipa: '/spɑːs/' },
      hac: { word: 'سپاس / دەس وەش', latinScript: 'Spas / Des weş', latinPronunciation: 'Spas', ipa: '/spɑːs/' },
      zza: { word: 'Berxudar be / Spas', latinPronunciation: 'Spas', ipa: '/spɑːs/' },
      sdh: { word: 'دەست خوەش / مەمنوون', latinScript: 'Des xweş / Spas', latinPronunciation: 'Des xweş', ipa: '/dæs xwæʃ/' },
      lrc: { word: 'دمت گرم / ممنون', latinPronunciation: 'Memnûn / Supâs', ipa: '/mæmˈnuːn/' },
      en: { word: 'Thank you', latinPronunciation: 'Thank you', ipa: '/θæŋk juː/' },
      fa: { word: 'ممنون / سپاس', latinPronunciation: 'Mamnun / Sepâs', ipa: '/seˈpɒːs/' },
      ar: { word: 'شكراً', latinPronunciation: 'Shukran', ipa: '/ˈʃukran/' },
      tr: { word: 'Teşekkür ederim', latinPronunciation: 'Teşekkür ederim', ipa: '/teʃecˈcyɾ edeˈɾim/' },
    },
    synonyms: ['thanks', 'gratitude'],
    antonyms: ['ingratitude'],
    examples: [
      { original: 'زۆر سوپاس بۆ یارمەتییەکەت.', latin: 'Zor supas bo yarmetîyeket.', translation: 'Thank you very much for your help.', context: 'Sorani' },
      { original: 'Gelek spas ji bo alîkariya te.', latin: 'Gelek spas ji bo alîkariya te.', translation: 'Thank you very much for your help.', context: 'Kurmanji' },
    ],
    usageNote: '"Destit xoş" (Sorani) / "Des xweş" (Kalhuri) / "Des weş" (Hawrami) literally mean "may your hand be blessed/pleasant".',
    dialectNote: 'Warm idiomatic gratitude expressions are often preferred over simple "supas" in close conversations.',
  },
  {
    id: 'freedom',
    english: 'freedom',
    partOfSpeech: 'Noun',
    definition: 'The power or right to act, speak, think, and live without undue restraint.',
    alternativeMeanings: ['liberty', 'independence'],
    forms: {
      ckb: { word: 'ئازادی', latinPronunciation: 'Azadî', ipa: '/ɑːzɑːˈdiː/' },
      kmr: { word: 'Azadî', latinPronunciation: 'Azadî', ipa: '/ɑːzɑːˈdiː/' },
      hac: { word: 'ئازادی', latinScript: 'Azadî', latinPronunciation: 'Azadî', ipa: '/ɑːzɑːˈdiː/' },
      zza: { word: 'Azadîye / Xoserî', latinPronunciation: 'Azadîye', ipa: '/ɑːzɑːˈdiːjæ/' },
      sdh: { word: 'ئازادی', latinScript: 'Azadî', latinPronunciation: 'Azadî', ipa: '/ɑːzɑːˈdiː/' },
      lrc: { word: 'آزادی', latinPronunciation: 'Âzâdî', ipa: '/ɒːzɒːˈdiː/' },
      en: { word: 'Freedom', latinPronunciation: 'Freedom', ipa: '/ˈfriːdəm/' },
      fa: { word: 'آزادی', latinPronunciation: 'Âzâdî', ipa: '/ɒːzɒːˈdiː/' },
      ar: { word: 'حرية', latinPronunciation: 'Hurriyya', ipa: '/ħurˈriːja/' },
      tr: { word: 'Özgürlük', latinPronunciation: 'Özgürlük', ipa: '/øzɟyɾˈlyc/' },
    },
    synonyms: ['liberty', 'autonomy', 'emancipation'],
    antonyms: ['captivity', 'oppression'],
    examples: [
      { original: 'ئازادی مافی هەموو مرۆڤێکە.', latin: 'Azadî mafî hemû mirovêke.', translation: 'Freedom is the right of every human being.', context: 'Sorani' },
      { original: 'Azadî mafê her mirovî ye.', latin: 'Azadî mafê her mirovî ye.', translation: 'Freedom is the right of every human.', context: 'Kurmanji' },
    ],
    usageNote: 'Universally recognized across Kurdish literature and public discourse.',
    dialectNote: 'Identical root across all six varieties; Zazaki optionally uses feminine -ye.',
  },
  {
    id: 'mountain',
    english: 'mountain',
    partOfSpeech: 'Noun',
    definition: 'A large natural elevation of the earth’s surface, iconic to Kurdish geography.',
    alternativeMeanings: ['peak', 'range', 'highland'],
    forms: {
      ckb: { word: 'چیا / شاخ', latinPronunciation: 'Çiya / Şax', ipa: '/tʃɪˈjɑː/ · /ʃɑːx/' },
      kmr: { word: 'Çiya', latinPronunciation: 'Çiya', ipa: '/tʃɪˈjɑː/' },
      hac: { word: 'کۆ / کەژ', latinScript: 'Ko / Kej', latinPronunciation: 'Ko / Kej', ipa: '/koː/' },
      zza: { word: 'Ko', latinPronunciation: 'Ko', ipa: '/koː/' },
      sdh: { word: 'کیو / چیا', latinScript: 'Kîw / Çiya', latinPronunciation: 'Kîw', ipa: '/ciːw/' },
      lrc: { word: 'کو / کێ', latinPronunciation: 'Kû / Kê', ipa: '/kuː/' },
      en: { word: 'Mountain', latinPronunciation: 'Mountain', ipa: '/ˈmaʊntən/' },
      fa: { word: 'کوه', latinPronunciation: 'Kûh', ipa: '/kuːh/' },
      ar: { word: 'جبل', latinPronunciation: 'Jabal', ipa: '/ˈdʒabal/' },
      tr: { word: 'Dağ', latinPronunciation: 'Dağ', ipa: '/dɑː/' },
    },
    synonyms: ['peak', 'ridge', 'highland'],
    antonyms: ['valley', 'plain'],
    examples: [
      { original: 'چیاکانی کوردستان زۆر جوانن.', latin: 'Çiyakanî Kurdistan zor ciwanin.', translation: 'The mountains of Kurdistan are very beautiful.', context: 'Sorani' },
      { original: 'Çiyayên Kurdistanê gelek bedew in.', latin: 'Çiyayên Kurdistanê gelek bedew in.', translation: 'The mountains of Kurdistan are very beautiful.', context: 'Kurmanji' },
    ],
    usageNote: 'Classic Kurdish proverb: "No friends but the mountains" (Ji bilî çiyayan tu dostên me nînin).',
    dialectNote: 'Hawrami and Zazaki share the compact form "ko"; Sorani frequently uses both "çiya" and "şax".',
  },
  {
    id: 'friend',
    english: 'friend',
    partOfSpeech: 'Noun',
    definition: 'A person with whom one shares trust, affection, and mutual bond.',
    alternativeMeanings: ['companion', 'ally', 'pal'],
    forms: {
      ckb: { word: 'هاوڕێ / دۆست', latinPronunciation: 'Hawrê / Dost', ipa: '/hɑːwˈreː/' },
      kmr: { word: 'Heval / Dost', latinPronunciation: 'Heval', ipa: '/hæˈvɑːl/' },
      hac: { word: 'هاوڕا / دۆس', latinScript: 'Hawra / Dos', latinPronunciation: 'Hawra', ipa: '/hɑːwˈɾɑː/' },
      zza: { word: 'Embaz / Dost', latinPronunciation: 'Embaz', ipa: '/æmˈbɑːz/' },
      sdh: { word: 'دۆس / ڕەفیق', latinScript: 'Dos / Refîq', latinPronunciation: 'Dos', ipa: '/doːs/' },
      lrc: { word: 'رفیق / دوست', latinPronunciation: 'Refîq / Dûst', ipa: '/duːst/' },
      en: { word: 'Friend', latinPronunciation: 'Friend', ipa: '/frɛnd/' },
      fa: { word: 'دوست / رفیق', latinPronunciation: 'Dûst', ipa: '/duːst/' },
      ar: { word: 'صديق', latinPronunciation: 'Sadīq', ipa: '/sˤaˈdiːq/' },
      tr: { word: 'Arkadaş / Dost', latinPronunciation: 'Arkadaş', ipa: '/ɑɾkɑˈdɑʃ/' },
    },
    synonyms: ['companion', 'comrade', 'ally'],
    antonyms: ['enemy', 'stranger'],
    examples: [
      { original: 'ئەو هاوڕێیەکی نزیکی منە.', latin: 'Ew hawrêyekî nizîkî mine.', translation: 'He/she is a close friend of mine.', context: 'Sorani' },
      { original: 'Ew hevalekî/hevaleke min ê/a nêzîk e.', latin: 'Ew hevalekî min ê nêzîk e.', translation: 'He is a close friend of mine.', context: 'Kurmanji' },
    ],
    usageNote: '"Hawrê" literally means "fellow traveler on the road" (haw + rê).',
    dialectNote: 'Sorani favors "hawrê", Kurmanji favors "heval", and Zazaki uses "embaz" for everyday friend.',
  },
  {
    id: 'book',
    english: 'book',
    partOfSpeech: 'Noun',
    definition: 'A written or printed work consisting of pages bound together.',
    alternativeMeanings: ['volume', 'text', 'publication'],
    forms: {
      ckb: { word: 'کتێب / پەرتووک', latinPronunciation: 'Kitêb / Pertûk', ipa: '/kɪˈteːb/ · /pæɾˈtuːk/' },
      kmr: { word: 'Pirtûk / Kitêb', latinPronunciation: 'Pirtûk', ipa: '/pɪɾˈtuːk/' },
      hac: { word: 'کتێب / پەڕاڵە', latinScript: 'Kitêb', latinPronunciation: 'Kitêb', ipa: '/kɪˈteːb/' },
      zza: { word: 'Kitab', latinPronunciation: 'Kitab', ipa: '/kɪˈtɑːb/' },
      sdh: { word: 'کتاو / پەرتووک', latinScript: 'Kitaw / Pertûk', latinPronunciation: 'Kitaw', ipa: '/kɪˈtɑːw/' },
      lrc: { word: 'کتاب', latinPronunciation: 'Ketâb', ipa: '/keˈtɒːb/' },
      en: { word: 'Book', latinPronunciation: 'Book', ipa: '/bʊk/' },
      fa: { word: 'کتاب', latinPronunciation: 'Ketâb', ipa: '/keˈtɒːb/' },
      ar: { word: 'كتاب', latinPronunciation: 'Kitāb', ipa: '/kiˈtaːb/' },
      tr: { word: 'Kitap', latinPronunciation: 'Kitap', ipa: '/ciˈtɑp/' },
    },
    synonyms: ['volume', 'work', 'manuscript'],
    antonyms: [],
    examples: [
      { original: 'ئەم کتێبە زۆر بەسوودە.', latin: 'Em kitêbe zor besûde.', translation: 'This book is very useful.', context: 'Sorani' },
      { original: 'Ev pirtûk gelek bikêrhatî ye.', latin: 'Ev pirtûk gelek bikêrhatî ye.', translation: 'This book is very useful.', context: 'Kurmanji' },
    ],
    usageNote: '"Pirtûk / Pertûk" is the pure Kurdish/Iranian form, widely used in education and publishing alongside "kitêb".',
    dialectNote: 'Kalhuri softens final -b to -w ("kitaw").',
  },
];

export function findVerifiedLexiconMatch(query: string): VerifiedWordRecord | undefined {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return undefined;
  return VERIFIED_LEXICON.find((record) => {
    if (record.english.toLowerCase() === normalized || record.id === normalized) return true;
    return Object.values(record.forms).some(
      (form) =>
        !!form &&
        (form.word.toLowerCase() === normalized ||
          form.word.toLowerCase().split('/').map((s) => s.trim()).includes(normalized) ||
          form.latinPronunciation.toLowerCase() === normalized ||
          form.latinPronunciation.toLowerCase().split('/').map((s) => s.trim()).includes(normalized))
    );
  });
}

export function verifiedRecordToDictionaryEntry(record: VerifiedWordRecord): DictionaryEntry {
  return {
    query: record.english.charAt(0).toUpperCase() + record.english.slice(1),
    detectedLanguage: 'en',
    sourceType: 'verified',
    verificationNote: 'Curated, linguistically verified entry from the Kurdify core lexicon.',
    partOfSpeech: record.partOfSpeech,
    mainMeaning: record.english.charAt(0).toUpperCase() + record.english.slice(1),
    alternativeMeanings: record.alternativeMeanings,
    definition: record.definition,
    latinPronunciation: record.forms.en?.latinPronunciation || record.english,
    ipa: record.forms.en?.ipa || '',
    synonyms: record.synonyms,
    antonyms: record.antonyms,
    relatedExpressions: [],
    examples: record.examples,
    regionalVariations: record.dialectNote,
    commonUsage: record.usageNote,
    translationsByLanguage: (Object.keys(record.forms) as LanguageCode[])
      .map((code) => {
        const f = record.forms[code];
        if (!f) return null;
        return {
          language: code,
          word: f.word,
          latinScript: f.latinScript,
          latinPronunciation: f.latinPronunciation,
          ipa: f.ipa,
          note: f.note,
          verified: true,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
  };
}
