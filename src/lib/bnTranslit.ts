/**
 * Deterministic, rule-based Arabic & Latin transliteration → Bengali pronunciation engine.
 *
 * ZERO AI / ZERO fabrication: strictly maps verified Quran.com / Tanzil Arabic
 * diacritics (and verified WBW transliteration) into natural, readable Bengali
 * pronunciation script as an approximate reading aid.
 *
 * Scholar-reviewed JSON datasets imported in Settings always take priority.
 */

const D = {
  fatha: '\u064E',
  damma: '\u064F',
  kasra: '\u0650',
  fathatan: '\u064B',
  dammatan: '\u064C',
  kasratan: '\u064D',
  shadda: '\u0651',
  sukun: '\u0652',
  indopakSukun: '\u06E1',
  superscriptAlef: '\u0670',
  invertedDamma: '\u0657',
  subscriptAlef: '\u0656',
  maddah: '\u0653',
} as const;

const CONSONANT: Record<string, string> = {
  '\u0628': 'ব', // ب
  '\u062A': 'ত', // ت
  '\u062B': 'ছ', // ث
  '\u062C': 'জ', // ج
  '\u062D': 'হ', // ح
  '\u062E': 'খ', // خ
  '\u062F': 'দ', // د
  '\u0630': 'য', // ذ
  '\u0631': 'র', // ر
  '\u0632': 'য', // ز
  '\u0633': 'স', // س
  '\u0634': 'শ', // ش
  '\u0635': 'স', // ص
  '\u0636': 'দ', // ض
  '\u0637': 'ত', // ط
  '\u0638': 'য', // ظ
  '\u063A': 'গ', // غ
  '\u0641': 'ফ', // ف
  '\u0642': 'ক', // ق
  '\u0643': 'ক', // ك
  '\u06A9': 'ক', // ک
  '\u0644': 'ল', // ل
  '\u0645': 'ম', // م
  '\u0646': 'ন', // ن
  '\u0647': 'হ', // ه
  '\u06C1': 'হ', // ہ
  '\u06BE': 'হ', // ھ
  '\u0629': 'ত', // ة
  '\u06C3': 'ত', // ۃ
};

const SUN_LETTERS = new Set([
  '\u062A', '\u062B', '\u062F', '\u0630', '\u0631', '\u0632',
  '\u0633', '\u0634', '\u0635', '\u0636', '\u0637', '\u0638',
  '\u0644', '\u0646',
]);

const HASANTA = '\u09CD';
const AA = '\u09BE'; // া
const I = '\u09BF'; // ি
const II = '\u09C0'; // ী
const U = '\u09C1'; // ু
const UU = '\u09C2'; // ূ

const WAQF_OR_MARK_RE = /[\u0615\u06D6-\u06ED\u06DE\u06E9\u06E5\u06E6]/;

/**
 * Strip QUL Indo-Pak PUA end-of-ayah glyphs & only the trailing end-circle U+06DF,
 * preserving mid-verse annotation marks and waqf symbols cleanly.
 */
export function cleanIndoPakArabic(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\uFEFF/g, '')
    .replace(/\s*\u06DF(?=[\u06D6-\u06DC\u0615\u06E0-\u06ED\u200F\u200B\s]*$)/g, '')
    .replace(/[\u200B\u200F]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

interface Unit {
  base: string;
  marks: string[];
}

function tokenize(word: string): Unit[] {
  const units: Unit[] = [];
  const chars = Array.from(word);
  for (let idx = 0; idx < chars.length; idx++) {
    const ch = chars[idx];
    const cp = ch.codePointAt(0) ?? 0;
    // Indo-Pak medial hamza on tatweel (e.g., يَسْـَٔلُوْنَكَ / مَسْـُٔوْلًا)
    if (cp === 0x0640) {
      const nextCh = chars[idx + 1];
      if (nextCh === '\u0654') {
        units.push({ base: '\u0623', marks: [] });
        idx++;
        continue;
      }
      if (nextCh === '\u0655') {
        units.push({ base: '\u0625', marks: [] });
        idx++;
        continue;
      }
      continue;
    }
    if (
      (cp >= 0x064b && cp <= 0x065f) ||
      cp === 0x0670 ||
      (cp >= 0x06d6 && cp <= 0x06ed) ||
      cp === 0x0615
    ) {
      if (units.length > 0) units[units.length - 1].marks.push(ch);
      continue;
    }
    units.push({ base: ch, marks: [] });
  }
  return units;
}

type Vowel = 'a' | 'aa' | 'i' | 'u' | 'an' | 'in' | 'un' | 'sukun' | 'none';

function getVowel(marks: string[]): Vowel {
  if (marks.includes(D.superscriptAlef)) return 'aa';
  if (marks.includes(D.invertedDamma)) return 'u';
  if (marks.includes(D.subscriptAlef)) return 'i';
  if (marks.includes(D.fathatan)) return 'an';
  if (marks.includes(D.dammatan)) return 'un';
  if (marks.includes(D.kasratan)) return 'in';
  if (marks.includes(D.fatha)) return 'a';
  if (marks.includes(D.damma)) return 'u';
  if (marks.includes(D.kasra)) return 'i';
  if (marks.includes(D.sukun) || marks.includes(D.indopakSukun)) return 'sukun';
  return 'none';
}

function normalizeBare(w: string): string {
  return w
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0615\u0640\u200B\u200F\uE000-\uF8FF]/g, '')
    .replace(/\u0671/g, '\u0627')
    .replace(/\u06CC/g, '\u064A')
    .replace(/\u06A9/g, '\u0643')
    .replace(/\u06C1|\u06BE/g, '\u0647')
    .replace(/\u06C3/g, '\u0629')
    .trim();
}

const MUQATTAAT: Record<string, string> = {
  'الم': 'আলিফ-লাম-মীম',
  'المص': 'আলিফ-লাম-মীম-সদ',
  'الر': 'আলিফ-লাম-রা',
  'المر': 'আলিফ-লাম-মীম-রা',
  'كهيعص': 'কাফ-হা-ইয়া-আইন-সদ',
  'طه': 'ত্বা-হা',
  'طسم': 'ত্বা-সীন-মীম',
  'طس': 'ত্বা-সীন',
  'يس': 'ইয়া-সীন',
  'ص': 'সদ',
  'حم': 'হা-মীম',
  'عسق': 'আইন-সীন-ক্বাফ',
  'ق': 'ক্বাফ',
  'ن': 'নূন',
};

function isVowelCarrier(ch: string): boolean {
  return (
    ch === '\u0621' || // ء
    ch === '\u0622' || // آ
    ch === '\u0623' || // أ
    ch === '\u0624' || // ؤ
    ch === '\u0625' || // إ
    ch === '\u0626' || // ئ
    ch === '\u0674' || // ٴ
    ch === '\u0639'    // ع
  );
}

function indepVowel(v: Vowel, long: boolean): string {
  if (v === 'aa') return 'আ';
  if (v === 'a') return 'আ';
  if (v === 'i') return long ? 'ঈ' : 'ই';
  if (v === 'u') return long ? 'ঊ' : 'উ';
  if (v === 'an') return 'আন';
  if (v === 'in') return 'ইন';
  if (v === 'un') return 'উন';
  return '';
}

function attachVowel(cons: string, v: Vowel, long: boolean, isWordEnd: boolean): string {
  if (v === 'aa') return cons + AA;
  if (v === 'a') return long ? cons + AA : cons + (isWordEnd ? '' : '');
  if (v === 'i') return cons + (long ? II : I);
  if (v === 'u') return cons + (long ? UU : U);
  if (v === 'an') return cons + AA + 'ন';
  if (v === 'in') return cons + I + 'ন';
  if (v === 'un') return cons + U + 'ন';
  if (v === 'sukun') return isWordEnd ? cons : cons + HASANTA;
  return cons;
}

/**
 * In Bengali spelling, a consonant with a following Arabic fatha (a) is normally
 * written without a kar (রব্বি, আলহামদু, হুওয়া, কুল), EXCEPT when a word ends
 * in a short fatha inside continuous flow (`-কা`, `-না`, `-হা`, `-মা` are long,
 * while short `-কা` is still often clearer as `কা`/`ক` depending on position).
 * Here we render short fatha clearly with inherent Bengali consonant OR `া` on
 * common case endings when clearly helpful (e.g., `اللهَ` → `আল্লাহা`).
 */
function translitWord(
  rawWord: string,
  prevEndsWithVowel: boolean,
  isFirstWord: boolean,
  isLastWord: boolean,
  nextStartsWithWaslAl: boolean
): { text: string; endsWithLongOrVowel: boolean } {
  const bare = normalizeBare(rawWord);
  if (!bare) return { text: '', endsWithLongOrVowel: false };

  const units = tokenize(rawWord);
  const lastVowel = units.length > 0 ? getVowel(units[units.length - 1].marks) : 'none';

  // Exact high-frequency Quranic words
  if (bare === 'بسم') return { text: 'বিসমি', endsWithLongOrVowel: true };
  if (bare === 'الله') {
    const suffix = isLastWord ? '' : lastVowel === 'a' ? 'া' : lastVowel === 'i' ? 'ি' : lastVowel === 'u' ? 'ু' : '';
    return {
      text: (prevEndsWithVowel && !isFirstWord ? 'ল্লাহ' : 'আল্লাহ') + suffix,
      endsWithLongOrVowel: Boolean(suffix),
    };
  }
  if (bare === 'لله') {
    return { text: isLastWord ? 'লিল্লাহ' : 'লিল্লাহি', endsWithLongOrVowel: !isLastWord };
  }
  if (bare === 'بالله') return { text: isLastWord ? 'বিল্লাহ' : 'বিল্লাহি', endsWithLongOrVowel: !isLastWord };
  if (bare === 'والله') return { text: isLastWord ? 'ওয়াল্লাহ' : 'ওয়াল্লাহি', endsWithLongOrVowel: !isLastWord };
  if (bare === 'الرحمن') {
    const s = isLastWord ? '' : lastVowel === 'u' ? 'ু' : lastVowel === 'a' ? 'া' : 'ি';
    const stem = nextStartsWithWaslAl ? 'আর-রাহমান' : 'আর-রাহমান';
    return { text: `${stem}${s}`, endsWithLongOrVowel: Boolean(s) };
  }
  if (bare === 'الرحيم') {
    const s = isLastWord ? '' : lastVowel === 'u' ? 'ু' : lastVowel === 'a' ? 'া' : 'ি';
    return { text: `আর-রাহীম${s}`, endsWithLongOrVowel: Boolean(s) };
  }
  if (bare === 'العالمين' || bare === 'العلمين') {
    return { text: isLastWord ? 'আল-আলামীন' : 'আল-আলামীনা', endsWithLongOrVowel: !isLastWord };
  }
  if (bare === 'ولم') return { text: 'ওয়া লাম', endsWithLongOrVowel: false };
  if (bare === 'وان' || bare === 'وإن' || bare === 'وأن') {
    const fv = getVowel(units[1]?.marks || []);
    const hasSh = units[2]?.marks.includes(D.shadda);
    if (fv === 'i') return { text: hasSh ? 'ওয়া ইন্না' : 'ওয়া ইন', endsWithLongOrVowel: Boolean(hasSh) };
    return { text: hasSh ? 'ওয়া আন্না' : 'ওয়া আন', endsWithLongOrVowel: Boolean(hasSh) };
  }
  if (bare === 'واذا' || bare === 'وإذا') return { text: 'ওয়া ইযা', endsWithLongOrVowel: true };
  if (bare === 'انما' || bare === 'إنما') return { text: 'ইন্নামা', endsWithLongOrVowel: true };
  if (bare in MUQATTAAT && (units.some((u) => u.marks.includes(D.maddah)) || bare.length >= 2)) {
    return { text: MUQATTAAT[bare], endsWithLongOrVowel: false };
  }
  if (bare === 'هو') return { text: 'হুওয়া', endsWithLongOrVowel: true };
  if (bare === 'هي') return { text: 'হিয়া', endsWithLongOrVowel: true };
  if (bare === 'في') return { text: 'ফী', endsWithLongOrVowel: true };
  if (bare === 'على') return { text: 'আলা', endsWithLongOrVowel: true };
  if (bare === 'الى' || bare === 'إلى') return { text: 'ইলা', endsWithLongOrVowel: true };
  if (bare === 'من') {
    const fv = getVowel(units[0]?.marks || []);
    return { text: fv === 'i' ? 'মিন' : 'মান', endsWithLongOrVowel: false };
  }
  if (bare === 'عن') return { text: lastVowel === 'i' ? 'আনি' : 'আন', endsWithLongOrVowel: lastVowel === 'i' };
  if (bare === 'ان' || bare === 'أن' || bare === 'إن') {
    const fv = getVowel(units[0]?.marks || []);
    const hasSh = units[1]?.marks.includes(D.shadda);
    if (fv === 'i') return { text: hasSh ? 'ইন্না' : 'ইন', endsWithLongOrVowel: Boolean(hasSh) };
    return { text: hasSh ? 'আন্না' : 'আন', endsWithLongOrVowel: Boolean(hasSh) };
  }
  if (bare === 'لا') return { text: 'লা', endsWithLongOrVowel: true };
  if (bare === 'ما') return { text: 'মা', endsWithLongOrVowel: true };
  if (bare === 'يا') return { text: 'ইয়া', endsWithLongOrVowel: true };
  if (bare === 'لم') return { text: 'লাম', endsWithLongOrVowel: false };
  if (bare === 'لن') return { text: 'লান', endsWithLongOrVowel: false };
  if (bare === 'قد') return { text: 'কাদ', endsWithLongOrVowel: false };
  if (bare === 'قل') return { text: lastVowel === 'i' ? 'কুলি' : 'কুল', endsWithLongOrVowel: lastVowel === 'i' };
  if (bare === 'الذين') return { text: 'আল্লাযীনা', endsWithLongOrVowel: true };
  if (bare === 'الذي') return { text: 'আল্লাযী', endsWithLongOrVowel: true };
  if (bare === 'الصلوة' || bare === 'الصلاة') return { text: 'আস-সালাত', endsWithLongOrVowel: false };
  if (bare === 'الزكوة' || bare === 'الزكاة') return { text: 'আয-যাকাত', endsWithLongOrVowel: false };
  if (bare === 'احد' || bare === 'أحد') {
    return { text: isLastWord ? 'আহাদ' : 'আহাদুন', endsWithLongOrVowel: false };
  }
  if (bare === 'الصمد') {
    return { text: isLastWord ? 'আস-সামাদ' : 'আস-সামাদু', endsWithLongOrVowel: !isLastWord };
  }
  if (bare === 'الحمد') {
    return { text: 'আলহামদু', endsWithLongOrVowel: true };
  }
  if (bare === 'رب') {
    const s = isLastWord ? '' : lastVowel === 'i' ? 'ি' : lastVowel === 'u' ? 'ু' : lastVowel === 'a' ? 'া' : '';
    return { text: `রাব্ব${s}`, endsWithLongOrVowel: Boolean(s) };
  }
  if (bare === 'مالك') {
    return { text: lastVowel === 'i' ? 'মালিকি' : 'মালিক', endsWithLongOrVowel: lastVowel === 'i' };
  }
  if (bare === 'يوم') {
    return { text: lastVowel === 'i' ? 'ইয়াওমি' : 'ইয়াওম', endsWithLongOrVowel: lastVowel === 'i' };
  }
  if (bare === 'الدين') {
    return { text: isLastWord ? 'আদ-দীন' : 'আদ-দীনি', endsWithLongOrVowel: !isLastWord };
  }

  // Handle single-letter proclitics before "ال" (وَالـ, فَـالـ, كَالـ, بِالـ, لِلـ)
  let out = '';
  let i = 0;

  if (
    units.length >= 4 &&
    (units[0].base === '\u0648' || units[0].base === '\u0641' || units[0].base === '\u0628' || units[0].base === '\u0643') &&
    (units[1].base === '\u0627' || units[1].base === '\u0671') &&
    units[2].base === '\u0644' &&
    getVowel(units[1].marks) === 'none'
  ) {
    const pBase = units[0].base;
    const pStr =
      pBase === '\u0648' ? 'ওয়া' :
      pBase === '\u0641' ? 'ফা' :
      pBase === '\u0628' ? 'বি' : 'কা';
    const afterLam = units[3];
    if (afterLam.marks.includes(D.shadda) && SUN_LETTERS.has(afterLam.base)) {
      const sun = CONSONANT[afterLam.base] || '';
      // Emit only one sun letter here; the loop at i = 3 emits the second sun letter with its vowel
      out += `${pStr}${sun}-`;
      afterLam.marks = afterLam.marks.filter((m) => m !== D.shadda);
      i = 3;
    } else {
      out += `${pStr}ল-`;
      i = 3;
    }
  } else if (
    units.length >= 3 &&
    (units[0].base === '\u0627' || units[0].base === '\u0671') &&
    units[1].base === '\u0644' &&
    getVowel(units[0].marks) === 'none'
  ) {
    const afterLam = units[2];
    if (afterLam.marks.includes(D.shadda) && SUN_LETTERS.has(afterLam.base)) {
      const sun = CONSONANT[afterLam.base] || '';
      // Emit only one sun letter here; the loop at i = 2 emits the second sun letter with its vowel
      out += `আ${sun}-`;
      afterLam.marks = afterLam.marks.filter((m) => m !== D.shadda);
      i = 2;
    } else {
      out += 'আল-';
      i = 2;
    }
  } else if (units.length >= 2 && units[0].base === '\u0671' && !isFirstWord) {
    i = 1;
  }

  // Track if we emitted a trailing vowel for callers
  let lastEmittedVowel = false;

  for (; i < units.length; i++) {
    const u = units[i];
    if (WAQF_OR_MARK_RE.test(u.base)) continue;

    const next = units[i + 1];
    const next2 = units[i + 2];
    const rawV = getVowel(u.marks);
    const v = rawV;
    // Skip leading idgham shadda on word-initial consonant (e.g. مُّؤْمِنِيْنَ) so it reads cleanly per word
    const hasShadda = i > 0 && u.marks.includes(D.shadda);
    const hasMaddah = u.marks.includes(D.maddah);
    const isEnd = i === units.length - 1;

    // Bare Alef / Maddah Alef
    if (u.base === '\u0622') {
      out += 'আ';
      lastEmittedVowel = true;
      continue;
    }
    if (u.base === '\u0627' || u.base === '\u0671') {
      if (v === 'none') {
        if (i === 0) {
          out += 'আ';
          lastEmittedVowel = true;
        }
      } else {
        out += indepVowel(v, hasMaddah);
        lastEmittedVowel = true;
      }
      continue;
    }

    // Alef Maqsura
    if (u.base === '\u0649') {
      if (v === 'aa') {
        out += AA;
        lastEmittedVowel = true;
      }
      continue;
    }

    // Hamza carriers & Ain
    if (isVowelCarrier(u.base)) {
      if (v === 'none' || v === 'sukun') {
        if (i === 0 && u.base !== '\u0639') {
          out += 'আ';
          lastEmittedVowel = true;
        }
        continue;
      }
      let long = hasMaddah || v === 'aa';
      if (
        v === 'a' &&
        next &&
        (next.base === '\u0627' || next.base === '\u0649') &&
        getVowel(next.marks) === 'none'
      ) {
        long = true;
        i++;
      } else if (
        v === 'i' &&
        next &&
        (next.base === '\u064A' || next.base === '\u06CC') &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      } else if (
        v === 'u' &&
        next &&
        next.base === '\u0648' &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      }
      // Subtle hyphen separator between vowel-final syllable and mid-word glottal/ain (e.g., যাস-আলূনা)
      if (i > 0 && out.length > 0 && u.base !== '\u0639' && getVowel(units[i - 1].marks) === 'sukun') {
        out += '-';
      }
      out += indepVowel(v, long);
      lastEmittedVowel = v !== 'an' && v !== 'in' && v !== 'un';
      continue;
    }

    // Waw (و)
    if (u.base === '\u0648') {
      if (v === 'none' && i > 0) continue;
      if (v === 'sukun') {
        out += 'ও';
        lastEmittedVowel = true;
        continue;
      }
      let long = hasMaddah || v === 'aa';
      if (
        v === 'a' &&
        next &&
        (next.base === '\u0627' || next.base === '\u0649') &&
        getVowel(next.marks) === 'none'
      ) {
        long = true;
        i++;
      } else if (
        v === 'i' &&
        next &&
        (next.base === '\u064A' || next.base === '\u06CC') &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      } else if (
        v === 'u' &&
        next &&
        next.base === '\u0648' &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      }
      if (v === 'a' || v === 'aa') out += 'ওয়া';
      else if (v === 'i') out += long ? 'ওঈ' : 'উই';
      else if (v === 'u') out += long ? 'ঊ' : 'উ';
      else if (v === 'an') out += 'ওয়ান';
      else if (v === 'in') out += 'উইন';
      else if (v === 'un') out += 'উন';
      else out += 'ও';
      lastEmittedVowel = v === 'a' || v === 'aa' || v === 'i' || v === 'u';
      continue;
    }

    // Yeh (ي / ی)
    if (u.base === '\u064A' || u.base === '\u06CC') {
      const isStart = i === 0;
      if (v === 'none' && !isStart) continue;
      if (v === 'sukun') {
        out += 'ই';
        lastEmittedVowel = true;
        continue;
      }
      let long = hasMaddah || v === 'aa';
      if (
        v === 'a' &&
        next &&
        (next.base === '\u0627' || next.base === '\u0649') &&
        getVowel(next.marks) === 'none'
      ) {
        long = true;
        i++;
      } else if (
        v === 'i' &&
        next &&
        (next.base === '\u064A' || next.base === '\u06CC') &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      } else if (
        v === 'u' &&
        next &&
        next.base === '\u0648' &&
        (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun')
      ) {
        long = true;
        i++;
      }
      const pref = hasShadda ? 'ইয়' + HASANTA : '';
      if (v === 'a' || v === 'aa') out += pref + 'ইয়া';
      else if (v === 'i') out += pref + (isStart ? (long ? 'ইয়ী' : 'ইই') : (long ? 'য়ী' : 'ই'));
      else if (v === 'u') out += pref + (isStart ? (long ? 'ইয়ূ' : 'ইউ') : (long ? 'য়ূ' : 'ইউ'));
      else if (v === 'an') out += pref + 'ইয়ান';
      else if (v === 'in') out += pref + 'ইন';
      else if (v === 'un') out += pref + 'ইউন';
      else out += 'ই';
      lastEmittedVowel = v === 'a' || v === 'aa' || v === 'i' || v === 'u';
      continue;
    }

    // Standard consonant
    const rawCons = CONSONANT[u.base];
    if (!rawCons) continue;

    // Stop-form Ta Marbuta
    const cons =
      (u.base === '\u0629' || u.base === '\u06C3') && isLastWord && isEnd
        ? 'হ'
        : rawCons;

    // Check elongation (Madd) by following bare alef / ya / waw
    let long = false;
    if (
      (v === 'a' || v === 'aa') &&
      next &&
      (next.base === '\u0627' || next.base === '\u0649') &&
      getVowel(next.marks) === 'none' &&
      !next.marks.includes(D.shadda)
    ) {
      long = true;
      i++;
    } else if (
      v === 'i' &&
      next &&
      (next.base === '\u064A' || next.base === '\u06CC') &&
      (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun') &&
      !next.marks.includes(D.shadda)
    ) {
      long = true;
      i++;
    } else if (
      v === 'u' &&
      next &&
      next.base === '\u0648' &&
      (getVowel(next.marks) === 'none' || getVowel(next.marks) === 'sukun') &&
      !next.marks.includes(D.shadda)
    ) {
      long = true;
      i++;
      // Skip silent alef of plural verb endings (e.g., آمَنُوا)
      if (next2 && next2.base === '\u0627' && getVowel(next2.marks) === 'none') {
        i++;
      }
    } else if (
      v === 'an' &&
      next &&
      (next.base === '\u0627' || next.base === '\u0649') &&
      getVowel(next.marks) === 'none'
    ) {
      i++;
    }

    // Handle diphthongs: ay (ই) and aw (ও)
    let diphthong = '';
    if (!long && v === 'a' && next && getVowel(next.marks) === 'sukun') {
      if (next.base === '\u064A' || next.base === '\u06CC') {
        diphthong = 'ই';
        i++;
      } else if (next.base === '\u0648') {
        diphthong = 'ও';
        i++;
      }
    }

    if (hasShadda && !out.endsWith(`${cons}${HASANTA}`)) {
      out += cons + HASANTA;
    }

    // Special spelling for الصلٰوة / الزكٰوة / الحيٰوة silent waw before ta marbuta
    if (
      v === 'aa' &&
      next &&
      next.base === '\u0648' &&
      getVowel(next.marks) === 'none' &&
      next2 &&
      (next2.base === '\u0629' || next2.base === '\u06C3')
    ) {
      out += cons + AA;
      i++;
      lastEmittedVowel = true;
      continue;
    }

    // Suppress hasanta before trailing hyphenated prefixes or keep crisp Bengali readability
    const piece = attachVowel(cons, v, long || hasMaddah, isEnd && isLastWord);
    out += piece + diphthong;
    lastEmittedVowel = v === 'i' || v === 'u' || v === 'aa' || long || Boolean(diphthong);
  }

  // Tidy repeated artifacts
  out = out
    .replace(/\u09CD\u09CD+/g, HASANTA)
    .replace(/\u09CD-/g, '-')
    .replace(/\u09CD$/g, '')
    .replace(/([ক-হ])াা+/g, '$1া')
    .replace(/আআ+/g, 'আ')
    .replace(/ইই+/g, 'ঈ')
    .replace(/উউ+/g, 'ঊ')
    .replace(/^\-+|\-+$/g, '');

  return { text: out, endsWithLongOrVowel: lastEmittedVowel };
}

/**
 * Convert verified vowelized Arabic verse text (Indo-Pak or Uthmani) into
 * natural Bengali pronunciation script (বাংলা উচ্চারণ).
 */
export function arabicToBengaliPronunciation(arabicText: string): string {
  const cleaned = cleanIndoPakArabic(arabicText);
  if (!cleaned) return '';

  const tokens = cleaned
    .split(/\s+/)
    .map((w) =>
      w.replace(/^[\u0615\u06D6-\u06ED\u06DE\u06E9]+|[\u0615\u06D6-\u06ED\u06DE\u06E9]+$/g, '')
    )
    .filter((w) => w.length > 0 && !/^[\u0615\u06D6-\u06ED\u06DE\u06E9]+$/.test(w));

  if (tokens.length === 0) return '';

  const out: string[] = [];
  let prevVowel = false;

  for (let idx = 0; idx < tokens.length; idx++) {
    const nextBare = normalizeBare(tokens[idx + 1] || '');
    const nextStartsWithWaslAl = nextBare.startsWith('ال');
    const { text, endsWithLongOrVowel } = translitWord(
      tokens[idx],
      prevVowel,
      idx === 0,
      idx === tokens.length - 1,
      nextStartsWithWaslAl
    );
    if (!text) continue;

    // Natural Bengali liaison for "বিসমি আল্লাহি" -> "বিসমিল্লাহি"
    if (out.length > 0 && /^ল্লাহ/.test(text) && prevVowel) {
      out[out.length - 1] = out[out.length - 1] + text;
    } else {
      out.push(text);
    }
    prevVowel = endsWithLongOrVowel;
  }

  const joined = out
    .join(' ')
    .replace(/বিসমিল্লাহি আর-/g, 'বিসমিল্লাহির ')
    .replace(/রাহমানি আর-রাহীম/g, 'রাহমানির রাহীম')
    .replace(/আর-রাহমানি আর-/g, 'আর-রাহমানির ')
    .replace(/রাব্বি আল-/g, 'রাব্বিল ')
    .replace(/রব্বি আন-/g, 'রব্বিন ')
    .replace(/রাব্বি আন-/g, 'রাব্বিন ')
    .replace(/মালিকি আন-/g, 'মালিকিন ')
    .replace(/মলিকি আন-/g, 'মলিকিন ')
    .replace(/ইলাহি আন-/g, 'ইলাহিন ')
    .replace(/কুলি আল-/g, 'কুলিল ')
    .replace(/হুওয়া ল্লাহু/g, 'হুওয়াল্লাহু')
    .replace(/আল্লাহু আস-/g, 'আল্লাহুস ')
    .replace(/আনি আল-/g, 'আনিল ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return joined ? `${joined}।` : '';
}

/**
 * Syllable-aware Latin transliteration → Bengali converter for Word-by-Word
 * glosses (e.g., "bis'mi" → "বিসমি", "al-rahmani" → "আর-রাহমানি", "al-rahimi" → "আর-রাহীমি").
 */
export function latinTranslitToBengali(latin: string): string {
  if (!latin) return '';
  const cleaned = latin.toLowerCase().trim().replace(/[`'’‘]/g, '');
  if (!cleaned) return '';

  const exact: Record<string, string> = {
    bismi: 'বিসমি',
    'bis-mi': 'বিসমি',
    allah: 'আল্লাহ',
    allahi: 'আল্লাহি',
    'al-lahi': 'আল্লাহি',
    allahu: 'আল্লাহু',
    'al-lahu': 'আল্লাহু',
    lillahi: 'লিল্লাহি',
    'al-rahmani': 'আর-রাহমানি',
    'ar-rahmani': 'আর-রাহমানি',
    'al-rahimi': 'আর-রাহীমি',
    'ar-rahimi': 'আর-রাহীমি',
    'al-alamina': 'আল-আলামীনা',
    'al-hamdu': 'আলহামদু',
    rabbi: 'রাব্বি',
    maliki: 'মালিকি',
    yawmi: 'ইয়াওমি',
    'al-dini': 'আদ-দীনি',
  };
  if (exact[cleaned]) return exact[cleaned];

  const convertPart = (part: string): string => {
    let out = '';
    let i = 0;
    const consMap: Record<string, string> = {
      b: 'ব', t: 'ত', j: 'জ', h: 'হ', d: 'দ', r: 'র', z: 'য', s: 'স',
      f: 'ফ', q: 'ক', k: 'ক', l: 'ল', m: 'ম', n: 'ন', w: 'ও', y: 'ইয়',
      p: 'প', g: 'গ', c: 'স', v: 'ভ',
    };
    const digraphs: Record<string, string> = {
      sh: 'শ', kh: 'খ', gh: 'গ', th: 'ছ', dh: 'য', zh: 'য', ch: 'চ', ph: 'ফ',
    };
    const readVowel = (): { kind: 'a' | 'aa' | 'i' | 'ii' | 'u' | 'uu' | 'e' | 'o' | null; len: number } => {
      const two = part.slice(i, i + 2);
      if (two === 'aa') return { kind: 'aa', len: 2 };
      if (two === 'ee' || two === 'ii') return { kind: 'ii', len: 2 };
      if (two === 'oo' || two === 'uu') return { kind: 'uu', len: 2 };
      const one = part[i];
      if (one === 'a') return { kind: 'a', len: 1 };
      if (one === 'i') return { kind: 'i', len: 1 };
      if (one === 'u') return { kind: 'u', len: 1 };
      if (one === 'e') return { kind: 'e', len: 1 };
      if (one === 'o') return { kind: 'o', len: 1 };
      return { kind: null, len: 0 };
    };
    const attach = (c: string, v: ReturnType<typeof readVowel>['kind']): string => {
      if (!v) return c;
      if (v === 'aa' || v === 'a') return c === 'ও' ? 'ওয়া' : c === 'ইয়' ? 'ইয়া' : v === 'aa' ? c + AA : c;
      if (v === 'i') return c + I;
      if (v === 'ii') return c + II;
      if (v === 'u') return c + U;
      if (v === 'uu') return c + UU;
      if (v === 'e') return c + '\u09C7';
      if (v === 'o') return c + '\u09CB';
      return c;
    };
    const indep = (v: ReturnType<typeof readVowel>['kind']): string => {
      if (v === 'aa' || v === 'a') return 'আ';
      if (v === 'i') return 'ই';
      if (v === 'ii') return 'ঈ';
      if (v === 'u') return 'উ';
      if (v === 'uu') return 'ঊ';
      if (v === 'e') return 'এ';
      if (v === 'o') return 'ও';
      return '';
    };

    while (i < part.length) {
      const two = part.slice(i, i + 2);
      let c = '';
      if (digraphs[two]) {
        c = digraphs[two];
        i += 2;
      } else if (consMap[part[i]]) {
        c = consMap[part[i]];
        i += 1;
      } else {
        const vw = readVowel();
        if (vw.kind) {
          out += indep(vw.kind);
          i += vw.len;
        } else {
          i += 1;
        }
        continue;
      }
      const vw = readVowel();
      if (vw.kind) {
        out += attach(c, vw.kind);
        i += vw.len;
      } else {
        out += i < part.length ? c + HASANTA : c;
      }
    }
    return out.replace(/\u09CD$/g, '');
  };

  return cleaned
    .split('-')
    .filter(Boolean)
    .map(convertPart)
    .join('-');
}

/**
 * Resolve display Bengali pronunciation for an Ayah:
 * 1. Scholar-imported Bengali JSON map (`bnTranslitMap[verseKey]`) always wins.
 * 2. Otherwise deterministically transliterate the verified Arabic verse text.
 */
export function getBengaliPronunciation(
  verseKey: string,
  arabicText: string,
  bnTranslitMap: Record<string, string>
): { text: string; isCustomVerified: boolean } {
  const custom = bnTranslitMap[verseKey];
  if (custom && custom.trim()) {
    return { text: custom.trim(), isCustomVerified: true };
  }
  return {
    text: arabicToBengaliPronunciation(arabicText),
    isCustomVerified: false,
  };
}
