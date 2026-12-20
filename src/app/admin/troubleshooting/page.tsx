"use client";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, Save, X, ChevronDown, ChevronUp, Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IncidentDocsManager } from "@/components/admin/IncidentDocsManager";
import { removeAllIncidentDocs } from "@/lib/incidentDocs";

interface Incident {
  id: string;
  title_fr: string;
  domain: string;
  criticality: string;
  status: string;
  site: string;
  downtime: number;
  symptoms_fr: string;
  root_cause_fr: string;
  solution_fr: string;
  lessons_fr: string;
}

const DOMAINS = ["Électrique", "Automatisation", "Réseaux", "Mécanique", "Électromécanique", "Pneumatique", "Hydraulique", "Instrumentation", "Utilitaires"];
const CRITS = ["critical", "major", "medium", "minor"];
const SITES = ["SICDA", "IMACAB"];
const STATUSES = ["resolved", "in_progress", "observation"];
const CRIT_COLOR: Record<string, string> = { critical: "#EF4444", major: "#F97316", medium: "#EAB308", minor: "#22C55E" };
const CRIT_LABEL: Record<string, string> = { critical: "Critique", major: "Majeur", medium: "Modéré", minor: "Mineur" };
const STATUS_LABEL: Record<string, string> = { resolved: "Résolu", in_progress: "En cours", observation: "Observation" };
const STATUS_COLOR: Record<string, string> = { resolved: "#22C55E", in_progress: "#1677FF", observation: "#EAB308" };

const BLANK: Omit<Incident, "id"> = {
  title_fr: "", domain: "Électrique", criticality: "major", status: "resolved",
  site: "IMACAB", downtime: 0, symptoms_fr: "", root_cause_fr: "", solution_fr: "", lessons_fr: "",
};

const INPUT = { background: "rgba(7,9,12,0.8)", border: "1px solid rgba(22,119,255,0.2)", color: "white" };

export default function AdminTroubleshootingPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Incident, "id">>(BLANK);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await createClient().from("incidents").select("*").order("created_at", { ascending: false });
    if (data) setIncidents(data);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.title_fr) return;
    setSaving(true);
    const supabase = createClient();
    if (editId) {
      await supabase.from("incidents").update({ ...form, updated_at: new Date().toISOString() }).eq("id", editId);
    } else {
      // a new intervention stays open in edit mode so its PDF documents can be added right away
      const { data } = await supabase.from("incidents").insert({ ...form }).select("id").single();
      await fetchData();
      setSaving(false);
      if (data?.id) {
        setEditId(data.id);
        setNotice("Intervention créée — vous pouvez maintenant y joindre des documents PDF.");
        return;
      }
      setForm(BLANK); setShowForm(false);
      return;
    }
    await fetchData();
    setForm(BLANK); setEditId(null); setShowForm(false); setSaving(false); setNotice("");
  };

  const handleEdit = (inc: Incident) => {
    const { id, ...rest } = inc;
    setForm(rest); setEditId(id); setShowForm(true); setNotice("");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette intervention et ses documents PDF ?")) return;
    const sb = createClient();
    await removeAllIncidentDocs(sb, id).catch(() => {}); // documents first; the intervention is deleted anyway
    await sb.from("incidents").delete().eq("id", id);
    setIncidents((prev) => prev.filter((i) => i.id !== id));
  };

  const SELECT_FIELDS = [
    { key: "domain", label: "DOMAINE", options: DOMAINS, display: undefined },
    { key: "criticality", label: "CRITICITÉ", options: CRITS, display: CRIT_LABEL },
    { key: "site", label: "SITE", options: SITES, display: undefined },
    { key: "status", label: "STATUT", options: STATUSES, display: STATUS_LABEL },
  ];

  const TEXT_AREAS = [
    { key: "symptoms_fr", label: "SYMPTÔMES" },
    { key: "root_cause_fr", label: "CAUSE RACINE" },
    { key: "solution_fr", label: "SOLUTION IMPLÉMENTÉE" },
    { key: "lessons_fr", label: "LEÇONS APPRISES" },
  ];

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="label-tag mb-2" style={{ color: "#1677FF" }}>◆ GESTION</div>
            <h1 className="heading-xl" style={{ color: "white", fontFamily: "var(--font-display)" }}>Troubleshooting</h1>
          </div>
          <button
            onClick={() => { setShowForm(!showForm); setEditId(null); setForm(BLANK); setNotice(""); }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 hover:scale-105"
            style={{ background: "linear-gradient(135deg, #1677FF, #36C5F0)", color: "white" }}
          >
            <Plus size={16} /> Nouvelle intervention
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
              {editId ? "Modifier l'intervention" : "Nouvelle intervention"}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div className="sm:col-span-2">
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>TITRE *</label>
                <input className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                  value={form.title_fr} onChange={(e) => setForm({ ...form, title_fr: e.target.value })}
                  placeholder="Titre de l'intervention..." />
              </div>

              {SELECT_FIELDS.map(({ key, label, options, display }) => (
                <div key={key}>
                  <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>{label}</label>
                  <select className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                    value={form[key as keyof typeof form] as string}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
                    {options.map((o) => (
                      <option key={o} value={o} style={{ background: "#07090C" }}>
                        {display ? display[o] : o}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              <div>
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>TEMPS D'ARRÊT (min)</label>
                <input type="number" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={INPUT}
                  value={form.downtime} onChange={(e) => setForm({ ...form, downtime: parseInt(e.target.value) || 0 })} />
              </div>
            </div>

            {TEXT_AREAS.map(({ key, label }) => (
              <div key={key} className="mb-4">
                <label className="label-tag block mb-1.5" style={{ color: "#525C69" }}>{label}</label>
                <textarea rows={3} className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none" style={INPUT}
                  value={form[key as keyof typeof form] as string}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  placeholder={`Décrire...`} />
              </div>
            ))}

            {notice && (
              <div className="mb-4 px-4 py-2.5 rounded-xl text-xs"
                style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: "#4ADE80" }}>
                {notice}
              </div>
            )}

            {editId ? (
              <IncidentDocsManager incidentId={editId} />
            ) : (
              <div className="mb-5 px-4 py-3 rounded-xl text-xs"
                style={{ background: "rgba(22,119,255,0.06)", border: "1px dashed rgba(22,119,255,0.25)", color: "#8B96A5" }}>
                Documents PDF : enregistrez d&apos;abord l&apos;intervention, vous pourrez ensuite y joindre vos rapports et schémas.
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving || !form.title_fr}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #1677FF, #36C5F0)", color: "white" }}>
                <Save size={14} /> {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
              <button onClick={() => { setShowForm(false); setEditId(null); setNotice(""); }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#6F7A89" }}>
                <X size={14} /> Annuler
              </button>
            </div>
          </motion.div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-16" style={{ color: "#334155" }}>Chargement des interventions...</div>
        ) : incidents.length === 0 ? (
          <div className="text-center py-16 rounded-2xl" style={{ border: "1px dashed rgba(22,119,255,0.2)", color: "#334155" }}>
            <Wrench size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucune intervention documentée</p>
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div key={inc.id} className="rounded-2xl overflow-hidden"
                style={{ background: "rgba(13,16,21,0.7)", border: "1px solid rgba(22,119,255,0.1)" }}>
                <div className="flex items-center gap-4 p-4 cursor-pointer"
                  onClick={() => setExpandedId(expandedId === inc.id ? null : inc.id)}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CRIT_COLOR[inc.criticality] }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: "white" }}>{inc.title_fr}</div>
                    <div className="flex gap-2 mt-0.5 flex-wrap">
                      <span className="label-tag" style={{ color: "#525C69" }}>{inc.domain}</span>
                      <span className="label-tag" style={{ color: "#525C69" }}>·</span>
                      <span className="label-tag" style={{ color: "#525C69" }}>{inc.site}</span>
                      <span className="label-tag" style={{ color: "#525C69" }}>·</span>
                      <span className="label-tag" style={{ color: CRIT_COLOR[inc.criticality] }}>{CRIT_LABEL[inc.criticality]}</span>
                      <span className="label-tag" style={{ color: "#525C69" }}>·</span>
                      <span className="label-tag" style={{ color: STATUS_COLOR[inc.status] }}>{STATUS_LABEL[inc.status]}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(inc); }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg"
                      style={{ background: "rgba(22,119,255,0.1)", color: "#1677FF" }}><Edit2 size={13} /></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(inc.id); }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg"
                      style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444" }}><Trash2 size={13} /></button>
                    {expandedId === inc.id
                      ? <ChevronUp size={14} style={{ color: "#525C69" }} />
                      : <ChevronDown size={14} style={{ color: "#525C69" }} />}
                  </div>
                </div>

                {expandedId === inc.id && (
                  <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(22,119,255,0.08)" }}>
                    {[
                      { l: "Symptômes", v: inc.symptoms_fr },
                      { l: "Cause racine", v: inc.root_cause_fr },
                      { l: "Solution", v: inc.solution_fr },
                      { l: "Leçons apprises", v: inc.lessons_fr },
                    ].map(({ l, v }) => v ? (
                      <div key={l} className="pt-3">
                        <div className="label-tag mb-1" style={{ color: "#334155" }}>{l.toUpperCase()}</div>
                        <p className="text-sm leading-relaxed" style={{ color: "#6F7A89" }}>{v}</p>
                      </div>
                    ) : null)}
                    <div className="pt-2">
                      <div className="label-tag mb-1" style={{ color: "#334155" }}>TEMPS D'ARRÊT</div>
                      <p className="text-sm" style={{ color: "#6F7A89" }}>{inc.downtime} minutes</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
