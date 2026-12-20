import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { issueCertificate, type CertificateRecord } from "@/lib/students-data";
import { verifyLink } from "@/lib/students";

/**
 * Gives the certificate on screen its own QR code, and records the printed details
 * just before printing so the QR code can be checked later.
 */
export function useCertificate(snapshot: CertificateRecord | null) {
  const [busy, setBusy] = useState(false);
  const recorded = useRef(new Set<string>());
  // A fresh code whenever the printed details change, so an old QR never shows new details.
  const id = useMemo(() => (snapshot ? crypto.randomUUID() : null), [snapshot]);
  const verifyUrl = id && typeof window !== "undefined" ? verifyLink(window.location.origin, id) : null;

  const print = async () => {
    if (!snapshot || !id) return;
    if (!recorded.current.has(id)) {
      setBusy(true);
      try {
        await issueCertificate(id, snapshot);
        recorded.current.add(id);
      } catch {
        toast.error("QR कोडची नोंद करता आली नाही. पुन्हा प्रयत्न करा.");
        return;
      } finally {
        setBusy(false);
      }
    }
    window.print();
  };

  return { verifyUrl, print, busy };
}
