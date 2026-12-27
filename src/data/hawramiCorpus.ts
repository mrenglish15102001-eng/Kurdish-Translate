export interface HawramiCorpusEntry {
  id: number;
  category:
    | 'Greetings'
    | 'Names & Personal Info'
    | 'Nationality & Origin'
    | 'Residence & Address'
    | 'Family & Marital Status'
    | 'Education & Studies'
    | 'Jobs & Professions'
    | 'Languages & Communication'
    | 'Hobbies & Interests'
    | 'Preferences & Future Plans';
  english: string;
  hawrami: string;
  latin: string;
}

export const HAWRAMI_CATEGORIES = [
  'Greetings',
  'Names & Personal Info',
  'Nationality & Origin',
  'Residence & Address',
  'Family & Marital Status',
  'Education & Studies',
  'Jobs & Professions',
  'Languages & Communication',
  'Hobbies & Interests',
  'Preferences & Future Plans',
] as const;

/**
 * 100 verified English–Hawrami translation sentences imported from the
 * user-provided Self-Introduction Hawrami PDF reference.
 */
export const HAWRAMI_CORPUS: HawramiCorpusEntry[] = [
  // 1. Greetings (1-10)
  { id: 1, category: 'Greetings', english: 'Hi.', hawrami: 'سڵام.', latin: 'Silam.' },
  { id: 2, category: 'Greetings', english: 'Hello.', hawrami: 'سڵام', latin: 'Silam' },
  { id: 3, category: 'Greetings', english: 'Good morning.', hawrami: 'سوبحت وەش.', latin: 'Subhit weş.' },
  { id: 4, category: 'Greetings', english: 'Good afternoon.', hawrami: 'دماو نیمەڕۆیت وەش.', latin: 'Dimaw nîmeřoyit weş.' },
  { id: 5, category: 'Greetings', english: 'Good evening.', hawrami: 'وێرەگات وەش.', latin: 'Wêregat weş.' },
  { id: 6, category: 'Greetings', english: 'Good night.', hawrami: 'شەوەت وەشە', latin: 'Şewet weşe' },
  { id: 7, category: 'Greetings', english: 'How are you?', hawrami: 'چەنینی؟', latin: 'Çenînî?' },
  { id: 8, category: 'Greetings', english: 'How are you doing?', hawrami: 'حاڵت چەنینا؟', latin: 'Hałit çenîna?' },
  { id: 9, category: 'Greetings', english: 'I am fine, thank you.', hawrami: 'خاسەنا، سپاست کەروو.', latin: 'Xasena, sipasit kerû.' },
  { id: 10, category: 'Greetings', english: 'I am doing well.', hawrami: 'فرە خاسەنا.', latin: 'Fire xasena.' },

  // 2. Names and Personal Information (11-20)
  { id: 11, category: 'Names & Personal Info', english: 'What is your name?', hawrami: 'نامێت چێشا؟', latin: 'Namêt çêşa?' },
  { id: 12, category: 'Names & Personal Info', english: 'My name is Ahmad.', hawrami: 'نامێ من ئەحمەدا.', latin: 'Namê min Ehmeda.' },
  { id: 13, category: 'Names & Personal Info', english: 'What should I call you?', hawrami: 'بە چێش چڕووت؟', latin: 'Be çêş çiřût?' },
  { id: 14, category: 'Names & Personal Info', english: 'My full name is Mohammed Kamal.', hawrami: 'نامێ تەمامێم محمد کەمالا', latin: 'Namê temamêm Mihemed Kemala' },
  { id: 15, category: 'Names & Personal Info', english: 'What is your surname?', hawrami: 'شۆرەتت چێشا؟', latin: 'Şoretit çêşa?' },
  { id: 16, category: 'Names & Personal Info', english: 'My surname is Hassan.', hawrami: 'نازناوو من حەسەنا.', latin: 'Naznawû min Hesena.' },
  { id: 17, category: 'Names & Personal Info', english: 'How old are you?', hawrami: 'چن ساڵەنی؟', latin: 'Çin sałenî?' },
  { id: 18, category: 'Names & Personal Info', english: 'I am twenty-five years old.', hawrami: 'من ویس و پەنج ساڵەنا.', latin: 'Min wîs û penc sałena.' },
  { id: 19, category: 'Names & Personal Info', english: 'When were you born?', hawrami: 'کەی بیەنی؟', latin: 'Key biyenî?' },
  { id: 20, category: 'Names & Personal Info', english: 'I was born in 2001.', hawrami: 'من ساڵۆ ٢٠٠١ی بیەنا.', latin: 'Min sało 2001î biyena.' },

  // 3. Nationality and Place of Origin (21-30)
  { id: 21, category: 'Nationality & Origin', english: 'Where are you from?', hawrami: 'تۆ خەڵکو کۆگەینی؟', latin: 'To xełkû kogeynî?' },
  { id: 22, category: 'Nationality & Origin', english: 'I am from Kurdistan.', hawrami: 'من خەڵکو کوردسانینا.', latin: 'Min xełkû Kurdisanîna.' },
  { id: 23, category: 'Nationality & Origin', english: 'I am Kurdish.', hawrami: 'من کوردەنا.', latin: 'Min Kurdena.' },
  { id: 24, category: 'Nationality & Origin', english: 'I come from Hawraman.', hawrami: 'من خەڵکو هەورامانینا.', latin: 'Min xełkû Hewramanîna.' },
  { id: 25, category: 'Nationality & Origin', english: 'Which city are you from?', hawrami: 'خەڵکو کام شاریەنی؟', latin: 'Xełkû kam şariyenî?' },
  { id: 26, category: 'Nationality & Origin', english: 'I am from Erbil.', hawrami: 'من خەڵکو هەولێرینا.', latin: 'Min xełkû Hewlêrîna.' },
  { id: 27, category: 'Nationality & Origin', english: 'Where were you born?', hawrami: 'چکۆ بیەنی؟', latin: 'Çiko biyenî?' },
  { id: 28, category: 'Nationality & Origin', english: 'I was born in a small village.', hawrami: 'من جە دەگایۆ گۆلانەینە بیەنا.', latin: 'Min ce degayo golaneyne biyena.' },
  { id: 29, category: 'Nationality & Origin', english: 'Where do you live?', hawrami: 'چکۆ ژیوی؟', latin: 'Çiko jîwî?' },
  { id: 30, category: 'Nationality & Origin', english: 'I live in Kurdistan.', hawrami: 'من جە کوردسانەنە ژیوو.', latin: 'Min ce Kurdisanene jîwû.' },

  // 4. Residence and Address (31-40)
  { id: 31, category: 'Residence & Address', english: 'Do you live here?', hawrami: 'چێگە ژیوی؟', latin: 'Çêge jîwî?' },
  { id: 32, category: 'Residence & Address', english: 'I live with my family.', hawrami: 'من چەنی خانەوادەکەیم ژیوو.', latin: 'Min çenî xanewadekeym jîwû.' },
  { id: 33, category: 'Residence & Address', english: 'I live in a small house.', hawrami: 'من جە یانێوە گۆلانەینە ژیوو.', latin: 'Min ce yanêwe golaneyne jîwû.' },
  { id: 34, category: 'Residence & Address', english: 'I live in the city centre.', hawrami: 'من جە ناوەڕاسو شاریەنە ژیوو.', latin: 'Min ce naweřasû şariyene jîwû.' },
  { id: 35, category: 'Residence & Address', english: 'Is your home near here?', hawrami: 'یانەکەت چێگەوە نزیکا؟', latin: 'Yaneket çêgewe nizîka?' },
  { id: 36, category: 'Residence & Address', english: 'My house is near the school.', hawrami: 'یانەکەم نزیکو وانگاکەیا.', latin: 'Yanekem nizîkû wangakeya.' },
  { id: 37, category: 'Residence & Address', english: 'How long have you lived here?', hawrami: 'چننە وەختەن چێگە ژیوی؟', latin: 'Çinne wexten çêge jîwî?' },
  { id: 38, category: 'Residence & Address', english: 'I have lived here for ten years.', hawrami: 'من دە ساڵێن چێگە ژیوو.', latin: 'Min de sałên çêge jîwû.' },
  { id: 39, category: 'Residence & Address', english: 'Do you like living here?', hawrami: 'ژیوایۆ چێگەیت وەش گەرەکا؟', latin: 'Jîwayo çêgeyt weş gereka?' },
  { id: 40, category: 'Residence & Address', english: 'Yes, I love my hometown.', hawrami: 'ئەرێ، شارەکەو وێم فرە وەش گەرەکا.', latin: 'Erê, şarekew wêm fire weş gereka.' },

  // 5. Family and Marital Status (41-50)
  { id: 41, category: 'Family & Marital Status', english: 'Tell me about your family.', hawrami: 'باسو خانەوادەکەیت پەی من کەرە.', latin: 'Basû xanewadekeyt pey min kere.' },
  { id: 42, category: 'Family & Marital Status', english: 'I have a big family.', hawrami: 'خانەوادێ گەورەم هەن.', latin: 'Xanewadê gewrem hen.' },
  { id: 43, category: 'Family & Marital Status', english: 'I have two brothers.', hawrami: 'دووێ بریم هەنێ.', latin: 'Dûê birîm henê.' },
  { id: 44, category: 'Family & Marital Status', english: 'I have one sister.', hawrami: 'واڵێوەم هەنە.', latin: 'Wałêwem hene.' },
  { id: 45, category: 'Family & Marital Status', english: 'How many brothers and sisters do you have?', hawrami: 'چن برێ و واڵێت هەنێ؟', latin: 'Çin birê û wałêt henê?' },
  { id: 46, category: 'Family & Marital Status', english: 'I live with my parents.', hawrami: 'من چەنی تاتەیم و ئەڎام ژیوو.', latin: 'Min çenî tateym û eđam jîwû.' },
  { id: 47, category: 'Family & Marital Status', english: 'My father is a teacher.', hawrami: 'تاتەم مامۆسان.', latin: 'Tatem mamosan.' },
  { id: 48, category: 'Family & Marital Status', english: 'My mother is a housewife.', hawrami: 'ئەڎام کابانو یانێنە.', latin: 'Eđam kabanû yanêne.' },
  { id: 49, category: 'Family & Marital Status', english: 'Are you married?', hawrami: 'خێزاندارەنی؟', latin: 'Xêzandarenî?' },
  { id: 50, category: 'Family & Marital Status', english: 'I am single.', hawrami: 'من سەڵتەنا.', latin: 'Min sełtena.' },

  // 6. Education and Studies (51-60)
  { id: 51, category: 'Education & Studies', english: 'What do you do?', hawrami: 'چ هەرمانێ کەری؟', latin: 'Çi hermanê kerî?' },
  { id: 52, category: 'Education & Studies', english: 'I am a student.', hawrami: 'من وەنیارەنا.', latin: 'Min weniyarena.' },
  { id: 53, category: 'Education & Studies', english: 'Where do you study?', hawrami: 'چکۆ وانی؟', latin: 'Çiko wanî?' },
  { id: 54, category: 'Education & Studies', english: 'I study at the university.', hawrami: 'من جە زانگانە وانوو.', latin: 'Min ce zangane wanû.' },
  { id: 55, category: 'Education & Studies', english: 'What do you study?', hawrami: 'چێش وانی؟', latin: 'Çêş wanî?' },
  { id: 56, category: 'Education & Studies', english: 'I study English.', hawrami: 'من ئینگلیزی وانوو.', latin: 'Min Înglîzî wanû.' },
  { id: 57, category: 'Education & Studies', english: 'What is your favourite subject?', hawrami: 'کام وانەت جە گرد وەشتر گەرەکا؟', latin: 'Kam wanet ce gird weştir gereka?' },
  { id: 58, category: 'Education & Studies', english: 'My favourite subject is English.', hawrami: 'وانەو ئینگلیزیم فرەتر وەش گەرەکا.', latin: 'Wanew Înglîzîm firetir weş gereka.' },
  { id: 59, category: 'Education & Studies', english: 'When did you graduate?', hawrami: 'کەی دەرچیای؟', latin: 'Key derçiyay?' },
  { id: 60, category: 'Education & Studies', english: 'I graduated last year.', hawrami: 'من پار دەرچیانا.', latin: 'Min par derçiyana.' },

  // 7. Jobs and Professions (61-70)
  { id: 61, category: 'Jobs & Professions', english: 'What is your job?', hawrami: 'چ هەرمانێ کەری؟', latin: 'Çi hermanê kerî?' },
  { id: 62, category: 'Jobs & Professions', english: 'I am a teacher.', hawrami: 'من مامۆسانا.', latin: 'Min mamosana.' },
  { id: 63, category: 'Jobs & Professions', english: 'I work at a school.', hawrami: 'من جە وانگانە هەرمانە کەروو.', latin: 'Min ce wanganê hermanê kerû.' },
  { id: 64, category: 'Jobs & Professions', english: 'Where do you work?', hawrami: 'چکۆ هەرمانە کەری؟', latin: 'Çiko hermane kerî?' },
  { id: 65, category: 'Jobs & Professions', english: 'I work in an office.', hawrami: 'من جە فەرمانگەیۆنە هەرمانە کەروو.', latin: 'Min ce fermangeyone hermane kerû.' },
  { id: 66, category: 'Jobs & Professions', english: 'I am a doctor.', hawrami: 'من دکتۆرەنا.', latin: 'Min diktorena.' },
  { id: 67, category: 'Jobs & Professions', english: 'I am looking for a job.', hawrami: 'من پەی هەرمانێ گێڵوو.', latin: 'Min pey hermanê gêłû.' },
  { id: 68, category: 'Jobs & Professions', english: 'How long have you been working here?', hawrami: 'چننە وەختەن چێگە هەرمانە کەری؟', latin: 'Çinne wexten çêge hermane kerî?' },
  { id: 69, category: 'Jobs & Professions', english: 'I have been working here for two years.', hawrami: 'من دووێ ساڵێن چێگە هەرمانە کەروو.', latin: 'Min dûê sałên çêge hermane kerû.' },
  { id: 70, category: 'Jobs & Professions', english: 'Do you enjoy your job?', hawrami: 'هەرمانەکێت وەشە گەرەکانە؟', latin: 'Hermanekêt weşe gerekane?' },

  // 8. Languages and Communication (71-80)
  { id: 71, category: 'Languages & Communication', english: 'Which languages do you speak?', hawrami: 'بە کام زوانا قسێ کەری؟', latin: 'Be kam ziwana qisê kerî?' },
  { id: 72, category: 'Languages & Communication', english: 'I speak Hawrami.', hawrami: 'من بە هەورامی قسێ کەروو.', latin: 'Min be Hewramî qisê kerû.' },
  { id: 73, category: 'Languages & Communication', english: 'I speak Sorani Kurdish.', hawrami: 'من بە کوردیی سۆرانی قسێ کەروو.', latin: 'Min be Kurdîy Soranî qisê kerû.' },
  { id: 74, category: 'Languages & Communication', english: 'I also speak English.', hawrami: 'من بە ئینگلیزیچ قسێ کەروو.', latin: 'Min be Înglîzîç qisê kerû.' },
  { id: 75, category: 'Languages & Communication', english: 'Do you speak Arabic?', hawrami: 'بە عەرەبی قسێ کەری؟', latin: 'Be Erebî qisê kerî?' },
  { id: 76, category: 'Languages & Communication', english: 'I am learning a new language.', hawrami: 'من خەریکوو فێربیەی زوانێوە تازەنا.', latin: 'Min xerîkû fêrbiyey ziwanêwe tazena.' },
  { id: 77, category: 'Languages & Communication', english: 'I want to improve my English.', hawrami: 'گەرەکما ئینگلیزیەکام خاستر کەروو.', latin: 'Gerekma Înglîziyekam xastir kerû.' },
  { id: 78, category: 'Languages & Communication', english: 'I can understand you.', hawrami: 'من تاوو فامت کەروو.', latin: 'Min tawû famit kerû.' },
  { id: 79, category: 'Languages & Communication', english: 'Could you speak more slowly?', hawrami: 'تاوی هێواشتر قسێ کەری؟', latin: 'Tawî hêwaştir qisê kerî?' },
  { id: 80, category: 'Languages & Communication', english: 'Can you repeat your name?', hawrami: 'تاوی نامێت دووبارە واچیۆ؟', latin: 'Tawî namêt dûbare waçiyo?' },

  // 9. Hobbies and Interests (81-90)
  { id: 81, category: 'Hobbies & Interests', english: 'What are your hobbies?', hawrami: 'حەزەکێت چێشێنێ؟', latin: 'Hezekêt çêşênê?' },
  { id: 82, category: 'Hobbies & Interests', english: 'I like reading books.', hawrami: 'من وانای کتیبام وەش گەرەکا.', latin: 'Min wanay kitîbam weş gereka.' },
  { id: 83, category: 'Hobbies & Interests', english: 'I enjoy listening to music.', hawrami: 'من ژنەویەی مۆسیقام وەش گەرەکا.', latin: 'Min jinewiyey mosîqam weş gereka.' },
  { id: 84, category: 'Hobbies & Interests', english: 'I like travelling.', hawrami: 'من سەفەر کەردەیم وەش گەرەکا.', latin: 'Min sefer kerdeym weş gereka.' },
  { id: 85, category: 'Hobbies & Interests', english: 'I enjoy watching films.', hawrami: 'من دیەی فلیمام وەش گەرەکا.', latin: 'Min diyey fîlîmam weş gereka.' },
  { id: 86, category: 'Hobbies & Interests', english: 'I like playing football.', hawrami: 'من تۆپانێ کەردەیم وەش گەرەکا.', latin: 'Min topanê kerdeym weş gereka.' },
  { id: 87, category: 'Hobbies & Interests', english: 'I spend my free time with friends.', hawrami: 'وەختە بەتاڵەکەم چنی هامڕایا ویەرنوو.', latin: 'Wexte betałekem çinî hamřaya wiyernû.' },
  { id: 88, category: 'Hobbies & Interests', english: 'My favourite hobby is learning languages.', hawrami: 'وەشترین حەزم فێربیەی زوانان.', latin: 'Weştirîn hezim fêrbiyey ziwanan.' },
  { id: 89, category: 'Hobbies & Interests', english: 'Do you like reading?', hawrami: 'وانایتۆ وەش گەرەکا؟', latin: 'Wanayto weş gereka?' },
  { id: 90, category: 'Hobbies & Interests', english: 'What do you usually do at weekends?', hawrami: 'ئاخرو حەفتەی فرەتر چێش کەری؟', latin: 'Axirû heftey firetir çêş kerî?' },

  // 10. Personal Preferences and Future Plans (91-100)
  { id: 91, category: 'Preferences & Future Plans', english: 'What is your favourite food?', hawrami: 'کام واردەت جە گرد وەشتر گەرەکا؟', latin: 'Kam wardet ce gird weştir gereka?' },
  { id: 92, category: 'Preferences & Future Plans', english: 'My favourite food is rice.', hawrami: 'من وەشترین واردەم برنجا.', latin: 'Min weştirîn wardem birinca.' },
  { id: 93, category: 'Preferences & Future Plans', english: 'What is your favourite colour?', hawrami: 'کام ڕەنگت جە گرد وەشتر گەرەکا؟', latin: 'Kam řengit ce gird weştir gereka?' },
  { id: 94, category: 'Preferences & Future Plans', english: 'My favourite colour is blue.', hawrami: 'من ڕەنگو کەویم جە گرد وەشتر گەرەکا.', latin: 'Min řengû kewîm ce gird weştir gereka.' },
  { id: 95, category: 'Preferences & Future Plans', english: 'What are your plans for the future?', hawrami: 'بەرنامەکێت پەی داهاتووی چێشێنێ؟', latin: 'Bernamekêt pey dahatûy çêşênê?' },
  { id: 96, category: 'Preferences & Future Plans', english: 'I want to become a successful teacher.', hawrami: 'گەرەکما بوو بە مامۆسایۆ سەرکەوتە.', latin: 'Gerekma bû be mamosayo serkewte.' },
  { id: 97, category: 'Preferences & Future Plans', english: 'I hope to travel around the world.', hawrami: 'هیوادارنا دەورو دنیای بگێڵوو.', latin: 'Hîwadarina dewrû dinyay bigêłû.' },
  { id: 98, category: 'Preferences & Future Plans', english: 'I want to learn more about my culture.', hawrami: 'گەرەکما فرەتەر بارەو کەلتووروو وێمۆ فێر بوو.', latin: 'Gerekma firetir barew keltûrû wêmo fêr bû.' },
  { id: 99, category: 'Preferences & Future Plans', english: 'It was nice talking to you.', hawrami: 'قسێ کەردەی چنێت وەش بی.', latin: 'Qisê kerdey çinêt weş bî.' },
  { id: 100, category: 'Preferences & Future Plans', english: 'I hope we meet again.', hawrami: 'هیوادارنا دووبارە یۆتری بوینمێوە.', latin: 'Hîwadarina dûbare yotrî buynmêwe.' },
];

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.!?؟،,]+$/g, '')
    .replace(/\s+/g, ' ');
}

export interface HawramiCorpusMatch {
  translation: string;
  latin: string;
  ids: number[];
  categories: string[];
}

export function findExactHawramiMatch(
  text: string,
  direction: 'en-hac' | 'hac-en'
): HawramiCorpusEntry | undefined {
  const norm = normalizeText(text);
  if (!norm) return undefined;
  return HAWRAMI_CORPUS.find((entry) =>
    direction === 'en-hac'
      ? normalizeText(entry.english) === norm
      : normalizeText(entry.hawrami) === norm
  );
}

/**
 * Matches either a single verified Hawrami/English sentence or a sequence of
 * multiple verified sentences separated by newlines or sentence punctuation.
 * Returns undefined if any sentence is not present in the verified corpus.
 */
export function findHawramiCorpusTranslation(
  text: string,
  direction: 'en-hac' | 'hac-en'
): HawramiCorpusMatch | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const single = findExactHawramiMatch(trimmed, direction);
  if (single) {
    return {
      translation: direction === 'en-hac' ? single.hawrami : single.english,
      latin: direction === 'en-hac' ? single.latin : single.english,
      ids: [single.id],
      categories: [single.category],
    };
  }

  const lines = trimmed.split(/\r?\n/);
  const translatedLines: string[] = [];
  const latinLines: string[] = [];
  const ids: number[] = [];
  const categorySet = new Set<string>();

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine) {
      translatedLines.push('');
      latinLines.push('');
      continue;
    }

    const parts = cleanLine
      .split(/(?<=[.!?؟])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length === 0) return undefined;

    const lineTranslations: string[] = [];
    const lineLatins: string[] = [];
    for (const part of parts) {
      const hit = findExactHawramiMatch(part, direction);
      if (!hit) return undefined;
      lineTranslations.push(direction === 'en-hac' ? hit.hawrami : hit.english);
      lineLatins.push(direction === 'en-hac' ? hit.latin : hit.english);
      ids.push(hit.id);
      categorySet.add(hit.category);
    }

    translatedLines.push(lineTranslations.join(' '));
    latinLines.push(lineLatins.join(' '));
  }

  if (ids.length === 0) return undefined;

  return {
    translation: translatedLines.join('\n'),
    latin: latinLines.join('\n'),
    ids,
    categories: Array.from(categorySet),
  };
}

