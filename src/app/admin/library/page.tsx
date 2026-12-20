"use client";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Edit2, Trash2, Save, X, Library, Upload, FileText, Lock, Globe, Eye, Loader2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PdfThumbnail } from "@/components/pdf/PdfThumbnail";
import { PdfViewer } from "@/components/pdf/PdfViewer";

const isPdf = (url: string) => /\.pdf(\?|$)/i.test(url);
/** Storage path of a file of the "documents" bucket, from its public URL (null if elsewhere). */
const storagePath = (url: string) => {
  const m = url.match(/\/storage\/v1\/object\/public\/documents\/(.+?)(\?|$)/);
  return m ? decodeURIComponent(m[1]) : null;
};
const MAX_MB = 50;

interface Document {
  id: string;
  title_fr: string;
  title_en: string;
  section: string;
  domain: string;
  file_url: string;
  file_size: string;
  access_type: string;
  description_fr: string;
  tags: string[];
}

const SECTIONS = ["Mes Recherches", "Livres", "Catalogues Machines", "Documents Formation"];
const DOMAINS = ["Automatisation", "Électrique", "Mécanique", "Électromécanique", "Hydraulique", "Pneumatique", "Réseaux Industriels", "Instrumentation", "Utilitaires"];

const BLANK: Omit<Document, "id"> = {
  title_fr: "", title_en: "", section: "Mes Recherches", domain: "Automatisation",
  file_url: "", file_size: "", access_type: "public", description_fr: "", tags: [],
};

const INPUT = { background: "rgba(7,9,12,0.8)", border: "1px solid rgba(22,119,255,0.2)", color: "white" };

export default function AdminLibraryPage() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Document, "id">>(BLANK);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [filterSection, setFilterSection] = useState("Tous");
  const [uploadError, setUploadError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await createClient().from("documents").select("*").order("created_at", { ascending: false });
    if (data) setDocs(data);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.title_fr) return;
    setSaving(true);
    const supabase = createClient();
    if (editId) {
      await supabase.from("documents").update({ ...form, updated_at: new Date().toISOString() }).eq("id", editId);
    } else {
      await supabase.from("documents").insert({ ...form });
    }
    await fetchData();
    setForm(BLANK); setEditId(null); setShowForm(false); setTagInput(""); setSaving(false);
  };

  const handleEdit = (d: Document) => {
    const { id, ...rest } = d;
    setForm(rest); setEditId(id); setShowForm(true); setTagInput("");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce document et son fichier ?")) return;
    const sb = createClient();
    const doc = docs.find((d) => d.id === id);
    const path = doc?.file_url ? storagePath(doc.file_url) : null;
    if (path) await sb.storage.from("documents").remove([path]).catch(() => {});
    await sb.from("documents").delete().eq("id", id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleFileUpload = async (file: File) => {
    setUploadError("");
    if (file.size > MAX_MB * 1024 * 1024) {
      setUploadError(`Fichier trop volumineux (max ${MAX_MB} Mo).`);
      return;
    }
    setUploading(true);
    const supabase = createClient();
    const safe = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "_");
    const path = `library/${Date.now()}_${safe}`;
    const { error } = await supabase.storage.from("documents").upload(path, file, {
      upsert: true,
      contentType: file.type || (isPdf(file.name) ? "application/pdf" : "application/octet-stream"),
    });
    if (error) {
      setUploadError(error.message || "Erreur d'upload Supabase Storage");
    } else {
      const { data: { publicUrl } } = supabase.storage.from("documents").getPublicUrl(path);
      const sizeMB = (file.size / 1024 / 1024).toFixed(1);
      setForm((f) => ({ ...f, file_url: publicUrl, file_size: `${sizeMB} MB` }));
    }
    setUploading(false);
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm({ ...form, tags: [...form.tags, t] });
      setTagInput("");
    }
  };

  const filtered = filterSection === "Tous" ? docs : docs.filter((d) => d.section === filterSection);

  const SECTION_COLOR: Record<string, string> = {
    "Mes Recherches": "#1677FF",
    "Livres": "#36C5F0",
    "Catalogues Machines": "#1677FF",
    "Documents Formation": "#22C55E",
  };

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="label-tag mb-2" style={{ color: "#22C55E" }}>◆ GESTION</div>
            <h1 className="heading-xl" style={{ color: "white", fontFamily: "var(--font-display)" }}>Bibliothèque</h1>
          </div>
          <button
            onClick={() => { setShowForm(!showForm); setEditId(null); setForm(BLANK); setTagInput(""); }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 hover:scale-105"
            style={{ background: "linear-gradient(135deg, #1677FF, #36C5F0)", color: "white" }}
          >
            <Plus size={16} /> Nouveau document
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-2xl mb-6"
            style={{ background: "rgba(13,16,21,0.9)", border: "1px solid rgba(22,119,255,0.25)" }}
          >
            <h2 className="font-bold text-lg mb-5" style={{ color: "white", fontFamily: "var(--font-display)" }}>
              {editId ? "Modifier le document" : "Nouveau document"}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div className="sm:col-span-2">
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>TITRE *</label>
                <input className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                  value={form.title_fr} onChange={(e) => setForm({ ...form, title_fr: e.target.value })}
                  placeholder="Titre du document..." />
              </div>
              <div>
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>SECTION</label>
                <select className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                  value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                  {SECTIONS.map((s) => <option key={s} value={s} style={{ background: "#07090C" }}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>DOMAINE TECHNIQUE</label>
                <select className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                  value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })}>
                  {DOMAINS.map((d) => <option key={d} value={d} style={{ background: "#07090C" }}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>ACCÈS</label>
                <div className="flex gap-2">
                  {[{ val: "public", label: "Public", icon: Globe, color: "#22C55E" },
                    { val: "restricted", label: "Restreint", icon: Lock, color: "#1677FF" }].map(({ val, label, icon: Icon, color }) => (
                    <button key={val} onClick={() => setForm({ ...form, access_type: val })}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all"
                      style={{
                        background: form.access_type === val ? `${color}20` : "rgba(7,9,12,0.8)",
                        border: `1px solid ${form.access_type === val ? color + "50" : "rgba(22,119,255,0.2)"}`,
                        color: form.access_type === val ? color : "#6F7A89",
                      }}>
                      <Icon size={14} /> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* File Upload */}
            <div className="mb-4">
              <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>FICHIER</label>
              {form.file_url ? (
                <div className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)" }}>
                  {isPdf(form.file_url) ? (
                    <button type="button" onClick={() => setPreview({ url: form.file_url, title: form.title_fr || "Aperçu" })}
                      className="w-12 flex-shrink-0 rounded overflow-hidden" style={{ border: "1px solid rgba(163,173,186,0.2)" }}
                      aria-label="Aperçu du PDF">
                      <PdfThumbnail url={form.file_url} />
                    </button>
                  ) : (
                    <FileText size={16} style={{ color: "#22C55E", flexShrink: 0 }} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs truncate" style={{ color: "#22C55E" }}>
                      {isPdf(form.file_url) ? "PDF chargé" : "Fichier chargé"} ({form.file_size})
                    </div>
                    {isPdf(form.file_url) && (
                      <button type="button" onClick={() => setPreview({ url: form.file_url, title: form.title_fr || "Aperçu" })}
                        className="mt-1 inline-flex items-center gap-1 text-xs" style={{ color: "#5AA9FF" }}>
                        <Eye size={12} /> Aperçu
                      </button>
                    )}
                  </div>
                  <button onClick={() => setForm({ ...form, file_url: "", file_size: "" })} style={{ color: "#EF4444" }} aria-label="Retirer le fichier">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div
                  className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all hover:opacity-80"
                  style={{ borderColor: dragging ? "#1677FF" : "rgba(22,119,255,0.3)", background: dragging ? "rgba(22,119,255,0.06)" : "transparent" }}
                  onClick={() => !uploading && document.getElementById("doc-upload")?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) handleFileUpload(f); }}
                >
                  {uploading
                    ? <Loader2 size={24} className="mx-auto mb-2 animate-spin" style={{ color: "#36C5F0" }} />
                    : <Upload size={24} className="mx-auto mb-2" style={{ color: dragging ? "#1677FF" : "#334155" }} />}
                  <p className="text-sm" style={{ color: "#6F7A89" }}>
                    {uploading ? "Upload en cours..." : dragging ? "Relâche pour ajouter" : "Glisser-déposer ou cliquer pour uploader le fichier"}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "#334155" }}>PDF (avec aperçu), ZIP, DOCX, XLSX, PPTX — Max {MAX_MB} MB</p>
                </div>
              )}
              {uploadError && (
                <div className="mt-2 flex items-start gap-2 px-3 py-2 rounded-lg text-xs"
                  style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#F87171" }}>
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" /> {uploadError}
                </div>
              )}
              <input id="doc-upload" type="file" accept=".pdf,.zip,.docx,.xlsx,.pptx" className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
            </div>

            <div className="mb-4">
              <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>DESCRIPTION</label>
              <textarea rows={3} className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none" style={INPUT}
                value={form.description_fr} onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
                placeholder="Description du document..." />
            </div>

            {/* Tags */}
            <div className="mb-5">
              <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>TAGS</label>
              <div className="flex gap-2 mb-2">
                <input className="flex-1 px-4 py-2 rounded-xl text-sm outline-none" style={INPUT}
                  value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  placeholder="Ajouter un tag..." />
                <button onClick={addTag} className="px-4 py-2 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(22,119,255,0.15)", border: "1px solid rgba(22,119,255,0.3)", color: "#36C5F0" }}>
                  Ajouter
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.tags.map((t) => (
                  <span key={t} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
                    style={{ background: "rgba(22,119,255,0.1)", color: "#36C5F0", border: "1px solid rgba(22,119,255,0.2)" }}>
                    {t}
                    <button onClick={() => setForm({ ...form, tags: form.tags.filter((x) => x !== t) })} style={{ color: "#EF4444" }}>
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving || !form.title_fr}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #1677FF, #36C5F0)", color: "white" }}>
                <Save size={14} /> {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
              <button onClick={() => { setShowForm(false); setEditId(null); }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#6F7A89" }}>
                <X size={14} /> Annuler
              </button>
            </div>
          </motion.div>
        )}

        {/* Filter */}
        <div className="flex flex-wrap gap-2 mb-5">
          {["Tous", ...SECTIONS].map((s) => (
            <button key={s} onClick={() => setFilterSection(s)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
              style={{
                background: filterSection === s ? "rgba(22,119,255,0.2)" : "rgba(13,16,21,0.7)",
                border: `1px solid ${filterSection === s ? "rgba(22,119,255,0.4)" : "rgba(22,119,255,0.1)"}`,
                color: filterSection === s ? "#36C5F0" : "#525C69",
              }}>
              {s}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="text-center py-16" style={{ color: "#334155" }}>Chargement...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 rounded-2xl" style={{ border: "1px dashed rgba(22,119,255,0.2)", color: "#334155" }}>
            <Library size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucun document dans cette section</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((d) => (
              <div key={d.id} className="flex items-center gap-4 p-4 rounded-xl"
                style={{ background: "rgba(13,16,21,0.7)", border: "1px solid rgba(22,119,255,0.1)" }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${SECTION_COLOR[d.section] || "#1677FF"}15`, border: `1px solid ${SECTION_COLOR[d.section] || "#1677FF"}25` }}>
                  <FileText size={15} style={{ color: SECTION_COLOR[d.section] || "#1677FF" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate" style={{ color: "white" }}>{d.title_fr}</div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="label-tag" style={{ color: SECTION_COLOR[d.section] || "#1677FF" }}>{d.section}</span>
                    <span className="label-tag" style={{ color: "#334155" }}>·</span>
                    <span className="label-tag" style={{ color: "#525C69" }}>{d.domain}</span>
                    {d.file_size && <><span className="label-tag" style={{ color: "#334155" }}>·</span>
                      <span className="label-tag" style={{ color: "#334155" }}>{d.file_size}</span></>}
                    <span className="flex items-center gap-1 label-tag" style={{ color: d.access_type === "public" ? "#22C55E" : "#1677FF" }}>
                      {d.access_type === "public" ? <Globe size={9} /> : <Lock size={9} />}
                      {d.access_type === "public" ? "Public" : "Restreint"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {d.file_url && isPdf(d.file_url) && (
                    <button onClick={() => setPreview({ url: d.file_url, title: d.title_fr })} className="w-8 h-8 flex items-center justify-center rounded-lg"
                      style={{ background: "rgba(255,106,26,0.1)", color: "#FF8A3D" }} aria-label={`Aperçu de ${d.title_fr}`}><Eye size={13} /></button>
                  )}
                  <button onClick={() => handleEdit(d)} className="w-8 h-8 flex items-center justify-center rounded-lg"
                    style={{ background: "rgba(22,119,255,0.1)", color: "#1677FF" }}><Edit2 size={13} /></button>
                  <button onClick={() => handleDelete(d.id)} className="w-8 h-8 flex items-center justify-center rounded-lg"
                    style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444" }}><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {preview && <PdfViewer docs={[preview]} index={0} onClose={() => setPreview(null)} />}
      </AnimatePresence>
    </AdminLayout>
  );
}
