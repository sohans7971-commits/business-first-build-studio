import { describe, expect, it } from "vitest";

import { academicYear, dateInWords, formatDateMr } from "@/lib/marathi";
import { emptyForm, formToInput, parseSheetRows, rowToForm, toSheetRows, type StudentRow } from "@/lib/students";

describe("date of birth in figures and words", () => {
  it("writes the date in Marathi figures", () => {
    expect(formatDateMr("2010-06-05")).toBe("०५/०६/२०१०");
  });
  it("writes the date in Marathi words", () => {
    expect(dateInWords("2010-06-05")).toBe("पाच जून दोन हजार दहा");
    expect(dateInWords("1999-01-26")).toBe("सव्वीस जानेवारी एकोणीसशे नव्याण्णव");
  });
});

describe("academic year", () => {
  it("runs from June to May", () => {
    expect(academicYear(new Date(2026, 11, 20))).toBe("२०२६-२७");
    expect(academicYear(new Date(2027, 3, 1))).toBe("२०२६-२७");
    expect(academicYear(new Date(2027, 5, 1))).toBe("२०२७-२८");
  });
});

describe("student record rules", () => {
  it("needs a GR number and a name, and a 12 digit Aadhaar number when given", () => {
    const form = { ...emptyForm(), gr_no: "१२", full_name: "राहुल सुरेश पाटील" };
    expect(formToInput(form).ok).toBe(true);
    expect(formToInput({ ...form, gr_no: "" }).ok).toBe(false);
    expect(formToInput({ ...form, full_name: " " }).ok).toBe(false);
    expect(formToInput({ ...form, aadhaar_no: "1234" }).ok).toBe(false);
    expect(formToInput({ ...form, aadhaar_no: "1234 5678 9012" }).ok).toBe(true);
  });
});

describe("Excel backup", () => {
  it("brings back the same records it exported", () => {
    const form = {
      ...emptyForm(),
      gr_no: "7",
      full_name: "सीमा रमेश जाधव",
      gender: "female",
      dob: "2012-03-09",
      leaving_date: "2025-04-30",
      remarks: "चांगली",
    };
    const saved = formToInput(form);
    if (!saved.ok) throw new Error(saved.error);
    const row: StudentRow = { ...saved.input, id: "x", created_at: "", updated_at: "" };
    const result = parseSheetRows(toSheetRows([row]));
    expect(result.skippedRows).toEqual([]);
    expect(result.records).toEqual([saved.input]);
    expect(rowToForm(row).dob).toBe("2012-03-09");
  });
  it("skips rows without a GR number and reports missing columns", () => {
    const sheet = toSheetRows([]);
    const header = sheet[0] ?? [];
    const bad = header.map((label) => (label === "विद्यार्थ्याचे पूर्ण नाव" ? "नाव आहे" : ""));
    expect(parseSheetRows([header, bad]).skippedRows).toEqual([2]);
    expect(parseSheetRows([["काहीतरी"]]).missingHeaders.length).toBe(2);
  });
});
