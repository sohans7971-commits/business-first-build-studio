import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useMemo, useState } from "react";

import { LeavingCertificate, PrintableSheet, type LeavingExtras } from "@/components/certificates";
import { ChoiceSelect } from "@/components/choice-select";
import { StudentPicker } from "@/components/student-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCertificate } from "@/hooks/use-certificate";
import { lovable } from "@/integrations/lovable-client";
import { todayIso } from "@/lib/marathi";
import { EMPTY_SCHOOL, getSchool } from "@/lib/students-data";
import { CONDUCT_OPTIONS, PROGRESS_OPTIONS, type StudentRow } from "@/lib/students";

export const Route = createFileRoute("/_authenticated/leaving-certificate")({
  head: () => ({
    meta: [
      { title: "शाळा सोडल्याचा दाखला — शाळा व्यवस्थापन" },
      { name: "description", content: "रजिस्टर क्रमांक किंवा नावाने विद्यार्थी शोधून शाळा सोडल्याचा दाखला छापा." },
      { property: "og:title", content: "शाळा सोडल्याचा दाखला — शाळा व्यवस्थापन" },
      { property: "og:description", content: "रजिस्टर क्रमांक किंवा नावाने विद्यार्थी शोधून शाळा सोडल्याचा दाखला छापा." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LeavingCertificatePage,
});

const TEXT_FIELDS: { key: Exclude<keyof LeavingExtras, "copy" | "issueDate" | "progress" | "conduct">; label: string }[] = [
  { key: "serialNo", label: "दाखल्याचा अनुक्रमांक" },
  { key: "nationality", label: "राष्ट्रीयत्व" },
  { key: "subCaste", label: "पोटजात" },
  { key: "studyingSince", label: "या इयत्तेत केव्हापासून (अंकी व अक्षरी)" },
];

function LeavingCertificatePage() {
  const { data: session } = lovable.auth.useSession();
  const school = useQuery({ queryKey: ["school"], queryFn: getSchool, enabled: !!session });
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [extras, setExtras] = useState<LeavingExtras>(() => ({
    copy: "original",
    serialNo: "",
    nationality: "भारतीय",
    subCaste: "",
    progress: "चांगली",
    conduct: "चांगली",
    studyingSince: "",
    issueDate: todayIso(new Date()),
  }));
  const schoolName = school.data?.name ?? "";
  const snapshot = useMemo(
    () =>
      student
        ? {
            kind: "leaving",
            student_id: student.id,
            school_name: schoolName,
            gr_no: student.gr_no,
            full_name: student.full_name,
            apaar_id: student.apaar_id,
            dob: student.dob,
            class_name: student.leaving_class || student.current_class,
            issue_date: extras.issueDate === "" ? null : extras.issueDate,
          }
        : null,
    [student, schoolName, extras.issueDate],
  );
  const certificate = useCertificate(snapshot);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl leading-snug font-bold">शाळा सोडल्याचा दाखला</h1>
        <p className="mt-1 text-muted-foreground">परिपत्रक क्र. संकीर्ण-२०१५ प्र.क्र. १६४ नुसार ए-४ नमुना</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">विद्यार्थी निवडा व तपशील भरा</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="max-w-xl">
            <StudentPicker
              label="रजिस्टर क्रमांक किंवा विद्यार्थ्याच्या नावाने शोधा"
              selectedId={student?.id ?? null}
              onPick={setStudent}
            />
          </div>
          <div className="space-y-2">
            <Label>प्रत</Label>
            <RadioGroup
              value={extras.copy}
              onValueChange={(value) =>
                setExtras((prev) => ({ ...prev, copy: value === "duplicate" ? "duplicate" : "original" }))
              }
              className="flex flex-wrap gap-6"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="original" id="copy-original" />
                <Label htmlFor="copy-original">मूळ प्रत</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="duplicate" id="copy-duplicate" />
                <Label htmlFor="copy-duplicate">दुय्यम प्रत</Label>
              </div>
            </RadioGroup>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEXT_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`lc-${field.key}`}>{field.label}</Label>
                <Input
                  id={`lc-${field.key}`}
                  value={extras[field.key]}
                  onChange={(event) => setExtras((prev) => ({ ...prev, [field.key]: event.target.value }))}
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label htmlFor="lc-progress">अभ्यासातील प्रगती</Label>
              <ChoiceSelect
                id="lc-progress"
                value={extras.progress}
                options={PROGRESS_OPTIONS}
                onChange={(value) => setExtras((prev) => ({ ...prev, progress: value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lc-conduct">वर्तणूक</Label>
              <ChoiceSelect
                id="lc-conduct"
                value={extras.conduct}
                options={CONDUCT_OPTIONS}
                onChange={(value) => setExtras((prev) => ({ ...prev, conduct: value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lc-issueDate">दाखला दिल्याचा दिनांक</Label>
              <Input
                id="lc-issueDate"
                type="date"
                value={extras.issueDate}
                onChange={(event) => setExtras((prev) => ({ ...prev, issueDate: event.target.value }))}
              />
            </div>
          </div>
          {school.isError && (
            <p role="alert" className="text-sm text-destructive">
              शाळेची माहिती दाखवता आली नाही.
            </p>
          )}
          <Button onClick={() => void certificate.print()} disabled={!student || certificate.busy}>
            <Printer className="size-4" />
            छापा / PDF जतन करा
          </Button>
          {!student && <p className="text-sm text-muted-foreground">छापण्यासाठी आधी विद्यार्थी निवडा.</p>}
        </CardContent>
      </Card>
      <PrintableSheet>
        <LeavingCertificate school={school.data ?? EMPTY_SCHOOL} student={student} extras={extras} verifyUrl={certificate.verifyUrl} />
      </PrintableSheet>
    </div>
  );
}
