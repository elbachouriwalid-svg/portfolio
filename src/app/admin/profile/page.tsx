"use client";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Save, User, Phone, Mail, Linkedin, MapPin, Eye, Target, CheckCircle, AlertCircle, Upload } from "lucide-react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { FileUpload } from "@/components/ui/FileUpload";

interface ProfileData {
  id?: string;
  vision_fr: string;
  vision_en: string;
  objectives_fr: string;
  objectives_en: string;
  phone: string;
  email: string;
  linkedin: string;
  location: string;
  portrait_url: string;
}

const DEFAULTS: ProfileData = {
  vision_fr: "Technicien électromécanique industriel avec une expertise terrain acquise dans des environnements de production exigeants.",
  vision_en: "Industrial electromechanical technician with field expertise acquired in demanding production environments.",
  objectives_fr: "Contribuer à l'évolution vers l'Industrie 4.0 en combinant expertise technique traditionnelle et adoption des technologies intelligentes.",
  objectives_en: "Contribute to the evolution towards Industry 4.0 by combining traditional technical expertise with smart technology adoption.",
  phone: "+212 6XX XXX XXX",
  email: "walid.elbachouri@email.com",
  linkedin: "linkedin.com/in/walid-el-bachouri",
  location: "Maroc",
  portrait_url: "",
};

const TA = "w-full px-4 py-3 rounded-xl text-sm outline-none resize-none";
const IS = { background: "rgba(7,9,12,0.8)", border: "1px solid rgba(22,119,255,0.2)", color: "white", lineHeight: 1.7 };

export default function AdminProfilePage() {
  const [form, setForm] = useState<ProfileData>(DEFAULTS);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    setLoading(true);
    const { data } = await createClient().from("profile").select("*").limit(1).maybeSingle();
    if (data) {
      setProfileId(data.id);
      setForm({
        vision_fr: data.vision_fr || DEFAULTS.vision_fr,
        vision_en: data.vision_en || DEFAULTS.vision_en,
        objectives_fr: data.objectives_fr || DEFAULTS.objectives_fr,
        objectives_en: data.objectives_en || DEFAULTS.objectives_en,
        phone: data.phone || DEFAULTS.phone,
        email: data.email || DEFAULTS.email,
        linkedin: data.linkedin || DEFAULTS.linkedin,
        location: data.location || DEFAULTS.location,
        portrait_url: data.portrait_url || "",
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true); setStatus("idle");
    const payload = { ...form, updated_at: new Date().toISOString() };
    const sb = createClient();
    const { error } = profileId
      ? await sb.from("profile").update(payload).eq("id", profileId)
      : await sb.from("profile").insert(payload);
    setStatus(error ? "error" : "success");
    setSaving(false);
    if (!error) { await fetchProfile(); setTimeout(() => setStatus("idle"), 3000); }
  };

  if (loading) return <AdminLayout><div className="text-center py-20" style={{ color: "#334155" }}>Chargement...</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <div className="label-tag mb-2" style={{ color: "#1677FF" }}>◆ GESTION</div>
          <h1 className="heading-xl" style={{ color: "white", fontFamily: "var(--font-display)" }}>Profil & Contact</h1>
        </div>

        <div className="space-y-6">
          {/* Portrait */}
          <div className="p-6 rounded-2xl" style={{ background: "rgba(13,16,21,0.8)", border: "1px solid rgba(22,119,255,0.15)" }}>
            <div className="flex items-center gap-2 mb-5">
              <Upload size={18} style={{ color: "#22C55E" }} />
              <h2 className="font-bold" style={{ color: "white", fontFamily: "var(--font-display)" }}>Photo Portrait</h2>
              <span className="label-tag ml-2" style={{ color: "#525C69" }}>Apparaît dans le héro de la page d&apos;accueil</span>
            </div>

            <FileUpload
              bucket="images"
              storagePath="portrait/portrait.jpg"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              maxSizeMB={5}
              currentUrl={form.portrait_url || null}
              label="Cliquer ou glisser votre photo portrait"
              hint="JPG, PNG, WebP · Format portrait recommandé (4:5) · Max 5 MB"
              accentColor="#22C55E"
              previewType="image"
              onUploadComplete={(url) => setForm(f => ({ ...f, portrait_url: url }))}
            />
          </div>

          {/* Vision */}
          <div className="p-6 rounded-2xl" style={{ background: "rgba(13,16,21,0.8)", border: "1px solid rgba(22,119,255,0.15)" }}>
            <div className="flex items-center gap-2 mb-5">
              <Eye size={18} style={{ color: "#1677FF" }} />
              <h2 className="font-bold" style={{ color: "white", fontFamily: "var(--font-display)" }}>Vision Professionnelle</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label-tag block mb-2" style={{ color: "#525C69" }}>VISION (FRANÇAIS)</label>
                <textarea rows={5} className={TA} style={IS} value={form.vision_fr} onChange={(e) => setForm({ ...form, vision_fr: e.target.value })} />
              </div>
              <div>
                <label className="label-tag block mb-2" style={{ color: "#525C69" }}>VISION (ENGLISH)</label>
                <textarea rows={5} className={TA} style={IS} value={form.vision_en} onChange={(e) => setForm({ ...form, vision_en: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Objectives */}
          <div className="p-6 rounded-2xl" style={{ background: "rgba(13,16,21,0.8)", border: "1px solid rgba(22,119,255,0.15)" }}>
            <div className="flex items-center gap-2 mb-5">
              <Target size={18} style={{ color: "#1677FF" }} />
              <h2 className="font-bold" style={{ color: "white", fontFamily: "var(--font-display)" }}>Objectifs</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label-tag block mb-2" style={{ color: "#525C69" }}>OBJECTIFS (FRANÇAIS)</label>
                <textarea rows={3} className={TA} style={{ ...IS, lineHeight: 1.6 }} value={form.objectives_fr} onChange={(e) => setForm({ ...form, objectives_fr: e.target.value })} />
              </div>
              <div>
                <label className="label-tag block mb-2" style={{ color: "#525C69" }}>OBJECTIVES (ENGLISH)</label>
                <textarea rows={3} className={TA} style={{ ...IS, lineHeight: 1.6 }} value={form.objectives_en} onChange={(e) => setForm({ ...form, objectives_en: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="p-6 rounded-2xl" style={{ background: "rgba(13,16,21,0.8)", border: "1px solid rgba(22,119,255,0.15)" }}>
            <div className="flex items-center gap-2 mb-5">
              <User size={18} style={{ color: "#36C5F0" }} />
              <h2 className="font-bold" style={{ color: "white", fontFamily: "var(--font-display)" }}>Informations de Contact</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { key: "phone", label: "TÉLÉPHONE", icon: Phone },
                { key: "email", label: "EMAIL", icon: Mail },
                { key: "linkedin", label: "LINKEDIN", icon: Linkedin },
                { key: "location", label: "LOCALISATION", icon: MapPin },
              ].map(({ key, label, icon: Icon }) => (
                <div key={key}>
                  <label className="label-tag flex items-center gap-1.5 mb-2" style={{ color: "#525C69" }}>
                    <Icon size={11} /> {label}
                  </label>
                  <input className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: "rgba(7,9,12,0.8)", border: "1px solid rgba(22,119,255,0.2)", color: "white" }}
                    value={form[key as keyof ProfileData]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
            </div>
          </div>

          {/* Save */}
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-8 py-3 rounded-xl font-semibold text-sm disabled:opacity-60"
            style={{
              background: status === "success" ? "rgba(34,197,94,0.2)" : status === "error" ? "rgba(239,68,68,0.2)" : "linear-gradient(135deg, #1677FF, #36C5F0)",
              border: status === "success" ? "1px solid rgba(34,197,94,0.4)" : status === "error" ? "1px solid rgba(239,68,68,0.4)" : "none",
              color: status === "success" ? "#22C55E" : status === "error" ? "#EF4444" : "white",
            }}
          >
            {status === "success" ? <CheckCircle size={16} /> : status === "error" ? <AlertCircle size={16} /> : <Save size={16} />}
            {saving ? "Enregistrement..." : status === "success" ? "Enregistré !" : status === "error" ? "Erreur — Réessayer" : "Enregistrer les modifications"}
          </motion.button>
        </div>
      </div>
    </AdminLayout>
  );
}
