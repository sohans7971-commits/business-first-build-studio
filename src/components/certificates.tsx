import { useEffect, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createPortal } from "react-dom";

import { dateInWords, formatDate, toEnglishDigits } from "@/lib/marathi";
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

/** Printed documents show English digits only, whatever was typed into the record. */
function english<T extends object>(record: T): T {
  const copy: Record<string, unknown> = { ...record };
  for (const [key, value] of Object.entries(copy)) {
    if (typeof value === "string") copy[key] = toEnglishDigits(value);
  }
  return copy as T;
}

function FooterNote() {
  return (
    <p className="mt-3 border-t border-ink pt-1 text-[8.5pt]" data-testid="footer-note">
      टीप : सक्षम अधिकाऱ्याच्या परवानगीशिवाय या दाखल्यात कोणताही बदल करता येणार नाही. अनधिकृतरित्या बदल केल्यास
      संबंधितावर कायदेशीर कारवाई करण्यात येईल.
    </p>
  );
}

function SchoolHeader({ school, verifyUrl }: { school: SchoolInput; verifyUrl: string | null }) {
  const place = [school.address, school.taluka && `ता. ${school.taluka}`, school.district && `जि. ${school.district}`]
    .filter(Boolean)
    .join(", ");
  const contact = [school.email && `ई-मेल : ${school.email}`, school.phone && `दूरध्वनी : ${school.phone}`]
    .filter(Boolean)
    .join("  |  ");
  const details: [string, string, string][] = [
    ["यु-डायस कोड", ":", school.udise_no],
    ["शाळा स्थापना", "-", school.established_year],
    ["माध्यम", ":", school.medium],
    ["बोर्ड / परिषद", ":", school.board],
  ];
  return (
    <header data-testid="school-header">
      <div className="grid grid-cols-[24mm_minmax(0,1fr)_24mm] items-center gap-[3mm]">
        <div className="flex size-[24mm] items-center justify-center">
          {school.logo_data && (
            <img src={school.logo_data} alt="शाळेचा लोगो" className="max-h-full max-w-full object-contain" />
          )}
        </div>
        <div className="text-center">
          {school.trust_name && <p className="text-[9.5pt] leading-snug">{school.trust_name}</p>}
          <h2 className="text-[19pt] leading-tight font-bold">{blank(school.name)}</h2>
          {place && <p className="text-[10pt] leading-snug">{place}</p>}
          {contact && <p className="text-[9pt] leading-snug">{contact}</p>}
        </div>
        <div className="flex flex-col items-center" data-testid="verify-qr" data-verify-url={verifyUrl ?? ""}>
          {verifyUrl && (
            <>
              <QRCodeSVG value={verifyUrl} level="M" className="size-[21mm]" title="पडताळणी QR कोड" />
              <p className="mt-[0.5mm] text-center text-[6pt] leading-tight">पडताळणीसाठी स्कॅन करा</p>
            </>
          )}
        </div>
      </div>
      <dl className="mt-[2mm] grid grid-cols-2 border-2 border-ink text-[9.5pt]">
        {details.map(([label, mark, value], index) => (
          <div
            key={label}
            className={`flex gap-1 px-2 py-[0.8mm] ${index % 2 === 0 ? "border-r border-ink" : ""} ${index < 2 ? "border-b border-ink" : ""}`}
          >
            <dt>{label} {mark}</dt>
            <dd className="font-semibold">{blank(value)}</dd>
          </div>
        ))}
      </dl>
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
  verifyUrl,
  ...record
}: {
  school: SchoolInput;
  student: StudentRow | null;
  extras: LeavingExtras;
  verifyUrl: string | null;
}) {
  const school = english(record.school);
  const extras = english(record.extras);
  const s = record.student && english(record.student);
  const classAndSince = [s?.leaving_class || s?.current_class, extras.studyingSince && `${extras.studyingSince} पासून`]
    .filter(Boolean)
    .join(", ");
  const rows: [string, string][] = [
    ["विद्यार्थ्याचे पूर्ण नाव (नाव, वडिलांचे नाव, आडनाव)", s?.full_name ?? ""],
    ["आईचे नाव", s?.mother_name ?? ""],
    ["राष्ट्रीयत्व", extras.nationality],
    ["मातृभाषा", s?.mother_tongue ?? ""],
    ["धर्म", s?.religion ?? ""],
    ["जात व पोटजात", [s?.caste, extras.subCaste].filter(Boolean).join(" — ")],
    ["जन्मस्थळ (गाव, तालुका, जिल्हा, राज्य)", s?.birth_place ?? ""],
    ["जन्मतारीख (अंकी)", formatDate(s?.dob ?? null)],
    ["जन्मतारीख (अक्षरी)", s?.dob_words || dateInWords(s?.dob ?? null)],
    [
      "पूर्वीची शाळा व इयत्ता",
      [s?.previous_school, s?.previous_class && `इयत्ता ${s.previous_class}`].filter(Boolean).join(", "),
    ],
    [
      "या शाळेत प्रवेश घेतल्याचा दिनांक व इयत्ता",
      [formatDate(s?.admission_date ?? null), s?.admitted_class && `इयत्ता ${s.admitted_class}`]
        .filter(Boolean)
        .join(", "),
    ],
    ["प्रगती", extras.progress],
    ["वर्तणूक", extras.conduct],
    ["शाळा सोडल्याचा दिनांक", formatDate(s?.leaving_date ?? null)],
    ["कोणत्या इयत्तेत शिकत होता व केव्हापासून (अंकी व अक्षरी)", classAndSince],
    ["शाळा सोडण्याचे कारण", s?.leaving_reason ?? ""],
    ["शेरा", s?.remarks ?? ""],
  ];

  return (
    <article className="a4-sheet">
      <div className="flex h-full min-h-[276mm] flex-col border-2 border-ink p-[6mm]">
        {extras.copy === "duplicate" ? (
          <p className="mb-[1.5mm] text-center" data-testid="copy-badge">
            <span className="inline-block border-2 border-ink px-[5mm] py-[0.5mm] text-[13pt] font-bold tracking-wide">
              दुय्यम प्रत (DUPLICATE COPY)
            </span>
          </p>
        ) : (
          <p className="text-right text-[11pt] font-semibold" data-testid="copy-badge">
            मूळ प्रत
          </p>
        )}
        <SchoolHeader school={school} verifyUrl={verifyUrl} />
        <div className="py-2 text-center">
          <h3 className="text-[16pt] font-bold underline underline-offset-4">शाळा सोडल्याचा दाखला</h3>
          <p className="text-[8.5pt]">(परिपत्रक क्र. संकीर्ण-2015 प्र.क्र. 164 नुसार — उच्च प्राथमिक शाळा)</p>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10.5pt]">
          <p>दाखला क्रमांक : {blank(extras.serialNo)}</p>
          <p>जनरल रजिस्टर क्रमांक : {s ? s.gr_no : "—"}</p>
          <p>स्टुडंट आयडी / पेन आयडी : {blank(s?.student_id ?? "")}</p>
          <p>आधार क्रमांक : {blank(s?.aadhaar_no ?? "")}</p>
        </div>
        <table className="mt-2 w-full border-collapse text-[10.5pt]">
          <tbody>
            {rows.map(([label, value], index) => (
              <tr key={label} className="border border-ink align-top">
                <td className="w-[8mm] border-r border-ink px-1 py-[1.2mm] text-center">
                  {index + 1}
                </td>
                <td className="w-[78mm] border-r border-ink px-2 py-[1.2mm]">{label}</td>
                <td className="px-2 py-[1.2mm] font-medium">{blank(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[10.5pt]" data-testid="lc-declaration">
          दाखला देण्यात येतो की वरील माहिती शाळेतील जनरल रजिस्टर प्रमाणे देण्यात आली आहे.
        </p>
        <p className="mt-1 text-[10.5pt]">दिनांक : {blank(formatDate(extras.issueDate))}</p>
        <div className="mt-auto grid grid-cols-3 gap-[6mm] pt-[6mm] text-center text-[10.5pt]" data-testid="lc-signatures">
          {["वर्गशिक्षक स्वाक्षरी", "लेखनिक", "मुख्याध्यापक स्वाक्षरी व शिक्का"].map((label) => (
            <div key={label}>
              <div className="h-[20mm] border border-dashed border-ink/50" />
              <p className="mt-1 border-t border-ink pt-1 font-semibold">{label}</p>
            </div>
          ))}
        </div>
        <FooterNote />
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
  verifyUrl,
  photoUrl,
  ...record
}: {
  school: SchoolInput;
  student: StudentRow | null;
  extras: BonafideExtras;
  verifyUrl: string | null;
  photoUrl: string | null;
}) {
  const school = english(record.school);
  const extras = english(record.extras);
  const s = record.student && english(record.student);
  const female = s?.gender === "female";
  const male = s?.gender === "male";
  const pick = (m: string, f: string): string => (male ? m : female ? f : `${m}/${f}`);
  const field = (value: string) => (
    <span className="border-b border-dotted border-ink px-1 font-semibold">{blank(value)}</span>
  );

  return (
    <article className="a4-sheet">
      <div className="flex h-full min-h-[276mm] flex-col border-2 border-ink p-[10mm]">
        <SchoolHeader school={school} verifyUrl={verifyUrl} />
        <div className="mt-4 flex justify-between text-[11pt]">
          <p>जा. क्र. : {blank(extras.outwardNo)}</p>
          <p>दिनांक : {blank(formatDate(extras.issueDate))}</p>
        </div>
        <h3 className="mt-[14mm] text-center text-[19pt] font-bold underline underline-offset-8">
          बोनाफाईड प्रमाणपत्र
        </h3>
        <div className="mt-[12mm] flow-root">
          <div className="relative float-right mb-[17mm] ml-[8mm] h-[45mm] w-[35mm]" data-testid="bonafide-photo">
            <div className="flex size-full items-center justify-center overflow-hidden border border-ink text-center text-[8.5pt]">
              {photoUrl ? (
                <img src={photoUrl} alt="विद्यार्थ्याचा फोटो" className="size-full object-cover" />
              ) : (
                "विद्यार्थ्याचा फोटो"
              )}
            </div>
            <div className="absolute -bottom-[14mm] left-1/2 flex size-[28mm] -translate-x-1/2 items-end justify-center rounded-full border border-dashed border-ink/50 pb-[3mm] text-[7pt]">
              मुख्याध्यापक शिक्का
            </div>
          </div>
        <p className="text-justify text-[13pt] leading-[2.3]">
          प्रमाणित करण्यात येते की, कु. {field(s?.full_name ?? "")} (आईचे नाव : {field(s?.mother_name ?? "")}){" "}
          {pick("हा", "ही")} या {pick("शाळेचा नियमित विद्यार्थी", "शाळेची नियमित विद्यार्थिनी")} असून शैक्षणिक वर्ष{" "}
          {field(extras.academicYear)} मध्ये इयत्ता {field(extras.currentClass)} मध्ये शिकत आहे. शाळेच्या जनरल रजिस्टर
          क्रमांक {field(s ? String(s.gr_no) : "")} नुसार {pick("त्याची", "तिची")} जन्मतारीख{" "}
          {field(formatDate(s?.dob ?? null))} (अक्षरी : {field(s?.dob_words || dateInWords(s?.dob ?? null))}) अशी
          आहे.
        </p>
        <p className="mt-6 text-justify text-[13pt] leading-[2.3]">
          सदर प्रमाणपत्र पालकांच्या विनंतीवरुन देण्यात येत आहे.
        </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-[10mm] pt-[20mm] text-[12pt]">
          <div>
            <p>ठिकाण : {blank(school.taluka || school.district)}</p>
            <div className="mt-2 flex size-[28mm] items-center justify-center border border-dashed border-ink/50 text-[9pt]">
              शाळेचा शिक्का
            </div>
          </div>
          <div className="w-[70mm] text-center">
            <div className="h-[20mm]" />
            <p className="border-t border-ink pt-1 font-semibold">मुख्याध्यापक स्वाक्षरी व शिक्का</p>
            <p className="text-[10pt]">{blank(school.name)}</p>
          </div>
        </div>
        <FooterNote />
      </div>
    </article>
  );
}

export type ExtractExtras = {
  outwardNo: string;
  issueDate: string;
};

/** Landscape A4 extract of one student's General Register entry. */
export function GrExtract({
  school,
  ...record
}: {
  school: SchoolInput;
  student: StudentRow | null;
  extras: ExtractExtras;
}) {
  const school = english(record.school);
  const extras = english(record.extras);
  const s = record.student && english(record.student);
  const join = (parts: (string | false | null | undefined)[], separator: string): string =>
    parts.filter(Boolean).join(separator);
  const dob = formatDate(s?.dob ?? null);
  const dobWords = s?.dob_words || dateInWords(s?.dob ?? null);
  const columns: { label: string; width: string; value: string; ids?: boolean }[] = [
    { label: "रजिस्टर क्रमांक", width: "11mm", value: s ? String(s.gr_no) : "" },
    { label: "स्टुडंट आयडी / पेन आयडी", width: "19mm", value: s?.student_id ?? "", ids: true },
    { label: "अपार आयडी", width: "19mm", value: s?.apaar_id ?? "", ids: true },
    { label: "आधार क्रमांक", width: "19mm", value: s?.aadhaar_no ?? "", ids: true },
    { label: "विद्यार्थ्याचे पूर्ण नाव", width: "28mm", value: s?.full_name ?? "" },
    { label: "आईचे नाव", width: "18mm", value: s?.mother_name ?? "" },
    { label: "धर्म व जात", width: "16mm", value: join([s?.religion, s?.caste], " — ") },
    { label: "जन्मस्थळ", width: "18mm", value: s?.birth_place ?? "" },
    { label: "जन्मतारीख (अंकी व अक्षरी)", width: "23mm", value: join([dob, dobWords && `(${dobWords})`], " ") },
    {
      label: "पूर्वीची शाळा व इयत्ता",
      width: "22mm",
      value: join([s?.previous_school, s?.previous_class && `इयत्ता ${s.previous_class}`], ", "),
    },
    {
      label: "प्रवेश दिनांक व इयत्ता",
      width: "17mm",
      value: join([formatDate(s?.admission_date ?? null), s?.admitted_class && `इयत्ता ${s.admitted_class}`], ", "),
    },
    {
      label: "शाळा सोडल्याचा दिनांक व इयत्ता",
      width: "17mm",
      value: join([formatDate(s?.leaving_date ?? null), s?.leaving_class && `इयत्ता ${s.leaving_class}`], ", "),
    },
    { label: "शाळा सोडण्याचे कारण", width: "16mm", value: s?.leaving_reason ?? "" },
    { label: "शेरा", width: "auto", value: s?.remarks ?? "" },
  ];

  return (
    <article className="a4-sheet a4-landscape">
      <div className="flex h-full min-h-[189mm] flex-col border-2 border-ink p-[5mm]">
        <SchoolHeader school={school} verifyUrl={null} />
        <div className="py-[2mm] text-center">
          <h3 className="text-[15pt] font-bold underline underline-offset-4">जनरल रजिस्टरचा उतारा</h3>
          <p className="text-[8.5pt]">(निर्गम उतारा — प्रवेश व निर्गम रजिस्टरमधील नोंद)</p>
        </div>
        <div className="flex justify-between text-[10pt]">
          <p>जा. क्र. : {blank(extras.outwardNo)}</p>
          <p>दिनांक : {blank(formatDate(extras.issueDate))}</p>
        </div>
        <table className="mt-[2mm] w-full table-fixed border-collapse text-[7.5pt] leading-snug" data-testid="extract-table">
          <colgroup>
            {columns.map((column) => (
              <col key={column.label} style={{ width: column.width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.label} className="border border-ink px-[0.8mm] py-[1.2mm] align-middle font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.map((column, index) => (
                <td key={column.label} className="border border-ink py-[0.5mm] text-center text-[7pt]">
                  {index + 1}
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {columns.map((column) => (
                <td
                  key={column.label}
                  className={`h-[30mm] border border-ink px-[0.8mm] py-[1.5mm] text-center align-top font-medium ${column.ids ? "break-all" : "break-words"}`}
                >
                  {blank(column.value)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-[5mm] text-[11pt] font-semibold" data-testid="extract-certification">
          वरील उतारा शाळेच्या मूळ जनरल रजिस्टरप्रमाणे खरा व बरोबर आहे.
        </p>
        <div className="mt-auto flex items-end justify-between gap-[10mm] pt-[4mm] text-[10.5pt]">
          <div>
            <p>ठिकाण : {blank(school.taluka || school.district)}</p>
            <p>दिनांक : {blank(formatDate(extras.issueDate))}</p>
          </div>
          <div className="flex size-[26mm] items-center justify-center rounded-full border border-dashed border-ink/50 text-[8pt]">
            शाळेचा शिक्का
          </div>
          <div className="w-[75mm] text-center">
            <div className="h-[16mm]" />
            <p className="border-t border-ink pt-1 font-semibold">मुख्याध्यापक स्वाक्षरी व शिक्का</p>
            <p className="text-[9pt]">{blank(school.name)}</p>
          </div>
        </div>
        <FooterNote />
      </div>
    </article>
  );
}
