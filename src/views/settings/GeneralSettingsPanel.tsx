"use client";

import React, { useMemo, useState } from "react";
import { Settings, Volume2, VolumeX, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { ImageDropzone } from "@/components/settings/ImageDropzone";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED"];
const TIMEZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York"];
const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Kannada"];

type Draft = {
  restaurantName: string;
  logoUrl?: string;
  currency: string;
  timezone: string;
  language: string;
  taxPercent: number;
  gstNumber: string;
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    restaurantName: s.restaurantName ?? "",
    logoUrl: s.logoUrl,
    currency: s.currency ?? "INR",
    timezone: s.timezone ?? "Asia/Kolkata",
    language: s.language ?? "English",
    taxPercent: s.taxPercent,
    gstNumber: s.gstNumber,
  };
}

const GeneralSettingsPanel: React.FC = () => {
  const { settings, updateSettings, playOrderSound } = useRestaurant();
  const { theme, setTheme } = useTheme();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);

  const handleSave = () => {
    setSaving(true);
    updateSettings(draft);
    setSaving(false);
  };

  return (
    <div>
      <SettingsPageHeader icon={Settings} title="General Settings" description="Restaurant identity, regional preferences & display" />

      <div className="space-y-6">
        <SettingsCard title="Restaurant Identity" description="Shown across receipts and the app header">
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-5 items-start">
            <ImageDropzone value={draft.logoUrl} onChange={(v) => setDraft((d) => ({ ...d, logoUrl: v }))} label="Logo" className="w-[140px] h-[140px] rounded-2xl" />
            <SettingsField label="Restaurant Name">
              <Input value={draft.restaurantName} onChange={(e) => setDraft((d) => ({ ...d, restaurantName: e.target.value }))} placeholder="e.g. Spicy Ocean" />
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Regional" description="Currency, timezone & language used across the app">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SettingsField label="Currency">
              <Select value={draft.currency} onValueChange={(v) => setDraft((d) => ({ ...d, currency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="Timezone">
              <Select value={draft.timezone} onValueChange={(v) => setDraft((d) => ({ ...d, timezone: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIMEZONES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="Language">
              <Select value={draft.language} onValueChange={(v) => setDraft((d) => ({ ...d, language: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Tax Overview" description="Also editable in detail under GST & Tax">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsField label="Tax Rate (%)">
              <Input type="number" value={draft.taxPercent} onChange={(e) => setDraft((d) => ({ ...d, taxPercent: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
            <SettingsField label="GST Number">
              <Input value={draft.gstNumber} onChange={(e) => setDraft((d) => ({ ...d, gstNumber: e.target.value }))} placeholder="e.g. 29ABCDE1234F1Z5" />
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Preferences">
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-muted-foreground" />}
              <div>
                <p className="text-sm font-medium text-foreground">Notification Sounds</p>
                <p className="text-xs text-muted-foreground">Play a sound for new orders & ready items</p>
              </div>
            </div>
            <button
              onClick={() => { updateSettings({ soundEnabled: !settings.soundEnabled }); if (!settings.soundEnabled) playOrderSound(); }}
              className={`w-12 h-7 rounded-full transition-colors relative ${settings.soundEnabled ? "bg-primary" : "bg-muted"}`}
            >
              <span className={`block w-5 h-5 rounded-full bg-white shadow-sm absolute top-1 transition-transform ${settings.soundEnabled ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between py-1 pt-4 border-t border-border">
            <div>
              <p className="text-sm font-medium text-foreground">Theme</p>
              <p className="text-xs text-muted-foreground">Applies instantly across the whole app</p>
            </div>
            <div className="inline-flex rounded-full bg-muted p-1">
              <button
                onClick={() => setTheme("light")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${theme === "light" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${theme === "dark" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
            </div>
          </div>
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
    </div>
  );
};

export default GeneralSettingsPanel;
