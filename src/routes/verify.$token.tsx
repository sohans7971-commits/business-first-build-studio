import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert, ShieldCheck } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, toEnglishDigits } from "@/lib/marathi";
import { verifyCertificate } from "@/lib/students-data";
import { isCertificateToken } from "@/lib/students";

export const Route = createFileRoute("/verify/$token")({
  head: () => ({
    meta: [
      { title: "प्रमाणपत्र पडताळणी — शाळा व्यवस्थापन" },
      { name: "description", content: "शाळेने दिलेल्या दाखल्यावरील QR कोडची पडताळणी." },
      { property: "og:title", content: "प्रमाणपत्र पडताळणी — शाळा व्यवस्थापन" },
      { property: "og:description", content: "शाळेने दिलेल्या दाखल्यावरील QR कोडची पडताळणी." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VerifyPage,
});

const KIND_LABELS: Record<string, string> = {
  leaving: "शाळा सोडल्याचा दाखला",
  bonafide: "बोनाफाईड प्रमाणपत्र",
};

function VerifyPage() {
  const { token } = Route.useParams();
  const valid = isCertificateToken(token);
  const result = useQuery({
    queryKey: ["verify", token],
    queryFn: () => verifyCertificate(token),
    enabled: valid,
    retry: 1,
  });
  const found = result.data;
  const notFound = !valid || result.data === null;

  return (
    <main className="flex min-h-screen items-start justify-center bg-muted p-4 sm:items-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-sm font-medium text-muted-foreground">प्रमाणपत्र पडताळणी</h1>
          {found && (
            <CardTitle className="flex items-center gap-2 text-xl leading-snug text-primary">
              <ShieldCheck className="size-6 shrink-0" />
              हे प्रमाणपत्र शाळेच्या नोंदीत आहे
            </CardTitle>
          )}
          {notFound && (
            <CardTitle className="flex items-center gap-2 text-xl leading-snug text-destructive">
              <ShieldAlert className="size-6 shrink-0" />
              हे प्रमाणपत्र शाळेच्या नोंदीत सापडले नाही
            </CardTitle>
          )}
        </CardHeader>
        <CardContent>
          {found && (
            <dl className="divide-y text-base">
              {(
                [
                  ["प्रमाणपत्र", KIND_LABELS[found.kind] ?? found.kind],
                  ["शाळेचे नाव", found.school_name],
                  ["रजिस्टर क्रमांक", String(found.gr_no)],
                  ["विद्यार्थ्याचे नाव", found.full_name],
                  ["अपार आयडी (APAAR ID)", found.apaar_id],
                  ["जन्मतारीख", formatDate(found.dob)],
                  ["इयत्ता", toEnglishDigits(found.class_name)],
                  ["प्रमाणपत्र दिल्याचा दिनांक", formatDate(found.issue_date)],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-semibold break-words">{value.trim() === "" ? "—" : value}</dd>
                </div>
              ))}
            </dl>
          )}
          {notFound && (
            <p className="text-muted-foreground">
              हा QR कोड या शाळेने दिलेल्या कोणत्याही दाखल्याशी जुळत नाही. कृपया शाळेशी संपर्क साधा.
            </p>
          )}
          {valid && result.isPending && <p className="text-muted-foreground">तपासत आहे…</p>}
          {result.isError && (
            <p role="alert" className="text-destructive">
              पडताळणी करता आली नाही. इंटरनेट तपासून पान पुन्हा उघडा.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
