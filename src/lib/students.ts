import type { Database } from "@/integrations/supabase/types";

import { toEnglishDigits } from "./marathi";

export type StudentRow = Database["public"]["Tables"]["students"]["Row"];
// The photo is saved separately, so an Excel import never touches it.
export type StudentInput = Omit<StudentRow, "id" | "created_at" | "updated_at" | "photo_path">;
export type FieldKey = keyof StudentInput;
export type StudentForm = Record<FieldKey, string>;
export type SchoolRow = Database["public"]["Tables"]["school_settings"]["Row"];

type FieldKind = "text" | "number" | "date" | "gender" | "long" | "class" | "reason";

export const CLASS_OPTIONS = ["१ ली", "२ री", "३ री", "४ थी", "५ वी", "६ वी", "७ वी", "८ वी"];
export const PROGRESS_OPTIONS = ["उत्तम", "चांगली", "समाधानकारक"];
export const CONDUCT_OPTIONS = ["उत्तम", "चांगली"];
export const LEAVING_REASONS = ["पुढील शिक्षणासाठी", "पालकांच्या विनंती अर्जावरुन दाखला दिला."];
export const OTHER_REASON = "इतर कारण";

/** Which dropdown entry a stored leaving reason belongs to; anything hand-written counts as "other". */
export function reasonChoice(value: string): string {
  const text = value.trim();
  if (text === "") return "";
  return LEAVING_REASONS.includes(text) ? text : OTHER_REASON;
}

/** The hand-written part of an "other" leaving reason. */
export function otherReasonText(value: string): string {
  return reasonChoice(value) === OTHER_REASON && value.trim() !== OTHER_REASON ? value : "";
}

/** Turns a class written as 5, ५ or ५ वी into the dropdown entry; other text is kept as it is. */
export function normalizeClass(value: string): string {
  const match = /^([1-8])\s*(ली|री|थी|वी)?$/.exec(toEnglishDigits(value).trim());
  const digit = match?.[1];
  return digit ? (CLASS_OPTIONS[Number(digit) - 1] ?? value.trim()) : value.trim();
}

/** The address a certificate's QR code opens. */
export function verifyLink(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, "")}/verify/${token}`;
}

export function isCertificateToken(token: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
}

export const FIELDS: { key: FieldKey; label: string; kind: FieldKind }[] = [
  { key: "gr_no", label: "रजिस्टर क्रमांक", kind: "number" },
  { key: "student_id", label: "स्टुडंट आयडी / पेन आयडी", kind: "text" },
  { key: "aadhaar_no", label: "आधार क्रमांक", kind: "text" },
  { key: "apaar_id", label: "अपार आयडी (APAAR ID)", kind: "text" },
  { key: "full_name", label: "विद्यार्थ्याचे पूर्ण नाव", kind: "text" },
  { key: "mother_name", label: "आईचे नाव", kind: "text" },
  { key: "gender", label: "लिंग", kind: "gender" },
  { key: "religion", label: "धर्म", kind: "text" },
  { key: "caste", label: "जात", kind: "text" },
  { key: "mother_tongue", label: "मातृभाषा", kind: "text" },
  { key: "birth_place", label: "जन्मस्थळ", kind: "text" },
  { key: "dob", label: "जन्मतारीख (अंकी)", kind: "date" },
  { key: "dob_words", label: "जन्मतारीख (अक्षरी)", kind: "text" },
  { key: "previous_school", label: "पूर्वीची शाळा", kind: "text" },
  { key: "previous_class", label: "पूर्वीची इयत्ता", kind: "class" },
  { key: "admission_date", label: "प्रवेश दिनांक", kind: "date" },
  { key: "admitted_class", label: "प्रवेश घेतलेली इयत्ता", kind: "class" },
  { key: "current_class", label: "सध्याची इयत्ता", kind: "class" },
  { key: "leaving_date", label: "शाळा सोडल्याचा दिनांक", kind: "date" },
  { key: "leaving_class", label: "सोडतानाची इयत्ता", kind: "class" },
  { key: "leaving_reason", label: "शाळा सोडण्याचे कारण", kind: "reason" },
  { key: "remarks", label: "शेरा", kind: "long" },
];

export const GENDER_LABELS: Record<string, string> = {
  male: "मुलगा",
  female: "मुलगी",
  other: "इतर",
};

const DATE_KEYS: FieldKey[] = ["dob", "admission_date", "leaving_date"];

export function emptyForm(): StudentForm {
  const form = {} as StudentForm;
  for (const field of FIELDS) form[field.key] = field.key === "gender" ? "male" : "";
  return form;
}

export function rowToForm(row: StudentRow): StudentForm {
  const form = emptyForm();
  for (const field of FIELDS) {
    const value = row[field.key];
    form[field.key] = value === null ? "" : String(value);
  }
  return form;
}

export type FormResult = { ok: true; input: StudentInput } | { ok: false; error: string };

/** Checks a filled form and turns it into a record ready to save. */
export function formToInput(form: StudentForm): FormResult {
  const grText = toEnglishDigits(form.gr_no.trim());
  if (!/^\d+$/.test(grText) || Number(grText) < 1) {
    return { ok: false, error: "रजिस्टर क्रमांक अंकात भरा." };
  }
  if (form.full_name.trim() === "") {
    return { ok: false, error: "विद्यार्थ्याचे पूर्ण नाव भरा." };
  }
  const aadhaar = toEnglishDigits(form.aadhaar_no).replace(/\s+/g, "");
  if (aadhaar !== "" && !/^\d{12}$/.test(aadhaar)) {
    return { ok: false, error: "आधार क्रमांक १२ अंकी असावा." };
  }
  const apaar = toEnglishDigits(form.apaar_id).replace(/\s+/g, "");
  if (apaar !== "" && !/^\d{12}$/.test(apaar)) {
    return { ok: false, error: "अपार आयडी १२ अंकी असावा." };
  }
  const gender = form.gender in GENDER_LABELS ? form.gender : "male";
  const text = (key: FieldKey): string => form[key].trim();
  const date = (key: FieldKey): string | null => (form[key].trim() === "" ? null : form[key].trim());
  return {
    ok: true,
    input: {
      gr_no: Number(grText),
      student_id: text("student_id"),
      aadhaar_no: aadhaar,
      apaar_id: apaar,
      full_name: text("full_name"),
      mother_name: text("mother_name"),
      gender,
      religion: text("religion"),
      caste: text("caste"),
      mother_tongue: text("mother_tongue"),
      birth_place: text("birth_place"),
      dob: date("dob"),
      dob_words: text("dob_words"),
      previous_school: text("previous_school"),
      previous_class: text("previous_class"),
      admission_date: date("admission_date"),
      admitted_class: text("admitted_class"),
      current_class: text("current_class"),
      leaving_date: date("leaving_date"),
      leaving_class: text("leaving_class"),
      leaving_reason: text("leaving_reason"),
      remarks: text("remarks"),
    },
  };
}

function isoToDmy(iso: string | null): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : "";
}

/** One sheet: a header row of Marathi labels, then one row per student. */
export function toSheetRows(students: StudentRow[]): (string | number)[][] {
  const header = FIELDS.map((field) => field.label);
  const body = students.map((student) =>
    FIELDS.map((field): string | number => {
      const value = student[field.key];
      if (field.key === "gr_no") return Number(value);
      if (field.kind === "date") return isoToDmy(value === null ? null : String(value));
      if (field.kind === "gender") return GENDER_LABELS[String(value)] ?? "";
      return value === null ? "" : String(value);
    }),
  );
  return [header, ...body];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function utcIso(date: Date): string | null {
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Excel counts days from 30 December 1899. */
function serialToIso(serial: number): string | null {
  if (serial < 1 || serial > 100_000) return null;
  return utcIso(new Date(Math.round((serial - 25569) * 86_400_000)));
}

/** Accepts an Excel date or date serial number, dd/mm/yyyy, dd-mm-yyyy or yyyy-mm-dd. */
export function cellToIsoDate(cell: unknown): string | null {
  if (cell instanceof Date) return utcIso(cell);
  if (typeof cell === "number") return serialToIso(cell);
  if (cell === null || cell === undefined) return null;
  const text = toEnglishDigits(String(cell)).trim();
  if (/^\d{4,5}(\.\d+)?$/.test(text)) return serialToIso(Number(text));
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(text);
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  const parts = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : null;
  if (!parts) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

function cellToGender(cell: unknown): string {
  const text = String(cell ?? "").trim().toLowerCase();
  if (["मुलगी", "स्त्री", "female", "girl", "f"].includes(text)) return "female";
  if (["इतर", "other", "o"].includes(text)) return "other";
  return "male";
}

/** Column headings an Excel file may use for each field, besides the app's own label. */
const HEADER_ALIASES: Record<FieldKey, string[]> = {
  gr_no: ["जनरल रजिस्टर क्रमांक", "रजि. क्र.", "रजिस्टर नंबर", "जनरल रजिस्टर नंबर", "GR No", "GR Number", "General Register No", "Register No"],
  student_id: ["स्टुडंट आयडी", "पेन आयडी", "स्टुडंट आयडी (सरल आयडी)", "सरल आयडी", "PEN ID", "PEN", "PEN No", "Student ID", "Saral ID"],
  aadhaar_no: ["आधार नंबर", "आधार", "Aadhaar No", "Aadhar No", "Aadhaar Number", "Aadhar Number", "Aadhaar", "Aadhar", "UID"],
  apaar_id: ["अपार आयडी", "APAAR ID", "APAAR", "Apaar No"],
  full_name: ["विद्यार्थ्याचे नाव", "पूर्ण नाव", "नाव", "Student Name", "Full Name", "Name"],
  mother_name: ["Mother Name", "Mother's Name", "Mothers Name"],
  gender: ["Gender", "Sex"],
  religion: ["Religion"],
  caste: ["Caste"],
  mother_tongue: ["Mother Tongue"],
  birth_place: ["जन्म ठिकाण", "Place of Birth", "Birth Place"],
  dob: ["जन्मतारीख", "जन्म दिनांक", "जन्म तारीख", "DOB", "Date of Birth"],
  dob_words: ["जन्मतारीख अक्षरी", "DOB in words"],
  previous_school: ["Previous School"],
  previous_class: ["Previous Class"],
  admission_date: ["प्रवेश तारीख", "Admission Date", "Date of Admission"],
  admitted_class: ["प्रवेश इयत्ता", "Admitted Class", "Admission Class"],
  current_class: ["इयत्ता", "Current Class", "Class", "Std", "Standard"],
  leaving_date: ["शाळा सोडल्याची तारीख", "Leaving Date", "Date of Leaving"],
  leaving_class: ["Leaving Class"],
  leaving_reason: ["Reason for Leaving", "Leaving Reason", "Reason"],
  remarks: ["Remarks", "Remark"],
};

/** Headings compare without spaces, punctuation, letter case or digit script. */
function plainKey(text: unknown): string {
  return toEnglishDigits(String(text ?? ""))
    .toLowerCase()
    .replace(/[\s.,:;/\\\-_()'"’—]+/g, "");
}

const HEADER_LOOKUP = new Map<string, FieldKey>(
  FIELDS.flatMap((field) =>
    [field.label, ...HEADER_ALIASES[field.key]].map((name): [string, FieldKey] => [plainKey(name), field.key]),
  ),
);

function matchColumns(row: unknown[]): Map<FieldKey, number> {
  const columns = new Map<FieldKey, number>();
  row.forEach((cell, index) => {
    const key = HEADER_LOOKUP.get(plainKey(cell));
    if (key && !columns.has(key)) columns.set(key, index);
  });
  return columns;
}

const NOT_AVAILABLE = new Set(["", "उपलब्धनाही", "नाही", "लागूनाही", "na", "nil", "null", "none", "notavailable"]);

/** A cell as clean text; a number Excel stored (even one it shows as 1.23E+11) keeps every digit. */
function cellToText(cell: unknown): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "number") return Number.isInteger(cell) ? cell.toFixed(0) : String(cell);
  return String(cell).trim();
}

type IdCell = { value: string; unreadable: boolean };

/** An ID number as a clean string; "उपलब्ध नाही" and the like count as blank. */
function cellToId(cell: unknown, twelveDigits: boolean): IdCell {
  const text = toEnglishDigits(cellToText(cell));
  if (NOT_AVAILABLE.has(plainKey(text))) return { value: "", unreadable: false };
  // Text such as "1.23457E+11" has already lost its last digits, so it cannot be trusted.
  if (/^\d(\.\d+)?e\+?\d+$/i.test(text)) return { value: "", unreadable: true };
  if (!twelveDigits) return { value: text, unreadable: false };
  const digits = text.replace(/[\s-]/g, "");
  return /^\d{12}$/.test(digits) ? { value: digits, unreadable: false } : { value: "", unreadable: true };
}

export type ImportResult = {
  records: StudentInput[];
  /** Sheet rows left out because they have no register number or no name. */
  skippedRows: number[];
  /** Sheet rows saved with an unreadable ID or date left blank. */
  checkRows: number[];
  missingHeaders: string[];
};

/**
 * Reads sheet rows into records. The heading row may sit below a title and may use other
 * names for the columns; only rows without a register number or name are skipped.
 */
export function parseSheetRows(rows: unknown[][]): ImportResult {
  const required: FieldKey[] = ["gr_no", "full_name"];
  let headerIndex = rows.slice(0, 15).findIndex((row) => {
    const found = matchColumns(row);
    return required.every((key) => found.has(key));
  });
  const columns = matchColumns(rows[Math.max(headerIndex, 0)] ?? []);
  const missingHeaders = required
    .filter((key) => !columns.has(key))
    .map((key) => FIELDS.find((field) => field.key === key)?.label ?? key);
  if (missingHeaders.length > 0) return { records: [], skippedRows: [], checkRows: [], missingHeaders };
  headerIndex = Math.max(headerIndex, 0);

  const byGr = new Map<number, StudentInput>();
  const skippedRows: number[] = [];
  const checkRows: number[] = [];
  rows.slice(headerIndex + 1).forEach((row, offset) => {
    const rowNumber = headerIndex + offset + 2;
    const cell = (key: FieldKey): unknown => {
      const index = columns.get(key);
      return index === undefined ? undefined : row[index];
    };
    if (row.every((value) => cellToText(value) === "")) return;
    let unreadable = false;
    const form = emptyForm();
    for (const field of FIELDS) {
      const value = cell(field.key);
      if (DATE_KEYS.includes(field.key)) {
        const iso = cellToIsoDate(value);
        if (iso === null && !NOT_AVAILABLE.has(plainKey(cellToText(value)))) unreadable = true;
        form[field.key] = iso ?? "";
      } else if (field.key === "gr_no") form[field.key] = cellToText(value).replace(/\.0+$/, "");
      else if (field.key === "aadhaar_no" || field.key === "apaar_id" || field.key === "student_id") {
        const id = cellToId(value, field.key !== "student_id");
        if (id.unreadable) unreadable = true;
        form[field.key] = id.value;
      } else if (field.key === "gender") form[field.key] = cellToGender(value);
      else if (field.kind === "class") form[field.key] = normalizeClass(cellToText(value));
      else form[field.key] = cellToText(value);
    }
    const result = formToInput(form);
    if (!result.ok) {
      skippedRows.push(rowNumber);
      return;
    }
    byGr.set(result.input.gr_no, result.input);
    if (unreadable) checkRows.push(rowNumber);
  });
  return { records: [...byGr.values()], skippedRows, checkRows, missingHeaders: [] };
}

/** Removes characters that would change the meaning of a search filter. */
export function cleanSearchTerm(term: string): string {
  return toEnglishDigits(term).replace(/[,()%*\\"]/g, " ").trim();
}
