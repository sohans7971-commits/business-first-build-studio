import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { School } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";

import { SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";

const searchSchema = z.object({
  error: z.string().optional(),
  error_description: z.string().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "शाळा व्यवस्थापन — प्रवेश" },
      { name: "description", content: "शाळेच्या कर्मचाऱ्यांसाठी जनरल रजिस्टर व दाखले. प्रवेश करून काम सुरू करा." },
      { property: "og:title", content: "शाळा व्यवस्थापन — प्रवेश" },
      { property: "og:description", content: "शाळेच्या कर्मचाऱ्यांसाठी जनरल रजिस्टर व दाखले. प्रवेश करून काम सुरू करा." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: session } = lovable.auth.useSession();

  useEffect(() => {
    if (session) void navigate({ to: "/dashboard" });
  }, [session, navigate]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-lg">
        <span className="flex size-14 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <School className="size-7" />
        </span>
        <h1 className="mt-6 text-3xl leading-snug font-bold text-foreground">शाळा व्यवस्थापन</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          जनरल रजिस्टर, शाळा सोडल्याचा दाखला आणि बोनाफाईड प्रमाणपत्र — एकाच ठिकाणी.
        </p>
        <div className="mt-6 h-1 w-16 rounded-full bg-saffron" />
        {search.error && (
          <div role="alert" className="mt-6 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
            <p className="font-medium text-destructive">प्रवेश पूर्ण झाला नाही.</p>
            {search.error_description && <p className="mt-1 text-foreground">{search.error_description}</p>}
          </div>
        )}
        <SignInButtons
          locale="mr"
          callbackURL="/dashboard"
          errorCallbackURL="/"
          showSignUp={false}
          className="mt-6 flex flex-wrap items-center gap-2"
        />
        <p className="mt-4 text-sm text-muted-foreground">
          ई-मेल व पासवर्ड वापरून प्रवेश करा. फक्त शाळेने खाते दिलेले कर्मचारी प्रवेश करू शकतात.
        </p>
      </div>
    </main>
  );
}
