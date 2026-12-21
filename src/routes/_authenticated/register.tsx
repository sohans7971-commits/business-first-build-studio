import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Pencil, Search, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ChoiceSelect } from "@/components/choice-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useStudentPhoto } from "@/hooks/use-student-photo";
import { lovable } from "@/integrations/lovable-client";
import { LogoError } from "@/lib/logo";
import { fileToPassportPhoto } from "@/lib/photo";
import { dateInWords, formatDate, toEnglishDigits } from "@/lib/marathi";
import {
  DuplicateGrError,
  PAGE_SIZE,
  deleteStudent,
  downloadBlob,
  exportStudentsToExcel,
  ImportSaveError,
  importStudentsFromExcel,
  listStudents,
  saveStudent,
  type PhotoChange,
} from "@/lib/students-data";
import {
  CLASS_OPTIONS,
  FIELDS,
  GENDER_LABELS,
  LEAVING_REASONS,
  OTHER_REASON,
  emptyForm,
  formToInput,
  otherReasonText,
  reasonChoice,
  rowToForm,
  type FieldKey,
  type StudentForm,
  type StudentRow,
} from "@/lib/students";

const searchSchema = z.object({
  // A register number in the address arrives as a number.
  q: z.coerce.string().optional().catch(undefined),
  page: z.number().default(1).catch(1),
});

export const Route = createFileRoute("/_authenticated/register")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "प्रवेश व निर्गम रजिस्टर — शाळा व्यवस्थापन" },
      { name: "description", content: "विद्यार्थ्यांच्या नोंदी भरा, शोधा आणि एक्सेलमध्ये बॅकअप घ्या." },
      { property: "og:title", content: "प्रवेश व निर्गम रजिस्टर — शाळा व्यवस्थापन" },
      { property: "og:description", content: "विद्यार्थ्यांच्या नोंदी भरा, शोधा आणि एक्सेलमध्ये बॅकअप घ्या." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RegisterPage,
});

type PhotoDraft = { kind: "keep" } | { kind: "set"; blob: Blob; preview: string } | { kind: "remove" };

function RegisterPage() {
  const { q = "", page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: session } = lovable.auth.useSession();

  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState(q);
  const [toDelete, setToDelete] = useState<StudentRow | null>(null);
  const [busy, setBusy] = useState<"export" | "import" | null>(null);
  const [photo, setPhoto] = useState<PhotoDraft>({ kind: "keep" });
  const [savedPhotoPath, setSavedPhotoPath] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const savedPhoto = useStudentPhoto(photo.kind === "keep" ? savedPhotoPath : "");
  const photoPreview = photo.kind === "set" ? photo.preview : photo.kind === "keep" ? (savedPhoto.data ?? null) : null;
  const fileInput = useRef<HTMLInputElement>(null);
  const formTop = useRef<HTMLDivElement>(null);

  const currentPage = Math.max(1, page);
  const list = useQuery({
    queryKey: ["students", "list", q, currentPage],
    queryFn: () => listStudents(q, currentPage),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });
  const total = list.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["students"] });
  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFormError(null);
    setPhoto({ kind: "keep" });
    setSavedPhotoPath("");
    setPhotoError(null);
    if (photoInput.current) photoInput.current.value = "";
  };

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setPhoto({ kind: "set", ...(await fileToPassportPhoto(file)) });
      setPhotoError(null);
    } catch (error) {
      event.target.value = "";
      setPhotoError(error instanceof LogoError ? error.message : "फोटो तयार करता आला नाही.");
    }
  };

  const clearPhoto = () => {
    setPhoto(savedPhotoPath === "" ? { kind: "keep" } : { kind: "remove" });
    setPhotoError(null);
    if (photoInput.current) photoInput.current.value = "";
  };

  const save = useMutation({
    mutationFn: (vars: {
      input: Parameters<typeof saveStudent>[0];
      id: string | null;
      photo: PhotoChange;
      oldPhotoPath: string;
    }) => saveStudent(vars.input, vars.id, vars.photo, vars.oldPhotoPath),
    onSuccess: async (_data, vars) => {
      await refresh();
      toast.success(vars.id ? "नोंद दुरुस्त झाली." : "नवीन नोंद जतन झाली.");
      resetForm();
    },
    onError: (error) => {
      setFormError(error instanceof DuplicateGrError ? error.message : "नोंद जतन करता आली नाही. पुन्हा प्रयत्न करा.");
    },
  });

  const remove = useMutation({
    mutationFn: deleteStudent,
    onSuccess: async (_data, student) => {
      await refresh();
      if (editingId === student.id) resetForm();
      toast.success("नोंद काढून टाकली.");
    },
    onError: () => toast.error("नोंद काढता आली नाही."),
  });

  const setField = (key: FieldKey, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // Keep the date in words in step with the date, unless it was typed by hand.
      if (key === "dob" && (prev.dob_words === "" || prev.dob_words === dateInWords(prev.dob))) {
        next.dob_words = dateInWords(value);
      }
      return next;
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = formToInput(form);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setFormError(null);
    save.mutate({
      input: result.input,
      id: editingId,
      photo: photo.kind === "set" ? { kind: "set", blob: photo.blob } : { kind: photo.kind },
      oldPhotoPath: savedPhotoPath,
    });
  };

  const startEdit = (student: StudentRow) => {
    setForm(rowToForm(student));
    setEditingId(student.id);
    setFormError(null);
    setPhoto({ kind: "keep" });
    setSavedPhotoPath(student.photo_path);
    setPhotoError(null);
    if (photoInput.current) photoInput.current.value = "";
    formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const term = searchText.trim();
    void navigate({ to: ".", search: () => (term === "" ? { page: 1 } : { q: term, page: 1 }) });
  };

  const goToPage = (next: number) => {
    void navigate({ to: ".", search: (prev) => ({ ...prev, page: next }) });
  };

  const runExport = async () => {
    setBusy("export");
    try {
      const { blob, count } = await exportStudentsToExcel();
      downloadBlob(blob, "general-register.xlsx");
      toast.success(`${count} नोंदी एक्सेलमध्ये उतरवल्या.`);
    } catch {
      toast.error("एक्सेल फाईल तयार करता आली नाही.");
    } finally {
      setBusy(null);
    }
  };

  const runImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy("import");
    try {
      const result = await importStudentsFromExcel(file);
      if (result.missingHeaders.length > 0) {
        toast.error(`फाईलमध्ये हे रकाने सापडले नाहीत : ${result.missingHeaders.join(", ")}`);
        return;
      }
      await refresh();
      const rowList = (rows: number[]): string => `ओळ क्र. ${rows.slice(0, 10).join(", ")}${rows.length > 10 ? " …" : ""}`;
      const skipped =
        result.skippedRows.length > 0
          ? ` ${result.skippedRows.length} ओळी वगळल्या, कारण रजिस्टर क्रमांक किंवा नाव नाही (${rowList(result.skippedRows)}).`
          : "";
      const blanked =
        result.checkRows.length > 0
          ? ` ${result.checkRows.length} ओळींतील न वाचता आलेला आयडी किंवा तारीख रिकामी ठेवली (${rowList(result.checkRows)}).`
          : "";
      toast.success(`${result.saved} नोंदी एक्सेलमधून घेतल्या.${skipped}${blanked}`, { duration: 15_000 });
    } catch (error) {
      if (error instanceof ImportSaveError) {
        await refresh();
        toast.error(`सर्व नोंदी जतन करता आल्या नाहीत. ${error.saved} नोंदी जतन झाल्या. पुन्हा प्रयत्न करा.`);
      } else {
        toast.error("एक्सेल फाईल वाचता आली नाही. .xlsx फाईल निवडा.");
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl leading-snug font-bold">प्रवेश व निर्गम रजिस्टर</h1>
          <p className="mt-1 text-muted-foreground">जनरल रजिस्टर (GR)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void runExport()} disabled={busy !== null}>
            <Download className="size-4" />
            एक्सेलमध्ये उतरवा
          </Button>
          <Button variant="outline" onClick={() => fileInput.current?.click()} disabled={busy !== null}>
            <Upload className="size-4" />
            एक्सेलमधून घ्या
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx"
            className="hidden"
            aria-label="एक्सेल फाईल निवडा"
            onChange={(event) => void runImport(event)}
          />
        </div>
      </div>

      <Card ref={formTop} className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="text-lg">{editingId ? "नोंद दुरुस्त करा" : "नवीन विद्यार्थी नोंद"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FIELDS.map((field) => {
                const id = `field-${field.key}`;
                const wide = field.kind === "long" || field.key === "full_name" || field.key === "dob_words";
                return (
                  <div key={field.key} className={`space-y-1.5 ${wide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
                    <Label htmlFor={id}>{field.label}</Label>
                    {field.kind === "gender" ? (
                      <Select value={form.gender} onValueChange={(value) => setField("gender", value)}>
                        <SelectTrigger id={id}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(GENDER_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : field.kind === "class" ? (
                      <ChoiceSelect
                        id={id}
                        value={form[field.key]}
                        options={CLASS_OPTIONS}
                        onChange={(value) => setField(field.key, value)}
                      />
                    ) : field.kind === "reason" ? (
                      <div className="space-y-2">
                        <ChoiceSelect
                          id={id}
                          value={reasonChoice(form[field.key])}
                          options={[...LEAVING_REASONS, OTHER_REASON]}
                          onChange={(value) => setField(field.key, value)}
                        />
                        {reasonChoice(form[field.key]) === OTHER_REASON && (
                          <Input
                            aria-label="इतर कारण लिहा"
                            placeholder="इतर कारण लिहा"
                            value={otherReasonText(form[field.key])}
                            onChange={(event) =>
                              setField(field.key, event.target.value === "" ? OTHER_REASON : event.target.value)
                            }
                          />
                        )}
                      </div>
                    ) : field.kind === "long" ? (
                      <Textarea
                        id={id}
                        rows={2}
                        value={form[field.key]}
                        onChange={(event) => setField(field.key, event.target.value)}
                      />
                    ) : (
                      <Input
                        id={id}
                        type={field.kind === "date" ? "date" : "text"}
                        inputMode={field.kind === "number" || field.key === "aadhaar_no" ? "numeric" : undefined}
                        value={form[field.key]}
                        onChange={(event) => setField(field.key, event.target.value)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="student-photo">विद्यार्थ्याचा फोटो</Label>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-[90px] w-[70px] shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted text-center text-xs text-muted-foreground">
                  {photoPreview ? (
                    <img src={photoPreview} alt="विद्यार्थ्याच्या फोटोचे पूर्वदृश्य" className="size-full object-cover" />
                  ) : (
                    "फोटो नाही"
                  )}
                </div>
                <div className="min-w-0 space-y-2">
                  <Input
                    id="student-photo"
                    ref={photoInput}
                    type="file"
                    accept="image/*"
                    className="max-w-xs"
                    onChange={(event) => void choosePhoto(event)}
                  />
                  <p className="text-xs text-muted-foreground">
                    पासपोर्ट आकाराचा फोटो निवडा. हा फोटो बोनाफाईड प्रमाणपत्रावर येतो.
                  </p>
                  {photoPreview && (
                    <Button type="button" variant="outline" size="sm" onClick={clearPhoto}>
                      फोटो काढा
                    </Button>
                  )}
                </div>
              </div>
              {photoError && (
                <p role="alert" className="text-sm text-destructive">
                  {photoError}
                </p>
              )}
            </div>
            {formError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {formError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending}>
                {editingId ? "बदल जतन करा" : "नोंद जतन करा"}
              </Button>
              <Button type="button" variant="outline" onClick={resetForm}>
                {editingId ? "रद्द करा" : "फॉर्म रिकामा करा"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle className="text-lg">नोंदींची यादी</CardTitle>
          <form onSubmit={submitSearch} className="flex max-w-md gap-2">
            <Input
              aria-label="रजिस्टर क्रमांक किंवा नावाने शोधा"
              placeholder="रजिस्टर क्रमांक किंवा नावाने शोधा"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <Button type="submit" variant="secondary" className="shrink-0">
              <Search className="size-4" />
              शोधा
            </Button>
          </form>
        </CardHeader>
        <CardContent className="space-y-4">
          {list.isError && (
            <p role="alert" className="text-sm text-destructive">
              यादी दाखवता आली नाही. पान पुन्हा उघडा.
            </p>
          )}
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>रजि. क्र.</TableHead>
                  <TableHead>विद्यार्थ्याचे नाव</TableHead>
                  <TableHead>आईचे नाव</TableHead>
                  <TableHead>जन्मतारीख</TableHead>
                  <TableHead>प्रवेश दिनांक</TableHead>
                  <TableHead>इयत्ता</TableHead>
                  <TableHead>स्थिती</TableHead>
                  <TableHead className="text-right">कृती</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data?.rows.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium tabular-nums">{student.gr_no}</TableCell>
                    <TableCell className="min-w-48">{student.full_name}</TableCell>
                    <TableCell>{student.mother_name}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(student.dob)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(student.admission_date)}</TableCell>
                    <TableCell>{toEnglishDigits(student.leaving_date ? student.leaving_class : student.current_class)}</TableCell>
                    <TableCell>
                      {student.leaving_date ? (
                        <Badge variant="outline">शाळा सोडली</Badge>
                      ) : (
                        <Badge variant="secondary">शिकत आहे</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`${student.full_name} — नोंद दुरुस्त करा`}
                          onClick={() => startEdit(student)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`${student.full_name} — नोंद काढा`}
                          onClick={() => setToDelete(student)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {list.data && list.data.rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                      {q === "" ? "अजून एकही नोंद नाही. वरील फॉर्म भरून पहिली नोंद करा." : "कोणतीही नोंद सापडली नाही."}
                    </TableCell>
                  </TableRow>
                )}
                {!list.data && !list.isError && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                      यादी येत आहे…
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p>एकूण नोंदी : {total}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => goToPage(currentPage - 1)}>
                मागील
              </Button>
              <span>
                पान {currentPage} / {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= pageCount}
                onClick={() => goToPage(currentPage + 1)}
              >
                पुढील
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ही नोंद काढायची आहे का?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? `रजि. क्र. ${toDelete.gr_no} — ${toDelete.full_name}. ` : ""}
              काढलेली नोंद परत मिळणार नाही.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>रद्द करा</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toDelete) remove.mutate(toDelete);
                setToDelete(null);
              }}
            >
              नोंद काढा
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
