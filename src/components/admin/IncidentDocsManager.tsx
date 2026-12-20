"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Upload, FileText, Trash2, Eye, Loader2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  listIncidentDocs,
  uploadIncidentDoc,
  removeIncidentDocs,
  formatBytes,
  MAX_DOC_MB,
  type IncidentDoc,
} from "@/lib/incidentDocs";
import { PdfViewer } from "@/components/pdf/PdfViewer";

/**
 * Admin block: PDF documents of one intervention (rapports, schémas, fiches…).
 * Several files at once, drag & drop, per-file status, preview and deletion.
 */
export function IncidentDocsManager({ incidentId }: { incidentId: string }) {
  const [docs, setDocs] = useState<IncidentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<{ name: string; state: "uploading" | "error"; error?: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setDocs(await listIncidentDocs(createClient(), incidentId));
    setLoading(false);
  }, [incidentId]);

  useEffect(() => {
    setLoading(true);
    refresh();
  }, [refresh]);

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    const sb = createClient();
    setQueue(list.map((f) => ({ name: f.name, state: "uploading" })));
    const results = await Promise.all(
      list.map(async (f) => {
        try {
          await uploadIncidentDoc(sb, incidentId, f);
          return null;
        } catch (e) {
          return { name: f.name, state: "error" as const, error: e instanceof Error ? e.message : "Erreur inconnue" };
        }
      })
    );
    setQueue(results.filter((r): r is NonNullable<typeof r> => r !== null));
    await refresh();
  };

  const remove = async (doc: IncidentDoc) => {
    if (!confirm(`Supprimer « ${doc.title} » ?`)) return;
    try {
      await removeIncidentDocs(createClient(), [doc.path]);
      setDocs((d) => d.filter((x) => x.path !== doc.path));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Suppression impossible");
    }
  };

  const uploading = queue.some((q) => q.state === "uploading");

  return (
    <div className="mb-5">
      <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>DOCUMENTS PDF (rapports, schémas, fiches…)</label>

      {/* drop zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
        className="rounded-xl p-5 text-center cursor-pointer transition-colors duration-200"
        style={{
          border: `2px dashed ${dragging ? "#1677FF" : "rgba(22,119,255,0.25)"}`,
          background: dragging ? "rgba(22,119,255,0.06)" : "transparent",
        }}
      >
        {uploading ? (
          <Loader2 size={20} className="mx-auto mb-2 animate-spin" style={{ color: "#36C5F0" }} />
        ) : (
          <Upload size={20} className="mx-auto mb-2" style={{ color: dragging ? "#1677FF" : "#6F7A89" }} />
        )}
        <p className="text-sm font-medium" style={{ color: "#94A3B8" }}>
          {uploading ? "Envoi en cours…" : dragging ? "Relâche pour ajouter" : "Ajouter des PDF"}
        </p>
        <p className="text-xs mt-0.5" style={{ color: "#525C69" }}>
          Glisser-déposer ou cliquer · plusieurs fichiers possibles · max {MAX_DOC_MB} Mo chacun
        </p>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {/* errors */}
      <AnimatePresence>
        {queue
          .filter((q) => q.state === "error")
          .map((q) => (
            <motion.div
              key={q.name}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-2 flex items-start gap-2 px-3 py-2 rounded-lg text-xs"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#F87171" }}
            >
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>
                <strong>{q.name}</strong> — {q.error}
              </span>
            </motion.div>
          ))}
      </AnimatePresence>

      {/* list */}
      <div className="mt-3 space-y-2">
        {loading ? (
          <div className="text-xs" style={{ color: "#525C69" }}>Chargement des documents…</div>
        ) : docs.length === 0 ? (
          <div className="text-xs" style={{ color: "#525C69" }}>Aucun document pour cette intervention.</div>
        ) : (
          docs.map((d, i) => (
            <div
              key={d.path}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
              style={{ background: "rgba(7,9,12,0.6)", border: "1px solid rgba(22,119,255,0.12)" }}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(255,106,26,0.1)", border: "1px solid rgba(255,106,26,0.25)" }}>
                <FileText size={14} style={{ color: "#FF8A3D" }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm truncate" style={{ color: "white" }}>{d.title}</div>
                <div className="text-xs" style={{ color: "#525C69" }}>{formatBytes(d.size) || "PDF"}</div>
              </div>
              <button type="button" onClick={() => setPreview(i)} className="w-8 h-8 flex items-center justify-center rounded-lg"
                style={{ background: "rgba(22,119,255,0.1)", color: "#5AA9FF" }} aria-label={`Aperçu de ${d.title}`}>
                <Eye size={13} />
              </button>
              <button type="button" onClick={() => remove(d)} className="w-8 h-8 flex items-center justify-center rounded-lg"
                style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444" }} aria-label={`Supprimer ${d.title}`}>
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>

      <AnimatePresence>
        {preview !== null && docs.length > 0 && (
          <PdfViewer docs={docs.map((d) => ({ url: d.url, title: d.title }))} index={Math.min(preview, docs.length - 1)} onClose={() => setPreview(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
