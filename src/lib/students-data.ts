// Reads and writes run in the browser as the signed-in staff member.
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

import {
  cleanSearchTerm,
  parseSheetRows,
  toSheetRows,
  type ImportResult,
  type SchoolRow,
  type StudentInput,
  type StudentRow,
} from "./students";

export const PAGE_SIZE = 25;

function applySearch<T extends { or: (filter: string) => T; ilike: (column: string, pattern: string) => T }>(
  query: T,
  term: string,
): T {
  const clean = cleanSearchTerm(term);
  if (clean === "") return query;
  if (/^\d+$/.test(clean)) return query.or(`gr_no.eq.${clean},full_name.ilike.%${clean}%`);
  return query.ilike("full_name", `%${clean}%`);
}

export async function listStudents(term: string, page: number): Promise<{ rows: StudentRow[]; total: number }> {
  const from = (Math.max(1, page) - 1) * PAGE_SIZE;
  const query = applySearch(supabase.from("students").select("*", { count: "exact" }), term);
  const { data, error, count } = await query.order("gr_no", { ascending: true }).range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return { rows: data, total: count ?? data.length };
}

export async function findStudents(term: string): Promise<StudentRow[]> {
  if (cleanSearchTerm(term) === "") return [];
  const query = applySearch(supabase.from("students").select("*"), term);
  const { data, error } = await query.order("gr_no", { ascending: true }).limit(10);
  if (error) throw new Error(error.message);
  return data;
}

export type Summary = { total: number; boys: number; girls: number; left: number };

/** Total, boys and girls count students still on the roll; left counts those with a leaving date. */
export async function getSummary(): Promise<Summary> {
  const head = () => supabase.from("students").select("id", { count: "exact", head: true });
  const [total, boys, girls, left] = await Promise.all([
    head().is("leaving_date", null),
    head().is("leaving_date", null).eq("gender", "male"),
    head().is("leaving_date", null).eq("gender", "female"),
    head().not("leaving_date", "is", null),
  ]);
  for (const result of [total, boys, girls, left]) {
    if (result.error) throw new Error(result.error.message);
  }
  return { total: total.count ?? 0, boys: boys.count ?? 0, girls: girls.count ?? 0, left: left.count ?? 0 };
}

export class DuplicateGrError extends Error {}

const PHOTO_BUCKET = "student-photos";

export type PhotoChange = { kind: "keep" } | { kind: "set"; blob: Blob } | { kind: "remove" };

export async function saveStudent(
  input: StudentInput,
  id: string | null,
  photo: PhotoChange = { kind: "keep" },
  oldPhotoPath = "",
): Promise<void> {
  const photos = supabase.storage.from(PHOTO_BUCKET);
  let newPath = "";
  if (photo.kind === "set") {
    newPath = `${crypto.randomUUID()}.jpg`;
    const uploaded = await photos.upload(newPath, photo.blob, { contentType: "image/jpeg" });
    if (uploaded.error) throw new Error(uploaded.error.message);
  }
  const payload = photo.kind === "keep" ? input : { ...input, photo_path: newPath };
  const { error } = id
    ? await supabase.from("students").update(payload).eq("id", id)
    : await supabase.from("students").insert(payload);
  if (error) {
    if (newPath !== "") await photos.remove([newPath]);
    if (error.code === "23505") throw new DuplicateGrError("हा रजिस्टर क्रमांक आधीच नोंदलेला आहे.");
    throw new Error(error.message);
  }
  if (photo.kind !== "keep" && oldPhotoPath !== "") await photos.remove([oldPhotoPath]);
}

export async function deleteStudent(student: Pick<StudentRow, "id" | "photo_path">): Promise<void> {
  const { error } = await supabase.from("students").delete().eq("id", student.id);
  if (error) throw new Error(error.message);
  if (student.photo_path !== "") await supabase.storage.from(PHOTO_BUCKET).remove([student.photo_path]);
}

/** Loads a saved student photo as an image the page and the printed sheet can both show. */
export async function getStudentPhoto(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(path);
  if (error) throw new Error(error.message);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("photo read failed"));
    reader.readAsDataURL(data);
  });
}

export type CertificateRecord = Omit<
  Database["public"]["Tables"]["issued_certificates"]["Row"],
  "id" | "created_at"
>;

/** Keeps the details printed on a certificate so its QR code can be checked later. */
export async function issueCertificate(id: string, record: CertificateRecord): Promise<void> {
  const { error } = await supabase.from("issued_certificates").insert({ id, ...record });
  if (error && error.code !== "23505") throw new Error(error.message);
}

export type VerifiedCertificate = Omit<CertificateRecord, "student_id">;

/** Open to everyone: looks up one certificate by the secret code in its QR code. */
export async function verifyCertificate(token: string): Promise<VerifiedCertificate | null> {
  const { data, error } = await supabase.rpc("verify_certificate", { p_token: token });
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
}

async function allStudents(): Promise<StudentRow[]> {
  const all: StudentRow[] = [];
  let lastGr = 0;
  for (;;) {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .gt("gr_no", lastGr)
      .order("gr_no", { ascending: true })
      .limit(500);
    if (error) throw new Error(error.message);
    all.push(...data);
    const last = data.at(-1);
    if (!last) return all;
    lastGr = last.gr_no;
  }
}

export async function exportStudentsToExcel(): Promise<{ blob: Blob; count: number }> {
  const students = await allStudents();
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const rows = toSheetRows(students).map((row, index) =>
    row.map((value) => (index === 0 ? { value, fontWeight: "bold" as const } : { value })),
  );
  const blob = await writeExcelFile(rows).toBlob();
  return { blob, count: students.length };
}

/** The file was read, but the database refused part of it; `saved` rows went in before that. */
export class ImportSaveError extends Error {
  constructor(
    message: string,
    readonly saved: number,
  ) {
    super(message);
  }
}

export type ImportOutcome = ImportResult & { saved: number };

/** Saves every readable row; a register number that already exists is updated, not refused. */
export async function importStudentsFromExcel(file: File): Promise<ImportOutcome> {
  const { readSheet } = await import("read-excel-file/browser");
  const rows = (await readSheet(file)) as unknown[][];
  const result = parseSheetRows(rows);
  let saved = 0;
  for (let start = 0; start < result.records.length; start += 100) {
    const chunk = result.records.slice(start, start + 100);
    const { data, error } = await supabase.from("students").upsert(chunk, { onConflict: "gr_no" }).select("gr_no");
    if (error) throw new ImportSaveError(error.message, saved);
    saved += data.length;
  }
  return { ...result, saved };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type SchoolInput = Omit<SchoolRow, "id" | "updated_at">;

export const EMPTY_SCHOOL: SchoolInput = {
  trust_name: "",
  logo_data: "",
  name: "",
  address: "",
  taluka: "",
  district: "",
  udise_no: "",
  recognition_no: "",
  established_year: "1954",
  board: "",
  medium: "",
  phone: "",
  email: "",
};

export async function getSchool(): Promise<SchoolInput> {
  const { data, error } = await supabase.from("school_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return EMPTY_SCHOOL;
  const { id: _id, updated_at: _updated, ...school } = data;
  return school;
}

export async function saveSchool(input: SchoolInput): Promise<void> {
  const { error } = await supabase.from("school_settings").upsert({ id: 1, ...input }, { onConflict: "id" });
  if (error) throw new Error(error.message);
}
