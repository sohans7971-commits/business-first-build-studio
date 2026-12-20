import { useQuery } from "@tanstack/react-query";

import { lovable } from "@/integrations/lovable-client";
import { getStudentPhoto } from "@/lib/students-data";

/** The saved photo for a student, or nothing when the student has none. */
export function useStudentPhoto(path: string) {
  const { data: session } = lovable.auth.useSession();
  return useQuery({
    queryKey: ["student-photo", path],
    queryFn: () => getStudentPhoto(path),
    enabled: !!session && path !== "",
    staleTime: Infinity,
  });
}
