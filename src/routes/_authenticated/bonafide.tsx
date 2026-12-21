import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useMemo, useState } from "react";

import { BonafideCertificate, PrintableSheet, type BonafideExtras } from "@/components/certificates";
import { StudentPicker } from "@/components/student-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCertificate } from "@/hooks/use-certificate";
import { useStudentPhoto } from "@/hooks/use-student-photo";
import { lovable } from "@/integrations/lovable-client";
import { academicYear, todayIso } from "@/lib/marathi";
import { EMPTY_SCHOOL, getSchool } from "@/lib/students-data";
import type { StudentRow } from "@/lib/students";

export const Route = createFileRoute("/_authenticated/bonafide")({
  head: () => ({
    meta: [
      { title: "बोनाफाईड प्रमाणपत्र — शाळा व्यवस्थापन" },
      { name: "description", content: "रजिस्टर क्रमांकाने विद्यार्थी शोधून बोनाफाईड प्रमाणपत्र छापा." },
      { property: "og:title", content: "बोनाफाईड प्रमाणपत्र — शाळा व्यवस्थापन" },
      { property: "og:description", content: "रजिस्टर क्रमांकाने विद्यार्थी शोधून बोनाफाईड प्रमाणपत्र छापा." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BonafidePage,
});

const TEXT_FIELDS: { key: Exclude<keyof BonafideExtras, "issueDate">; label: string }[] = [
  { key: "currentClass", label: "सध्याची इयत्ता" },
  { key: "academicYear", label: "शैक्षणिक वर्ष" },
  { key: "outwardNo", label: "जावक क्रमांक" },
];

function BonafidePage() {
  const { data: session } = lovable.auth.useSession();
  const school = useQuery({ queryKey: ["school"], queryFn: getSchool, enabled: !!session });
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [extras, setExtras] = useState<BonafideExtras>(() => ({
    outwardNo: "",
    academicYear: academicYear(new Date()),
    currentClass: "",
    issueDate: todayIso(new Date()),
  }));

  const pick = (picked: StudentRow) => {
    setStudent(picked);
    setExtras((prev) => ({ ...prev, currentClass: picked.current_class }));
  };

  const photo = useStudentPhoto(student?.photo_path ?? "");
  const schoolName = school.data?.name ?? "";
  const snapshot = useMemo(
    () =>
      student
        ? {
            kind: "bonafide",
            student_id: student.id,
            school_name: schoolName,
            gr_no: student.gr_no,
            full_name: student.full_name,
            apaar_id: student.apaar_id,
            dob: student.dob,
            class_name: extras.currentClass.trim(),
            issue_date: extras.issueDate === "" ? null : extras.issueDate,
          }
        : null,
    [student, schoolName, extras.currentClass, extras.issueDate],
  );
  const certificate = useCertificate(snapshot);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl leading-snug font-bold">बोनाफाईड प्रमाणपत्र</h1>
        <p className="mt-1 text-muted-foreground">ए-४ नमुन्यातील प्रमाणपत्र</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">विद्यार्थी निवडा व तपशील तपासा</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="max-w-xl">
            <StudentPicker label="रजिस्टर क्रमांकाने शोधा" selectedId={student?.id ?? null} onPick={pick} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEXT_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`bf-${field.key}`}>{field.label}</Label>
                <Input
                  id={`bf-${field.key}`}
                  value={extras[field.key]}
                  onChange={(event) => setExtras((prev) => ({ ...prev, [field.key]: event.target.value }))}
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label htmlFor="bf-issueDate">दिनांक</Label>
              <Input
                id="bf-issueDate"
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
          <Button
            onClick={() => void certificate.print()}
            disabled={!student || certificate.busy || photo.isLoading || school.isLoading}
          >
            <Printer className="size-4" />
            छापा / PDF जतन करा
          </Button>
          {!student && <p className="text-sm text-muted-foreground">छापण्यासाठी आधी विद्यार्थी निवडा.</p>}
        </CardContent>
      </Card>
      <PrintableSheet>
        <BonafideCertificate school={school.data ?? EMPTY_SCHOOL} student={student} extras={extras}
          verifyUrl={certificate.verifyUrl}
          photoUrl={photo.data ?? null}
        />
      </PrintableSheet>
    </div>
  );
}
