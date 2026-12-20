import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable-client";
import { toMarathiDigits } from "@/lib/marathi";
import { findStudents } from "@/lib/students-data";
import type { StudentRow } from "@/lib/students";

type Props = {
  label: string;
  selectedId: string | null;
  onPick: (student: StudentRow) => void;
};

export function StudentPicker({ label, selectedId, onPick }: Props) {
  const { data: session } = lovable.auth.useSession();
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const results = useQuery({
    queryKey: ["students", "find", term],
    queryFn: () => findStudents(term),
    enabled: !!session && term !== "",
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTerm(text.trim());
  };

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="space-y-2">
        <Label htmlFor="student-search">{label}</Label>
        <div className="flex gap-2">
          <Input
            id="student-search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="उदा. १२५ किंवा नाव"
          />
          <Button type="submit" className="shrink-0">
            <Search className="size-4" />
            शोधा
          </Button>
        </div>
      </form>
      {results.isError && (
        <p role="alert" className="text-sm text-destructive">
          शोध घेता आला नाही. पुन्हा प्रयत्न करा.
        </p>
      )}
      {results.isFetching && <p className="text-sm text-muted-foreground">शोधत आहे…</p>}
      {results.data && results.data.length === 0 && (
        <p className="text-sm text-muted-foreground">कोणतीही नोंद सापडली नाही.</p>
      )}
      {results.data && results.data.length > 0 && (
        <ul className="divide-y rounded-md border bg-card">
          {results.data.map((student) => (
            <li key={student.id}>
              <button
                type="button"
                onClick={() => onPick(student)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-accent ${
                  selectedId === student.id ? "bg-secondary font-medium" : ""
                }`}
              >
                <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs tabular-nums">
                  {toMarathiDigits(student.gr_no)}
                </span>
                <span className="min-w-0 truncate">{student.full_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
