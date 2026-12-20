import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImageUp, KeyRound, LogOut, Trash2, Users, UserRound, UsersRound } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable-client";
import { fileToLogoData, LogoError } from "@/lib/logo";
import { toMarathiDigits } from "@/lib/marathi";
import { EMPTY_SCHOOL, getSchool, getSummary, saveSchool, type SchoolInput } from "@/lib/students-data";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "डॅशबोर्ड — शाळा व्यवस्थापन" },
      { name: "description", content: "शाळेतील एकूण विद्यार्थी, मुले, मुली आणि शाळा सोडलेले विद्यार्थी यांचा सारांश." },
      { property: "og:title", content: "डॅशबोर्ड — शाळा व्यवस्थापन" },
      { property: "og:description", content: "शाळेतील एकूण विद्यार्थी, मुले, मुली आणि शाळा सोडलेले विद्यार्थी यांचा सारांश." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const SCHOOL_FIELDS: { key: Exclude<keyof SchoolInput, "logo_data">; label: string; wide?: boolean }[] = [
  { key: "trust_name", label: "संस्थेचे / ट्रस्टचे नाव", wide: true },
  { key: "name", label: "शाळेचे नाव", wide: true },
  { key: "address", label: "पत्ता", wide: true },
  { key: "taluka", label: "तालुका" },
  { key: "district", label: "जिल्हा" },
  { key: "udise_no", label: "यु-डायस क्रमांक" },
  { key: "recognition_no", label: "शाळा मान्यता क्रमांक" },
  { key: "board", label: "बोर्ड / परिषद" },
  { key: "medium", label: "माध्यम" },
  { key: "phone", label: "दूरध्वनी" },
  { key: "email", label: "ई-मेल" },
];

function Dashboard() {
  const { data: session } = lovable.auth.useSession();
  const summary = useQuery({ queryKey: ["students", "summary"], queryFn: getSummary, enabled: !!session });
  const school = useQuery({ queryKey: ["school"], queryFn: getSchool, enabled: !!session });

  const cards = [
    { label: "एकूण विद्यार्थी", hint: "सध्या शिकत असलेले", value: summary.data?.total, icon: Users, tone: "bg-primary text-primary-foreground" },
    { label: "मुले", hint: "सध्या शिकत असलेले", value: summary.data?.boys, icon: UserRound, tone: "bg-secondary text-secondary-foreground" },
    { label: "मुली", hint: "सध्या शिकत असलेल्या", value: summary.data?.girls, icon: UsersRound, tone: "bg-saffron text-saffron-foreground" },
    { label: "शाळा सोडलेले विद्यार्थी", hint: "सोडल्याचा दिनांक नोंदलेले", value: summary.data?.left, icon: LogOut, tone: "bg-muted text-muted-foreground" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl leading-snug font-bold">डॅशबोर्ड</h1>
        <p className="mt-1 text-muted-foreground">{school.data?.name || "शाळेचा सारांश"}</p>
      </div>
      {summary.isError && (
        <p role="alert" className="text-sm text-destructive">
          सारांश दाखवता आला नाही. पान पुन्हा उघडा.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} data-testid={`card-${card.label}`}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                <card.icon className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                <p className="text-3xl leading-tight font-bold tabular-nums">
                  {card.value === undefined ? "—" : toMarathiDigits(card.value)}
                </p>
                <p className="text-xs text-muted-foreground">{card.hint}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <SchoolDetails school={school.data} failed={school.isError} />
      <PasswordSettings />
    </div>
  );
}

function SchoolDetails({ school, failed }: { school: SchoolInput | undefined; failed: boolean }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SchoolInput>(EMPTY_SCHOOL);
  useEffect(() => {
    if (school) setForm(school);
  }, [school]);

  const save = useMutation({
    mutationFn: saveSchool,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["school"] });
      toast.success("शाळेची माहिती जतन झाली.");
    },
    onError: () => toast.error("माहिती जतन करता आली नाही."),
  });

  const pickLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const logo = await fileToLogoData(file);
      setForm((prev) => ({ ...prev, logo_data: logo }));
      toast.info("लोगो निवडला. कायम ठेवण्यासाठी माहिती जतन करा.");
    } catch (error) {
      toast.error(error instanceof LogoError ? error.message : "लोगो निवडता आला नाही.");
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(form);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">शाळेची माहिती</CardTitle>
        <CardDescription>ही माहिती दाखला व प्रमाणपत्राच्या वरच्या भागात छापली जाते.</CardDescription>
      </CardHeader>
      <CardContent>
        {failed && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            शाळेची माहिती दाखवता आली नाही.
          </p>
        )}
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="school-logo">शाळेचा लोगो</Label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-paper">
                {form.logo_data ? (
                  <img src={form.logo_data} alt="शाळेचा लोगो" className="size-full object-contain" />
                ) : (
                  <ImageUp className="size-7 text-muted-foreground" aria-hidden />
                )}
              </div>
              <div className="min-w-0 space-y-2">
                <Input
                  id="school-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={pickLogo}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  PNG किंवा JPG चित्र. लोगो दाखल्याच्या वरच्या डाव्या बाजूला छापला जातो.
                </p>
                {form.logo_data && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setForm((prev) => ({ ...prev, logo_data: "" }))}
                  >
                    <Trash2 className="size-4" />
                    लोगो काढा
                  </Button>
                )}
              </div>
            </div>
          </div>
          {SCHOOL_FIELDS.map((field) => (
            <div key={field.key} className={`space-y-1.5 ${field.wide ? "md:col-span-2" : ""}`}>
              <Label htmlFor={`school-${field.key}`}>{field.label}</Label>
              <Input
                id={`school-${field.key}`}
                value={form[field.key]}
                onChange={(event) => setForm((prev) => ({ ...prev, [field.key]: event.target.value }))}
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <Button type="submit" disabled={save.isPending || !school}>
              माहिती जतन करा
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordSettings() {
  const [error, setError] = useState<string | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">लॉगिन पासवर्ड</CardTitle>
        <CardDescription>
          तुमच्या खात्याचा पासवर्ड येथून बदला. सुरक्षित खाते पान उघडेल; तेथे नवा पासवर्ड ठेवा.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const result = lovable.auth.openAccount({ locale: "mr" });
            setError(result.error ? "खाते पान उघडता आले नाही. ब्राउझरमध्ये पॉप-अप चालू करून पुन्हा प्रयत्न करा." : null);
          }}
        >
          <KeyRound className="size-4" />
          पासवर्ड बदला
        </Button>
        {error !== null && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
