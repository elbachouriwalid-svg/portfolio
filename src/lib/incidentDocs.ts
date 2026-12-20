import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * PDF documents attached to Troubleshooting interventions.
 *
 * Stored in the existing public Supabase Storage bucket "documents", one folder per
 * intervention:  documents/incidents/<incident id>/<timestamp>_<file name>.pdf
 * No database column is needed — the folder IS the list (public read, authenticated
 * write, as set by supabase/storage_policies.sql).
 */
export const DOCS_BUCKET = "documents";
export const DOCS_ROOT = "incidents";
export const MAX_DOC_MB = 25;

export interface IncidentDoc {
  /** Storage object name (file name inside the intervention folder). */
  name: string;
  /** Full storage path, used for deletion. */
  path: string;
  /** Public URL. */
  url: string;
  /** Human title derived from the file name. */
  title: string;
  /** Size in bytes (0 if unknown). */
  size: number;
}

export const incidentFolder = (incidentId: string | number) => `${DOCS_ROOT}/${incidentId}`;

/** "1734700000000_Rapport_intervention-L3.pdf" → "Rapport intervention L3" */
export function docTitle(name: string) {
  return name
    .replace(/^\d{10,}_/, "")
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
}

export function formatBytes(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function safeFileName(name: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return base.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/_+/g, "_").slice(-120);
}

/** PDFs attached to one intervention, sorted by upload order. */
export async function listIncidentDocs(sb: SupabaseClient, incidentId: string | number): Promise<IncidentDoc[]> {
  const folder = incidentFolder(incidentId);
  const { data, error } = await sb.storage.from(DOCS_BUCKET).list(folder, {
    limit: 100,
    sortBy: { column: "name", order: "asc" },
  });
  if (error || !data) return [];
  return data
    .filter((o) => o.id && /\.pdf$/i.test(o.name))
    .map((o) => {
      const path = `${folder}/${o.name}`;
      return {
        name: o.name,
        path,
        url: sb.storage.from(DOCS_BUCKET).getPublicUrl(path).data.publicUrl,
        title: docTitle(o.name),
        size: Number((o.metadata as { size?: number } | null)?.size ?? 0),
      };
    });
}

/** Ids of the interventions that have at least one document (one request for the whole page). */
export async function listIncidentsWithDocs(sb: SupabaseClient): Promise<Set<string>> {
  const { data, error } = await sb.storage.from(DOCS_BUCKET).list(DOCS_ROOT, { limit: 1000 });
  if (error || !data) return new Set();
  // folders come back as entries without an id
  return new Set(data.filter((o) => !o.id).map((o) => o.name));
}

export async function uploadIncidentDoc(sb: SupabaseClient, incidentId: string | number, file: File) {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    throw new Error("Seuls les fichiers PDF sont acceptés.");
  }
  if (file.size > MAX_DOC_MB * 1024 * 1024) {
    throw new Error(`Fichier trop volumineux (max ${MAX_DOC_MB} Mo).`);
  }
  const name = safeFileName(file.name.replace(/\.pdf$/i, "")) + ".pdf";
  const path = `${incidentFolder(incidentId)}/${Date.now()}_${name}`;
  const { error } = await sb.storage.from(DOCS_BUCKET).upload(path, file, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw new Error(error.message || "Erreur Supabase Storage");
  return path;
}

export async function removeIncidentDocs(sb: SupabaseClient, paths: string[]) {
  if (!paths.length) return;
  const { error } = await sb.storage.from(DOCS_BUCKET).remove(paths);
  if (error) throw new Error(error.message);
}

/** Removes every document of an intervention (used when the intervention is deleted). */
export async function removeAllIncidentDocs(sb: SupabaseClient, incidentId: string | number) {
  const docs = await listIncidentDocs(sb, incidentId);
  await removeIncidentDocs(
    sb,
    docs.map((d) => d.path)
  );
}

/**
 * Link that really downloads the file. Browsers ignore the `download` attribute on
 * cross-origin links (they open the PDF instead); Supabase Storage honours `?download=`
 * by sending a Content-Disposition: attachment header.
 */
export function forceDownloadUrl(url: string) {
  if (!/\/storage\/v1\/object\/public\//.test(url)) return url;
  return url + (url.includes("?") ? "&" : "?") + "download=";
}
