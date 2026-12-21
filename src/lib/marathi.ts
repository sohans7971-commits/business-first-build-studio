const DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

const WORDS = [
  "शून्य", "एक", "दोन", "तीन", "चार", "पाच", "सहा", "सात", "आठ", "नऊ",
  "दहा", "अकरा", "बारा", "तेरा", "चौदा", "पंधरा", "सोळा", "सतरा", "अठरा", "एकोणीस",
  "वीस", "एकवीस", "बावीस", "तेवीस", "चोवीस", "पंचवीस", "सव्वीस", "सत्तावीस", "अठ्ठावीस", "एकोणतीस",
  "तीस", "एकतीस", "बत्तीस", "तेहतीस", "चौतीस", "पस्तीस", "छत्तीस", "सदतीस", "अडतीस", "एकोणचाळीस",
  "चाळीस", "एकेचाळीस", "बेचाळीस", "त्रेचाळीस", "चव्वेचाळीस", "पंचेचाळीस", "सेहेचाळीस", "सत्तेचाळीस", "अठ्ठेचाळीस", "एकोणपन्नास",
  "पन्नास", "एक्कावन्न", "बावन्न", "त्रेपन्न", "चोपन्न", "पंचावन्न", "छप्पन्न", "सत्तावन्न", "अठ्ठावन्न", "एकोणसाठ",
  "साठ", "एकसष्ट", "बासष्ट", "त्रेसष्ट", "चौसष्ट", "पासष्ट", "सहासष्ट", "सदुसष्ट", "अडुसष्ट", "एकोणसत्तर",
  "सत्तर", "एकाहत्तर", "बाहत्तर", "त्र्याहत्तर", "चौऱ्याहत्तर", "पंच्याहत्तर", "शहात्तर", "सत्त्याहत्तर", "अठ्ठ्याहत्तर", "एकोणऐंशी",
  "ऐंशी", "एक्याऐंशी", "ब्याऐंशी", "त्र्याऐंशी", "चौऱ्याऐंशी", "पंच्याऐंशी", "शहाऐंशी", "सत्त्याऐंशी", "अठ्ठ्याऐंशी", "एकोणनव्वद",
  "नव्वद", "एक्याण्णव", "ब्याण्णव", "त्र्याण्णव", "चौऱ्याण्णव", "पंच्याण्णव", "शहाण्णव", "सत्त्याण्णव", "अठ्ठ्याण्णव", "नव्याण्णव",
];

const MONTHS = [
  "जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून",
  "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर",
];

export function toMarathiDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => DIGITS[Number(d)] ?? d);
}

/** Turns Devanagari digits (०-९) into English digits (0-9); everything else stays as it is. */
export function toEnglishDigits(value: string | number): string {
  return String(value).replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d)));
}

function words(n: number): string {
  return WORDS[n] ?? String(n);
}

function yearWords(year: number): string {
  const rest = year % 100;
  const tail = rest === 0 ? "" : ` ${words(rest)}`;
  if (year >= 2000 && year < 2100) return `दोन हजार${tail}`;
  if (year >= 1100 && year < 2000) return `${words(Math.floor(year / 100))}शे${tail}`;
  return String(year);
}

export function parseIsoDate(iso: string | null): { y: number; m: number; d: number } | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

/** 2010-06-05 -> 05/06/2010 */
export function formatDate(iso: string | null): string {
  const date = parseIsoDate(iso);
  if (!date) return "";
  const dd = String(date.d).padStart(2, "0");
  const mm = String(date.m).padStart(2, "0");
  return `${dd}/${mm}/${date.y}`;
}

/** 2010-06-05 -> पाच जून दोन हजार दहा */
export function dateInWords(iso: string | null): string {
  const date = parseIsoDate(iso);
  if (!date) return "";
  return `${words(date.d)} ${MONTHS[date.m - 1] ?? ""} ${yearWords(date.y)}`;
}

/** The school year runs from June to May. */
export function academicYear(today: Date): string {
  const start = today.getMonth() >= 5 ? today.getFullYear() : today.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function todayIso(today: Date): string {
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${mm}-${dd}`;
}
