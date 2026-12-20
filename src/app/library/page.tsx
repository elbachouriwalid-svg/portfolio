"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ParticleField } from "@/components/ui/ParticleField";
import { IndustrialBadge } from "@/components/ui/IndustrialBadge";
import { Search, Download, Lock, FileText, Book, Folder, BookOpen, Eye, Clock } from "lucide-react";
import { formatFileSize } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { PdfThumbnail } from "@/components/pdf/PdfThumbnail";
import { PdfViewer } from "@/components/pdf/PdfViewer";
import { forceDownloadUrl } from "@/lib/incidentDocs";

const SECTIONS = ["Tous", "Mes Recherches", "Livres", "Catalogues Machines", "Documents de Formation"];
/** preferred order of the domain filters; any other domain found in the data is appended */
const DOMAIN_ORDER = ["Automatisation", "Électrique", "Électromécanique", "Mécanique", "Hydraulique", "Pneumatique", "Réseaux", "Instrumentation", "Utilitaires"];

interface LibDoc {
  id: string | number;
  title_fr: string;
  section: string;
  domain: string;
  sizeLabel: string;
  date: string;
  access: "public" | "restricted";
  description_fr: string;
  tags: string[];
  /** only set for public documents */
  file_url: string | null;
}

/** Shown when the database is unreachable or still empty (no file attached). */
const STATIC_DOCUMENTS: LibDoc[] = [
  { id: 1, title_fr: "Guide de maintenance préventive — Moteurs asynchrones", section: "Mes Recherches", domain: "Électrique", sizeLabel: formatFileSize(2400000), date: "2024-03", access: "public", description_fr: "Guide complet des procédures de maintenance préventive des moteurs asynchrones triphasés.", tags: ["moteurs", "maintenance", "électrique"], file_url: null },
  { id: 2, title_fr: "Manuel TIA Portal V17 — Siemens", section: "Documents de Formation", domain: "Automatisation", sizeLabel: formatFileSize(15800000), date: "2023-09", access: "public", description_fr: "Manuel d'utilisation complet de TIA Portal V17 pour la programmation S7-1200/1500.", tags: ["Siemens", "TIA Portal", "automatisation", "API"], file_url: null },
  { id: 3, title_fr: "Catalogue ATV312 — Schneider Electric", section: "Catalogues Machines", domain: "Électrique", sizeLabel: formatFileSize(8200000), date: "2023-06", access: "public", description_fr: "Documentation technique complète du variateur de fréquence Schneider Altivar 312.", tags: ["variateur", "Schneider", "ATV312"], file_url: null },
  { id: 4, title_fr: "Réseaux Industriels Profinet — Analyse approfondie", section: "Mes Recherches", domain: "Réseaux", sizeLabel: formatFileSize(3600000), date: "2024-01", access: "restricted", description_fr: "Analyse technique des protocoles Profinet IO, configuration et diagnostic.", tags: ["Profinet", "réseaux", "Siemens"], file_url: null },
  { id: 5, title_fr: "Maintenance Industrielle — Livres de référence", section: "Livres", domain: "Mécanique", sizeLabel: formatFileSize(22000000), date: "2022-11", access: "restricted", description_fr: "Collection de références sur la maintenance industrielle et la fiabilité des équipements.", tags: ["maintenance", "mécanique", "fiabilité"], file_url: null },
  { id: 6, title_fr: "Hydraulique industrielle — Schémas & circuits", section: "Mes Recherches", domain: "Hydraulique", sizeLabel: formatFileSize(5100000), date: "2023-12", access: "public", description_fr: "Compilation de schémas hydrauliques et circuits types rencontrés en production.", tags: ["hydraulique", "schémas", "circuits"], file_url: null },
];

const SECTION_ICONS: Record<string, typeof FileText> = {
  "Mes Recherches": FileText,
  "Livres": Book,
  "Catalogues Machines": Folder,
  "Documents de Formation": BookOpen,
};

/* the admin uses slightly different labels — normalise them for the public filters */
const SECTION_ALIASES: Record<string, string> = { "Documents Formation": "Documents de Formation" };
const DOMAIN_ALIASES: Record<string, string> = { "Réseaux Industriels": "Réseaux" };

const isPdf = (url: string | null) => !!url && /\.pdf(\?|$)/i.test(url);

interface DbDoc {
  id: string;
  title_fr: string;
  section: string;
  domain: string;
  file_size: string | null;
  access_type: string;
  description_fr: string | null;
  tags: string[] | null;
  created_at: string;
}

export default function LibraryPage() {
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("Tous");
  const [domain, setDomain] = useState("Tous");
  const [documents, setDocuments] = useState<LibDoc[]>(STATIC_DOCUMENTS);
  const [viewer, setViewer] = useState<number | null>(null);

  /* documents from the admin (Supabase). File URLs are fetched for PUBLIC documents only,
     so a restricted document's file link is never sent to the page. */
  useEffect(() => {
    const sb = createClient();
    (async () => {
      const { data, error } = await sb
        .from("documents")
        .select("id,title_fr,section,domain,file_size,access_type,description_fr,tags,created_at")
        .order("created_at", { ascending: false });
      if (error || !data || data.length === 0) return;
      const { data: files } = await sb.from("documents").select("id,file_url").eq("access_type", "public");
      const urls = new Map((files ?? []).map((f: { id: string; file_url: string | null }) => [f.id, f.file_url || null]));
      setDocuments(
        (data as DbDoc[]).map((d) => ({
          id: d.id,
          title_fr: d.title_fr,
          section: SECTION_ALIASES[d.section] ?? d.section,
          domain: DOMAIN_ALIASES[d.domain] ?? d.domain,
          sizeLabel: d.file_size || "",
          date: (d.created_at || "").slice(0, 7),
          access: d.access_type === "restricted" ? "restricted" : "public",
          description_fr: d.description_fr || "",
          tags: d.tags || [],
          file_url: d.access_type === "restricted" ? null : urls.get(d.id) ?? null,
        }))
      );
    })();
  }, []);

  const domains = useMemo(() => {
    const present = new Set(documents.map((d) => d.domain));
    const ordered = DOMAIN_ORDER.filter((d) => present.has(d));
    const extra = [...present].filter((d) => !DOMAIN_ORDER.includes(d)).sort();
    return ["Tous", ...ordered, ...extra];
  }, [documents]);

  const filtered = documents.filter((doc) => {
    if (section !== "Tous" && doc.section !== section) return false;
    if (domain !== "Tous" && doc.domain !== domain) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${doc.title_fr} ${doc.description_fr} ${doc.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  /* the viewer can move between all previewable PDFs of the current selection */
  const pdfDocs = filtered.filter((d) => d.access === "public" && isPdf(d.file_url));
  const openViewer = (doc: LibDoc) => setViewer(pdfDocs.findIndex((d) => d.id === doc.id));

  return (
    <div>
      {/* Hero */}
      <section className="relative pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 industrial-grid opacity-25" />
        <ParticleField count={25} />
        <div className="container-portfolio relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="label-tag mb-4" style={{ color: "#FF8A3D" }}>◆ DOCUMENTATION</div>
            <h1 className="heading-hero mb-4" style={{ color: "white", fontFamily: "var(--font-display)" }}>
              Ma Bibliothèque Technique
            </h1>
            <p className="text-lg max-w-2xl" style={{ color: "#8B96A5" }}>
              Recherches personnelles, manuels techniques, catalogues et ressources de formation.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="sticky top-16 z-30 py-4" style={{ background: "rgba(7,9,12,0.95)", borderBottom: "1px solid rgba(90,169,255,0.1)" }}>
        <div className="container-portfolio space-y-3">
          {/* Search */}
          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#6F7A89" }} />
            <input
              type="text"
              placeholder="Rechercher un document..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-300"
              style={{
                background: "rgba(13,16,21,0.8)",
                border: "1px solid rgba(90,169,255,0.2)",
                color: "white",
              }}
            />
          </div>
          {/* Section / Domain filters */}
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex gap-1 flex-wrap">
              {SECTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSection(s)}
                  className="px-3 py-1 rounded-lg text-xs font-medium transition-all duration-200"
                  style={{
                    background: section === s ? "rgba(90,169,255,0.2)" : "transparent",
                    border: `1px solid ${section === s ? "rgba(90,169,255,0.5)" : "rgba(255,255,255,0.05)"}`,
                    color: section === s ? "#36C5F0" : "#6F7A89",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="w-px h-4" style={{ background: "rgba(255,255,255,0.1)" }} />
            <div className="flex gap-1 flex-wrap">
              {domains.map((d) => (
                <button
                  key={d}
                  onClick={() => setDomain(d)}
                  className="px-3 py-1 rounded-lg text-xs font-medium transition-all duration-200"
                  style={{
                    background: domain === d ? "rgba(255,106,26,0.15)" : "transparent",
                    border: `1px solid ${domain === d ? "rgba(255,106,26,0.4)" : "rgba(255,255,255,0.05)"}`,
                    color: domain === d ? "#36C5F0" : "#6F7A89",
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* List */}
      <section className="section-pad">
        <div className="container-portfolio">
          <div className="label-tag mb-6" style={{ color: "#6F7A89" }}>
            {filtered.length} document{filtered.length > 1 ? "s" : ""}
            {pdfDocs.length > 0 && ` · ${pdfDocs.length} aperçu${pdfDocs.length > 1 ? "s" : ""} PDF`}
          </div>

          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filtered.map((doc, i) => {
                const SectionIcon = SECTION_ICONS[doc.section] ?? FileText;
                const previewable = doc.access === "public" && isPdf(doc.file_url);
                return (
                  <motion.div
                    key={doc.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: i * 0.04, duration: 0.4 }}
                    className="flex items-center gap-4 p-4 rounded-xl card-hover"
                    style={{
                      background: "rgba(13,16,21,0.6)",
                      border: "1px solid rgba(90,169,255,0.1)",
                    }}
                  >
                    {/* First-page preview (PDF) or section icon */}
                    {previewable ? (
                      <button
                        type="button"
                        onClick={() => openViewer(doc)}
                        className="relative w-12 sm:w-14 flex-shrink-0 rounded-md overflow-hidden group focus:outline-none focus-visible:ring-2"
                        style={{ border: "1px solid rgba(163,173,186,0.18)" }}
                        aria-label={`Aperçu : ${doc.title_fr}`}
                      >
                        <PdfThumbnail url={doc.file_url!} />
                        <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          style={{ background: "rgba(7,9,12,0.55)" }}>
                          <Eye size={15} style={{ color: "#fff" }} />
                        </span>
                      </button>
                    ) : (
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: "rgba(90,169,255,0.1)", border: "1px solid rgba(90,169,255,0.2)" }}
                      >
                        <SectionIcon size={16} style={{ color: "#5AA9FF" }} />
                      </div>
                    )}

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm mb-1 line-clamp-2" style={{ color: "white" }}>
                        {doc.title_fr}
                      </div>
                      {doc.description_fr && (
                        <p className="hidden sm:block text-xs mb-1.5 truncate" style={{ color: "#6F7A89" }}>{doc.description_fr}</p>
                      )}
                      <div className="flex gap-2 flex-wrap items-center">
                        <IndustrialBadge>{doc.section}</IndustrialBadge>
                        <IndustrialBadge>{doc.domain}</IndustrialBadge>
                        {previewable && (
                          <span className="px-1.5 py-0.5 rounded text-[0.6rem] font-bold tracking-wider" style={{ background: "#FF6A1A", color: "#fff" }}>PDF</span>
                        )}
                        <span className="text-xs" style={{ color: "#525C69" }}>
                          {[doc.sizeLabel, doc.date].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    {doc.access === "restricted" ? (
                      <div
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium flex-shrink-0"
                        style={{ background: "rgba(255,106,26,0.06)", border: "1px solid rgba(255,106,26,0.2)", color: "#FF6A1A" }}
                      >
                        <Lock size={13} />
                        <span className="hidden sm:inline">Accès restreint</span>
                      </div>
                    ) : doc.file_url ? (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {previewable && (
                          <button
                            type="button"
                            onClick={() => openViewer(doc)}
                            className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-300 hover:scale-105"
                            style={{ background: "rgba(255,106,26,0.12)", border: "1px solid rgba(255,106,26,0.35)", color: "#FF8A3D" }}
                            aria-label={`Aperçu de ${doc.title_fr}`}
                          >
                            <Eye size={13} />
                            <span className="hidden sm:inline">Aperçu</span>
                          </button>
                        )}
                        <a
                          href={forceDownloadUrl(doc.file_url)}
                          download
                          className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-300 hover:scale-105"
                          style={{ background: "rgba(90,169,255,0.12)", border: "1px solid rgba(90,169,255,0.3)", color: "#36C5F0" }}
                          aria-label={`Télécharger ${doc.title_fr}`}
                        >
                          <Download size={13} />
                          <span className="hidden sm:inline">Télécharger</span>
                        </a>
                      </div>
                    ) : (
                      <div
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium flex-shrink-0"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(163,173,186,0.12)", color: "#6F7A89" }}
                      >
                        <Clock size={13} />
                        <span className="hidden sm:inline">Bientôt disponible</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {viewer !== null && viewer >= 0 && pdfDocs.length > 0 && (
          <PdfViewer
            docs={pdfDocs.map((d) => ({ url: d.file_url!, title: d.title_fr }))}
            index={Math.min(viewer, pdfDocs.length - 1)}
            onClose={() => setViewer(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
