import { useEffect, useState } from "react";
import { getSettings, saveSettings, ApiError } from "../lib/api";
import type { PositioningSettings } from "../lib/types";

const EMPTY: PositioningSettings = {
  whoAmI: "",
  expertise: "",
  industry: "",
  goals: "",
  topics: "",
  tone: "",
  writingStyle: "",
  commentLength: "short",
  customInstructions: "",
};

const FIELDS: Array<{
  key: keyof PositioningSettings;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  {
    key: "whoAmI",
    label: "Who am I?",
    placeholder: "Founder's Operator helping startups build products, systems and execution.",
    multiline: true,
  },
  { key: "expertise", label: "My expertise", placeholder: "Product strategy, 0-to-1 execution..." },
  { key: "industry", label: "My industry", placeholder: "B2B SaaS, startups..." },
  {
    key: "goals",
    label: "My goals on LinkedIn",
    placeholder: "Be perceived as thoughtful, practical and insightful.",
    multiline: true,
  },
  { key: "topics", label: "Topics I want to be known for", placeholder: "Execution, systems, hiring..." },
  { key: "tone", label: "Preferred tone", placeholder: "Direct, warm, no-nonsense" },
  { key: "writingStyle", label: "Writing style", placeholder: "Short sentences, concrete examples" },
  { key: "commentLength", label: "Typical comment length", placeholder: "short / medium / long" },
  {
    key: "customInstructions",
    label: "Custom instructions",
    placeholder: "Avoid generic praise. Never sound like AI.",
    multiline: true,
  },
];

export default function SettingsTab() {
  const [settings, setSettings] = useState<PositioningSettings>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await saveSettings(settings);
      setSettings(updated);
      setSavedAt(Date.now());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-4 text-sm text-slate-500">Loading your positioning...</div>;
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-slate-500">
        This defines your professional identity. It always influences the comments generated below.
      </p>

      {FIELDS.map((field) => (
        <label key={field.key} className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">{field.label}</span>
          {field.multiline ? (
            <textarea
              rows={3}
              value={settings[field.key]}
              placeholder={field.placeholder}
              onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
              className="resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          ) : (
            <input
              value={settings[field.key]}
              placeholder={field.placeholder}
              onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          )}
        </label>
      ))}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        onClick={handleSave}
        disabled={saving}
        className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save positioning"}
      </button>
      {savedAt && <p className="text-xs text-green-600">Saved.</p>}
    </div>
  );
}
