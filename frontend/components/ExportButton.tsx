"use client";

import { useState } from "react";

import { Button } from "@/components/ui";
import { IconDownload } from "@/components/ui/icons";
import { ApiError, downloadFile } from "@/lib/api";

/** Button „Als CSV exportieren“ für Terminanfragen, Rückrufwünsche oder Gespräche (öffnet in Excel). */
export function ExportButton({ kind }: { kind: "terminanfragen" | "rueckrufe" | "gespraeche" }) {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      await downloadFile(`/api/export/${kind}.csv`, `${kind}.csv`);
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "Export fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="secondary"
      onClick={run}
      disabled={busy}
      title="Alle Einträge als CSV-Datei (für Excel) herunterladen"
    >
      <IconDownload className="h-4 w-4" />
      {busy ? "Wird erstellt …" : "CSV-Export"}
    </Button>
  );
}
