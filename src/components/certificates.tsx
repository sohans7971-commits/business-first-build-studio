import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { dateInWords, formatDateMr, toMarathiDigits } from "@/lib/marathi";
import type { SchoolInput } from "@/lib/students-data";
import type { StudentRow } from "@/lib/students";

/** Shows the sheet on screen and keeps a copy that is the only thing printed. */
export function PrintableSheet({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <>
      <div className="overflow-x-auto rounded-lg border bg-muted p-4">
        <div className="mx-auto w-fit shadow-md">{children}</div>
      </div>
      {mounted && createPortal(<div className="print-root">{children}</div>, document.body)}
    </>
  );
}

function blank(value: string): string {
  return value.trim() === "" ? "—" : value;
}

function SchoolHeader({ school }: { school: SchoolInput }) {
  const place = [school.address, school.taluka && `ता. ${school.taluka}`, school.district && `जि. ${school.district}`]
    .filter(Boolean)
    .join(", ");
  const contact = [school.phone && `दूरध्वनी : ${school.phone}`, school.email && `ई-मेल : ${school.email}`]
    .filter(Boolean)
    .join("  |  ");
  return (
    <header className="border-b-2 border-ink pb-2 text-center">
      <h2 className="text-[20pt] leading-tight font-bold">{blank(school.name)}</h2>
      {place && <p className="text-[10.5pt]">{place}</p>}
      {contact && <p className="text-[9.5pt]">{contact}</p>}
      <div className="mt-1 grid grid-cols-2 gap-x-4 text-left text-[9.5pt]">
        <p>शाळा मान्यता क्र. : {blank(school.recognition_no)}</p>
        <p>यु-डायस क्र. : {blank(school.udise_no)}</p>
        <p>बोर्ड : {blank(school.board)}</p>
        <p>माध्यम : {blank(school.medium)}</p>
      </div>
    </header>
  );
}

export type LeavingExtras = {
  copy: "original" | "duplicate";
  serialNo: string;
  nationality: string;
  subCaste: string;
  progress: string;
  conduct: string;
  studyingSince: string;
  issueDate: string;
};

export function LeavingCertificate({
  school,
  student,
  extras,
}: {
  school: SchoolInput;
  student: StudentRow | null;
  extras: LeavingExtras;
}) {
  const s = student;
  const classAndSince = [s?.leaving_class || s?.current_class, extras.studyingSince && `${extras.studyingSince} पासून`]
    .filter(Boolean)
    .join(", ");
  const rows: [string, string][] = [
    ["विद्यार्थ्याचे पूर्ण नाव (नाव, वडिलांचे नाव, आडनाव)", s?.full_name ?? ""],
    ["आईचे नाव", s?.mother_name ?? ""],
    ["राष्ट्रीयत्व", extras.nationality],
    ["मातृभाषा", s?.mother_tongue ?? ""],
    ["धर्म", s?.religion ?? ""],
    ["जात", s?.caste ?? ""],
    ["पोटजात", extras.subCaste],
    ["जन्मस्थळ (गाव/शहर, तालुका, जिल्हा, राज्य, देश)", s?.birth_place ?? ""],
    ["इ.स. प्रमाणे जन्मदिनांक (अंकी)", formatDateMr(s?.dob ?? null)],
    ["जन्मदिनांक (अक्षरी)", s?.dob_words || dateInWords(s?.dob ?? null)],
    [
      "यापूर्वीची शाळा व इयत्ता",
      [s?.previous_school, s?.previous_class && `इयत्ता ${s.previous_class}`].filter(Boolean).join(", "),
    ],
    [
      "या शाळेत प्रवेश घेतल्याचा दिनांक व इयत्ता",
      [formatDateMr(s?.admission_date ?? null), s?.admitted_class && `इयत्ता ${s.admitted_class}`]
        .filter(Boolean)
        .join(", "),
    ],
    ["शैक्षणिक प्रगती", extras.progress],
    ["वर्तणूक", extras.conduct],
    ["शाळा सोडल्याचा दिनांक", formatDateMr(s?.leaving_date ?? null)],
    ["कोणत्या इयत्तेत शिकत होता व केव्हापासून (अंकी व अक्षरी)", classAndSince],
    ["शाळा सोडण्याचे कारण", s?.leaving_reason ?? ""],
    ["शेरा", s?.remarks ?? ""],
  ];

  return (
    <article className="a4-sheet">
      <div className="flex h-full min-h-[276mm] flex-col border-2 border-ink p-[6mm]">
        <p className="text-right text-[11pt] font-semibold">
          {extras.copy === "original" ? "मूळ प्रत" : "दुय्यम प्रत"}
        </p>
        <SchoolHeader school={school} />
        <div className="py-2 text-center">
          <h3 className="text-[16pt] font-bold underline underline-offset-4">शाळा सोडल्याचा दाखला</h3>
          <p className="text-[8.5pt]">(परिपत्रक क्र. संकीर्ण-२०१५ प्र.क्र. १६४)</p>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10.5pt]">
          <p>अनुक्रमांक : {blank(extras.serialNo)}</p>
          <p>जनरल रजिस्टर क्र. : {s ? toMarathiDigits(s.gr_no) : "—"}</p>
          <p>स्टुडंट आयडी : {blank(s?.student_id ?? "")}</p>
          <p>यु.आय.डी. क्र. (आधार क्र.) : {blank(s?.aadhaar_no ?? "")}</p>
        </div>
        <table className="mt-2 w-full border-collapse text-[10.5pt]">
          <tbody>
            {rows.map(([label, value], index) => (
              <tr key={label} className="border border-ink align-top">
                <td className="w-[8mm] border-r border-ink px-1 py-[1.2mm] text-center">
                  {toMarathiDigits(index + 1)}
                </td>
                <td className="w-[78mm] border-r border-ink px-2 py-[1.2mm]">{label}</td>
                <td className="px-2 py-[1.2mm] font-medium">{blank(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[10.5pt]">
          दाखला देण्यात येतो की, वरील माहिती शाळेतील जनरल रजिस्टर नं. १ प्रमाणे आहे.
        </p>
        <p className="mt-1 text-[10.5pt]">दिनांक : {blank(formatDateMr(extras.issueDate))}</p>
        <div className="mt-auto grid grid-cols-3 gap-4 pt-[16mm] text-center text-[10.5pt]">
          <p>वर्गशिक्षक</p>
          <p>लेखनिक</p>
          <p>
            मुख्याध्यापक
            <br />
            <span className="text-[9pt]">(सही व शिक्का)</span>
          </p>
        </div>
        <p className="mt-3 border-t border-ink pt-1 text-[8.5pt]">
          टीप : शाळा सोडल्याच्या दाखल्यात अनधिकृतरीत्या बदल केल्यास संबंधितावर कायदेशीर कारवाई करण्यात येईल.
        </p>
      </div>
    </article>
  );
}

export type BonafideExtras = {
  outwardNo: string;
  academicYear: string;
  currentClass: string;
  issueDate: string;
};

export function BonafideCertificate({
  school,
  student,
  extras,
}: {
  school: SchoolInput;
  student: StudentRow | null;
  extras: BonafideExtras;
}) {
  const s = student;
  const female = s?.gender === "female";
  const male = s?.gender === "male";
  const pick = (m: string, f: string): string => (male ? m : female ? f : `${m}/${f}`);
  const field = (value: string) => (
    <span className="border-b border-dotted border-ink px-1 font-semibold">{blank(value)}</span>
  );

  return (
    <article className="a4-sheet">
      <div className="flex h-full min-h-[276mm] flex-col border-2 border-ink p-[10mm]">
        <SchoolHeader school={school} />
        <div className="mt-4 flex justify-between text-[11pt]">
          <p>जा. क्र. : {blank(extras.outwardNo)}</p>
          <p>दिनांक : {blank(formatDateMr(extras.issueDate))}</p>
        </div>
        <h3 className="mt-[14mm] text-center text-[19pt] font-bold underline underline-offset-8">
          बोनाफाईड प्रमाणपत्र
        </h3>
        <p className="mt-[14mm] text-justify text-[13pt] leading-[2.3]">
          प्रमाणित करण्यात येते की, कु. {field(s?.full_name ?? "")} (आईचे नाव : {field(s?.mother_name ?? "")}){" "}
          {pick("हा", "ही")} या {pick("शाळेचा नियमित विद्यार्थी", "शाळेची नियमित विद्यार्थिनी")} असून शैक्षणिक वर्ष{" "}
          {field(extras.academicYear)} मध्ये इयत्ता {field(extras.currentClass)} मध्ये शिकत आहे. शाळेच्या जनरल रजिस्टर
          क्रमांक {field(s ? toMarathiDigits(s.gr_no) : "")} नुसार {pick("त्याची", "तिची")} जन्मतारीख{" "}
          {field(formatDateMr(s?.dob ?? null))} (अक्षरी : {field(s?.dob_words || dateInWords(s?.dob ?? null))}) अशी
          आहे.
        </p>
        <p className="mt-6 text-justify text-[13pt] leading-[2.3]">
          सदर प्रमाणपत्र {pick("त्याच्या", "तिच्या")} विनंतीवरून देण्यात येत आहे.
        </p>
        <div className="mt-auto flex justify-between pt-[30mm] text-[12pt]">
          <p>
            ठिकाण : {blank(school.taluka || school.district)}
            <br />
            शाळेचा शिक्का
          </p>
          <p className="text-center">
            मुख्याध्यापक
            <br />
            <span className="text-[10pt]">{blank(school.name)}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
