import { describe, expect, it } from "vitest";

import { academicYear, dateInWords, formatDate, toEnglishDigits } from "@/lib/marathi";
import {
  OTHER_REASON,
  emptyForm,
  formToInput,
  isCertificateToken,
  normalizeClass,
  otherReasonText,
  parseSheetRows,
  reasonChoice,
  rowToForm,
  toSheetRows,
  verifyLink,
  type StudentRow,
} from "@/lib/students";

describe("date of birth in figures and words", () => {
  it("writes the date in English figures", () => {
    expect(formatDate("2010-06-05")).toBe("05/06/2010");
    expect(toEnglishDigits("०५/०६/२०१० — यु-डायस २७२५०१")).toBe("05/06/2010 — यु-डायस 272501");
  });
  it("writes the date in Marathi words", () => {
    expect(dateInWords("2010-06-05")).toBe("पाच जून दोन हजार दहा");
    expect(dateInWords("1999-01-26")).toBe("सव्वीस जानेवारी एकोणीसशे नव्याण्णव");
  });
});

describe("academic year", () => {
  it("runs from June to May", () => {
    expect(academicYear(new Date(2026, 11, 20))).toBe("2026-27");
    expect(academicYear(new Date(2027, 3, 1))).toBe("2026-27");
    expect(academicYear(new Date(2027, 5, 1))).toBe("2027-28");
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
  it("needs a 12 digit APAAR ID when given", () => {
    const form = { ...emptyForm(), gr_no: "12", full_name: "राहुल सुरेश पाटील" };
    expect(formToInput({ ...form, apaar_id: "12345" }).ok).toBe(false);
    expect(formToInput({ ...form, apaar_id: "१२३४ ५६७८ ९०१२" }).ok).toBe(true);
  });
  it("keeps a hand-written leaving reason under 'other'", () => {
    expect(reasonChoice("")).toBe("");
    expect(reasonChoice("पुढील शिक्षणासाठी")).toBe("पुढील शिक्षणासाठी");
    expect(reasonChoice("पालकांच्या विनंती अर्जावरुन दाखला दिला.")).toBe("पालकांच्या विनंती अर्जावरुन दाखला दिला.");
    expect(reasonChoice("आजारपणामुळे")).toBe(OTHER_REASON);
    expect(otherReasonText("आजारपणामुळे")).toBe("आजारपणामुळे");
    expect(otherReasonText(OTHER_REASON)).toBe("");
  });
  it("reads classes 1 to 8 from Excel into the dropdown entries", () => {
    expect(normalizeClass("5")).toBe("५ वी");
    expect(normalizeClass("१")).toBe("१ ली");
    expect(normalizeClass("४ थी")).toBe("४ थी");
    expect(normalizeClass("बालवाडी")).toBe("बालवाडी");
  });
});

describe("certificate QR code", () => {
  it("opens the check page for that certificate", () => {
    const token = "3f2b6c1e-8a4d-4e7b-9c21-5d6f7a8b9c0d";
    expect(verifyLink("https://school.example/", token)).toBe(`https://school.example/verify/${token}`);
    expect(isCertificateToken(token)).toBe(true);
    expect(isCertificateToken("abc")).toBe(false);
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
    const row: StudentRow = { ...saved.input, id: "x", created_at: "", updated_at: "", photo_path: "" };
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
  it("accepts other column headings, also below a title row", () => {
    const result = parseSheetRows([
      ["विद्यार्थी यादी"],
      ["GR No", "PEN ID", "Student Name"],
      [5, "PEN123", "राहुल सुरेश पाटील"],
    ]);
    expect(result.missingHeaders).toEqual([]);
    expect(result.records[0]?.gr_no).toBe(5);
    expect(result.records[0]?.student_id).toBe("PEN123");
    for (const heading of ["स्टुडंट आयडी", "स्टुडंट आयडी / पेन आयडी", "पेन आयडी"]) {
      const alt = parseSheetRows([["रजिस्टर क्रमांक", heading, "विद्यार्थ्याचे पूर्ण नाव"], [6, "X1", "नाव"]]);
      expect(alt.records[0]?.student_id).toBe("X1");
    }
  });
  it("keeps long ID numbers whole and reads Excel serial dates", () => {
    const result = parseSheetRows([
      ["रजिस्टर क्रमांक", "विद्यार्थ्याचे पूर्ण नाव", "आधार क्रमांक", "अपार आयडी", "जन्मतारीख", "प्रवेश दिनांक"],
      [8, "सीमा रमेश जाधव", 123456789012, 1.23456789012e11, 40334, "15/06/2016"],
    ]);
    expect(result.records[0]).toMatchObject({
      aadhaar_no: "123456789012",
      apaar_id: "123456789012",
      dob: "2010-06-05",
      admission_date: "2016-06-15",
    });
    expect(result.checkRows).toEqual([]);
  });
  it("keeps a row whose ID is blank, 'उपलब्ध नाही' or unreadable", () => {
    const result = parseSheetRows([
      ["रजिस्टर क्रमांक", "विद्यार्थ्याचे पूर्ण नाव", "आधार क्रमांक", "अपार आयडी", "जन्मतारीख"],
      [1, "अ", "उपलब्ध नाही", "", "उपलब्ध नाही"],
      [2, "ब", "1.23457E+11", null, null],
      [3, "क", "12345", "NA", "-"],
    ]);
    expect(result.records.map((record) => record.gr_no)).toEqual([1, 2, 3]);
    expect(result.records.every((record) => record.aadhaar_no === "" && record.apaar_id === "")).toBe(true);
    expect(result.skippedRows).toEqual([]);
    expect(result.checkRows).toEqual([3, 4]);
  });
  it("keeps one record per register number, the last one in the file", () => {
    const result = parseSheetRows([["GR No", "Name"], [4, "जुने नाव"], [4, "नवे नाव"]]);
    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.full_name).toBe("नवे नाव");
  });
});
