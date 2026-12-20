import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useState } from "react";

import { GrExtract, PrintableSheet, type ExtractExtras } from "@/components/certificates";
import { StudentPicker } from "@/components/student-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable-client";
import { todayIso } from "@/lib/marathi";
import { EMPTY_SCHOOL, getSchool } from "@/lib/students-data";
import type { StudentRow } from "@/lib/students";

const TITLE = "निर्गम उतारा — शाळा व्यवस्थापन";
const DESCRIPTION = "रजिस्टर क्रमांक किंवा नावाने विद्यार्थी शोधून जनरल रजिस्टरचा उतारा छापा.";

export const Route = createFileRoute("/_authenticated/gr-extract")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GrExtractPage,
});

function GrExtractPage() {
  const { data: session } = lovable.auth.useSession();
  const school = useQuery({ queryKey: ["school"], queryFn: getSchool, enabled: !!session });
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [extras, setExtras] = useState<ExtractExtras>(() => ({ outwardNo: "", issueDate: todayIso(new Date()) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl leading-snug font-bold">निर्गम उतारा</h1>
        <p className="mt-1 text-muted-foreground">जनरल रजिस्टरचा उतारा — आडवा ए-४ नमुना</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">विद्यार्थी निवडा व तपशील तपासा</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="max-w-xl">
            <StudentPicker
              label="रजिस्टर क्रमांक किंवा नावाने शोधा"
              selectedId={student?.id ?? null}
              onPick={setStudent}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="ex-outwardNo">जावक क्रमांक</Label>
              <Input
                id="ex-outwardNo"
                value={extras.outwardNo}
                onChange={(event) => setExtras((prev) => ({ ...prev, outwardNo: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ex-issueDate">दिनांक</Label>
              <Input
                id="ex-issueDate"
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
          <Button onClick={() => window.print()} disabled={!student}>
            <Printer className="size-4" />
            छापा / PDF जतन करा
          </Button>
          {!student && <p className="text-sm text-muted-foreground">छापण्यासाठी आधी विद्यार्थी निवडा.</p>}
        </CardContent>
      </Card>
      <PrintableSheet>
        <GrExtract school={school.data ?? EMPTY_SCHOOL} student={student} extras={extras} />
      </PrintableSheet>
    </div>
  );
}
