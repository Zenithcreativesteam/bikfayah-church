// Parses the church's YouTube titles, which follow the pattern
//   "<title>؛ <scripture>؛ <speaker>"
// e.g. "الاستقلال والحرية الحقيقية؛ يوحنا 8: 31-37؛ القس د. صموئيل الخراط."
// Separators vary (؛ ; . : spaces), so scripture is found by Bible book names
// followed by a chapter number, and the speaker by the title القس / الأخ.

export interface ParsedSermonTitle {
  title: string;
  scriptureAr: string;
  scriptureEn: string;
  books: string[]; // English book names, canonical order not guaranteed
  speakerAr: string;
  speakerEn: string;
}

// Longest / most specific spellings first so "رسالة يوحنا الأولى" wins over "يوحنا".
const BOOKS: [RegExp, string][] = [
  [/رسالة يوحنا الأولى|1\s*يوحنا/, '1 John'],
  [/رسالة يوحنا الثانية|2\s*يوحنا/, '2 John'],
  [/رسالة يوحنا الثالثة|3\s*يوحنا/, '3 John'],
  [/رؤيا يوحنا|رؤيا/, 'Revelation'],
  [/(?:انجيل |إنجيل )?يوحنا/, 'John'],
  [/رسالة كورنثوس الأولى|1\s*كورنثوس/, '1 Corinthians'],
  [/رسالة كورنثوس الثانية|2\s*كورنثوس/, '2 Corinthians'],
  [/رسالة تسالونيكي الأولى|1\s*تسالونيكي/, '1 Thessalonians'],
  [/رسالة تسالونيكي الثانية|2\s*تسالونيكي/, '2 Thessalonians'],
  [/رسالة تيموثاوس الأولى|1\s*تيموثاوس/, '1 Timothy'],
  [/رسالة تيموثاوس الثانية|2\s*تيموثاوس/, '2 Timothy'],
  [/رسالة بطرس الأولى|1\s*بطرس/, '1 Peter'],
  [/رسالة بطرس الثانية|2\s*بطرس/, '2 Peter'],
  [/1\s*صموئيل|1\s*صم/, '1 Samuel'],
  [/2\s*صموئيل|2\s*صم/, '2 Samuel'],
  [/1\s*ملوك/, '1 Kings'],
  [/2\s*ملوك/, '2 Kings'],
  [/أعمال الرسل|اعمال الرسل|أعمال|اعمال/, 'Acts'],
  [/(?:انجيل |إنجيل )?متى/, 'Matthew'],
  [/(?:انجيل |إنجيل )?مرقس/, 'Mark'],
  [/(?:انجيل |إنجيل )?لوقا/, 'Luke'],
  [/رومية/, 'Romans'],
  [/غلاطية/, 'Galatians'],
  [/(?:رسالة )?[أا]فسس/, 'Ephesians'],
  [/فيليبي|فيلبي/, 'Philippians'],
  [/كولوسي/, 'Colossians'],
  [/فليمون/, 'Philemon'],
  [/عبرانيين|عرانيين/, 'Hebrews'],
  [/(?:رسالة )?يعقوب/, 'James'],
  [/تكوين/, 'Genesis'],
  [/خروج/, 'Exodus'],
  [/لاويين/, 'Leviticus'],
  [/تثنية/, 'Deuteronomy'],
  [/يشوع/, 'Joshua'],
  [/قضاة/, 'Judges'],
  [/راعوث/, 'Ruth'],
  [/استير|أستير/, 'Esther'],
  [/أيوب|ايوب/, 'Job'],
  [/مزمور|مزامير/, 'Psalms'],
  [/أمثال|امثال/, 'Proverbs'],
  [/(?:ال)?جامعة/, 'Ecclesiastes'],
  [/نشيد الأنشاد|نشيد الانشاد/, 'Song of Songs'],
  [/[أا]شعياء/, 'Isaiah'],
  [/[أا]رميا/, 'Jeremiah'],
  [/دانيال/, 'Daniel'],
  [/يونان/, 'Jonah'],
  [/ميخا/, 'Micah'],
];

// Book name immediately followed (allowing spaces) by a chapter number.
const BOOK_RE = new RegExp(
  `(?:${BOOKS.map(([re]) => `(?:${re.source})`).join('|')})\\s*\\d`,
  'g',
);

interface Speaker { ar: string; en: string; match: RegExp }
const SPEAKERS: Speaker[] = [
  { match: /صموئيل الخراط|صموئيل الخراط/, ar: 'القس د. صموئيل الخراط', en: 'Rev. Dr. Samuel Kharrat' },
  { match: /وسام نصر ?الله|وسام نصرا|وسام نصر$|الأخ وس/, ar: 'الأخ وسام نصرالله', en: 'Wissam Nasrallah' },
  { match: /أنطوان نصرالله/, ar: 'الأخ أنطوان نصرالله', en: 'Antoine Nasrallah' },
  { match: /بيتر/, ar: 'القس بيتر سكاربورو', en: 'Rev. Peter Scarborough' },
  { match: /ريك وارنر/, ar: 'القس ريك وارنر', en: 'Rev. Rick Warner' },
  { match: /فادي نون/, ar: 'القس فادي نونه', en: 'Rev. Fadi Nouneh' },
  { match: /باسم ملكي/, ar: 'القس باسم ملكي', en: 'Rev. Bassem Melki' },
  { match: /ميلاد حداد/, ar: 'القس ميلاد حداد', en: 'Rev. Milad Haddad' },
  { match: /جوزي?ف (ال)?قزي/, ar: 'القس جوزيف القزي', en: 'Rev. Joseph Kazzi' },
  { match: /جورج حصني/, ar: 'القس جورج حصني', en: 'Rev. George Hosni' },
  { match: /رامي هلسة/, ar: 'القس د. رامي هلسة', en: 'Rev. Dr. Rami Halaseh' },
  { match: /رياض قسيس/, ar: 'القس د. رياض قسيس', en: 'Rev. Dr. Riad Kassis' },
  { match: /فريد لحود/, ar: 'القس فريد لحود', en: 'Rev. Farid Lahoud' },
  { match: /كودي ري/, ar: 'القس كودي ري', en: 'Rev. Cody Ray' },
  { match: /ادغار طرابلسي|إدغار طرابلسي/, ar: 'القس إدغار طرابلسي', en: 'Rev. Edgar Trabulsi' },
  { match: /وسام خلف/, ar: 'القس وسام خلف', en: 'Rev. Wissam Khalaf' },
  { match: /أنور صوايا/, ar: 'القس أنور صوايا', en: 'Rev. Anwar Sawaya' },
  { match: /إيلي الخراط/, ar: 'الأخ إيلي الخراط', en: 'Elie Kharrat' },
  { match: /نبيه حداد/, ar: 'القس نبيه حداد', en: 'Rev. Nabih Haddad' },
  { match: /بول بدنيان/, ar: 'القس بول بدنيان', en: 'Rev. Paul Badnian' },
  { match: /عماد شحادة/, ar: 'القس عماد شحادة', en: 'Rev. Imad Shehadeh' },
  { match: /ستيفان هوستر/, ar: 'القس ستيفان هوستر', en: 'Rev. Stefan Hoster' },
];

const DEFAULT_SPEAKER = { ar: 'كنيسة بكفيّا المعمدانية', en: 'Bikfaya Baptist Church' };
const TRIM = /^[\s؛;:،,.\-_/+]+|[\s؛;:،,.\-_/+]+$/g;
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(TRIM, '').trim();

function bookOf(fragment: string): string | null {
  for (const [re, en] of BOOKS) if (new RegExp(`^(?:${re.source})`).test(fragment)) return en;
  return null;
}

function toEnglishReference(scriptureAr: string): string {
  let out = scriptureAr;
  out = out.replace(new RegExp(BOOK_RE.source, 'g'), m => {
    const num = m.match(/\d$/)![0];
    const name = m.slice(0, -1).trim();
    const en = bookOf(name) ?? name;
    return `${en} ${num}`;
  });
  return out
    .replace(/؛/g, ';')
    .replace(/\s*,?\s*و\s*(?=[A-Z1-3] ?[A-Z]?[a-z])/g, '; ')
    .replace(/\s+و\s*(?=\d)/g, ', ')
    .replace(/\s*:\s*/g, ':')
    .replace(/\s*-\s*/g, '–')
    .replace(/\s*;\s*/g, '; ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseSermonTitle(raw: string): ParsedSermonTitle {
  const text = raw.replace(/ /g, ' ').trim();

  // Speaker: from the last "القس" / "الأخ" / "الاخ" to the end.
  const sp = Array.from(text.matchAll(/(?:المتكلم\s*:?\s*|المتكلك\s*)?(القس|الأخ|الاخ)\s/g)).pop();
  let speakerRaw = '';
  let body = text;
  if (sp && sp.index !== undefined) {
    speakerRaw = text.slice(sp.index);
    body = text.slice(0, sp.index);
  }
  body = body.replace(/(?:المتكلم|المتكلك)\s*:?\s*$/, '');
  const known = SPEAKERS.find(s => s.match.test(speakerRaw || text));
  const speaker = known ?? (speakerRaw
    ? { ar: clean(speakerRaw.replace(/^(?:المتكلم|المتكلك)\s*:?\s*/, '')), en: clean(speakerRaw) }
    : DEFAULT_SPEAKER);

  // Scripture: from the first book reference to the end of the body.
  const first = new RegExp(BOOK_RE.source).exec(body);
  let title = clean(body);
  let scriptureAr = '';
  if (first) {
    title = clean(body.slice(0, first.index));
    scriptureAr = clean(body.slice(first.index));
  }
  if (!title) title = clean(text);

  const books: string[] = [];
  for (const m of Array.from(scriptureAr.matchAll(new RegExp(BOOK_RE.source, 'g')))) {
    const b = bookOf(m[0].slice(0, -1).trim());
    if (b && !books.includes(b)) books.push(b);
  }

  return {
    title,
    scriptureAr,
    scriptureEn: scriptureAr ? toEnglishReference(scriptureAr) : '',
    books,
    speakerAr: speaker.ar,
    speakerEn: speaker.en,
  };
}

// Arabic display names for the book filter on the Arabic site.
export const BOOK_NAMES_AR: Record<string, string> = {
  Genesis: 'التكوين', Exodus: 'الخروج', Leviticus: 'اللاويين', Deuteronomy: 'التثنية', Joshua: 'يشوع',
  Judges: 'القضاة', Ruth: 'راعوث', '1 Samuel': '1 صموئيل', '2 Samuel': '2 صموئيل', '1 Kings': '1 ملوك',
  '2 Kings': '2 ملوك', Esther: 'أستير', Job: 'أيوب', Psalms: 'المزامير', Proverbs: 'الأمثال',
  Ecclesiastes: 'الجامعة', 'Song of Songs': 'نشيد الأنشاد', Isaiah: 'إشعياء', Jeremiah: 'إرميا',
  Daniel: 'دانيال', Jonah: 'يونان', Micah: 'ميخا', Matthew: 'متى', Mark: 'مرقس', Luke: 'لوقا',
  John: 'يوحنا', Acts: 'أعمال الرسل', Romans: 'رومية', '1 Corinthians': '1 كورنثوس',
  '2 Corinthians': '2 كورنثوس', Galatians: 'غلاطية', Ephesians: 'أفسس', Philippians: 'فيلبي',
  Colossians: 'كولوسي', '1 Thessalonians': '1 تسالونيكي', '2 Thessalonians': '2 تسالونيكي',
  '1 Timothy': '1 تيموثاوس', '2 Timothy': '2 تيموثاوس', Philemon: 'فليمون', Hebrews: 'العبرانيين',
  James: 'يعقوب', '1 Peter': '1 بطرس', '2 Peter': '2 بطرس', '1 John': '1 يوحنا', '2 John': '2 يوحنا',
  '3 John': '3 يوحنا', Revelation: 'الرؤيا',
};

// Canonical Bible order, for sorting the book filter.
export const BOOK_ORDER = Object.keys(BOOK_NAMES_AR);
