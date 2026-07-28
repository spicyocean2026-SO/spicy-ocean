"use client";

import React, { useMemo, useState } from "react";
import { Store, Instagram, Facebook, MessageCircle } from "lucide-react";
import { useRestaurant, type RestaurantSettings } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { ImageDropzone } from "@/components/settings/ImageDropzone";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type OpeningHours = NonNullable<RestaurantSettings["openingHours"]>;

type Draft = {
  restaurantName: string;
  logoUrl?: string;
  coverImageUrl?: string;
  phone: string;
  email: string;
  address: string;
  mapsUrl: string;
  website: string;
  openingHours: OpeningHours;
  socialMedia: { instagram?: string; facebook?: string; whatsapp?: string };
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    restaurantName: s.restaurantName ?? "",
    logoUrl: s.logoUrl,
    coverImageUrl: s.coverImageUrl,
    phone: s.phone ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    mapsUrl: s.mapsUrl ?? "",
    website: s.website ?? "",
    openingHours: s.openingHours ?? Object.fromEntries(DAYS.map((d) => [d, { open: "10:00", close: "23:00", closed: false }])),
    socialMedia: s.socialMedia ?? {},
  };
}

const RestaurantDetailsPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);
  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  return (
    <div>
      <SettingsPageHeader icon={Store} title="Restaurant Details" description="Contact information, hours & social links" />

      <div className="space-y-6">
        <SettingsCard title="Branding">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ImageDropzone value={draft.logoUrl} onChange={(v) => setDraft((d) => ({ ...d, logoUrl: v }))} label="Logo" className="h-40 rounded-2xl" />
            <ImageDropzone value={draft.coverImageUrl} onChange={(v) => setDraft((d) => ({ ...d, coverImageUrl: v }))} label="Cover Image" className="h-40 rounded-2xl" />
          </div>
        </SettingsCard>

        <SettingsCard title="Contact">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsField label="Restaurant Name">
              <Input value={draft.restaurantName} onChange={(e) => setDraft((d) => ({ ...d, restaurantName: e.target.value }))} />
            </SettingsField>
            <SettingsField label="Phone">
              <Input value={draft.phone} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} placeholder="e.g. +91 98765 43210" />
            </SettingsField>
            <SettingsField label="Email">
              <Input type="email" value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} placeholder="e.g. hello@restaurant.com" />
            </SettingsField>
            <SettingsField label="Website">
              <Input value={draft.website} onChange={(e) => setDraft((d) => ({ ...d, website: e.target.value }))} placeholder="e.g. https://restaurant.com" />
            </SettingsField>
            <SettingsField label="Google Maps URL">
              <Input value={draft.mapsUrl} onChange={(e) => setDraft((d) => ({ ...d, mapsUrl: e.target.value }))} placeholder="https://maps.google.com/…" />
            </SettingsField>
          </div>
          <SettingsField label="Address">
            <Textarea rows={2} value={draft.address} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} />
          </SettingsField>
        </SettingsCard>

        <SettingsCard title="Opening Hours">
          <div className="space-y-2">
            {DAYS.map((day) => {
              const h = draft.openingHours[day] ?? { open: "10:00", close: "23:00", closed: false };
              return (
                <div key={day} className="grid grid-cols-[90px_1fr_1fr_auto] sm:grid-cols-[110px_1fr_1fr_auto] items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{day}</span>
                  <Input type="time" value={h.open} disabled={h.closed}
                    onChange={(e) => setDraft((d) => ({ ...d, openingHours: { ...d.openingHours, [day]: { ...h, open: e.target.value } } }))} />
                  <Input type="time" value={h.close} disabled={h.closed}
                    onChange={(e) => setDraft((d) => ({ ...d, openingHours: { ...d.openingHours, [day]: { ...h, close: e.target.value } } }))} />
                  <button
                    onClick={() => setDraft((d) => ({ ...d, openingHours: { ...d.openingHours, [day]: { ...h, closed: !h.closed } } }))}
                    className={`text-xs font-medium px-3 py-2 rounded-lg whitespace-nowrap transition-colors ${h.closed ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}
                  >
                    {h.closed ? "Closed" : "Open"}
                  </button>
                </div>
              );
            })}
          </div>
        </SettingsCard>

        <SettingsCard title="Social Media">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SettingsField label="Instagram">
              <div className="relative">
                <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" value={draft.socialMedia.instagram ?? ""} onChange={(e) => setDraft((d) => ({ ...d, socialMedia: { ...d.socialMedia, instagram: e.target.value } }))} placeholder="@handle" />
              </div>
            </SettingsField>
            <SettingsField label="Facebook">
              <div className="relative">
                <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" value={draft.socialMedia.facebook ?? ""} onChange={(e) => setDraft((d) => ({ ...d, socialMedia: { ...d.socialMedia, facebook: e.target.value } }))} placeholder="Page URL" />
              </div>
            </SettingsField>
            <SettingsField label="WhatsApp">
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" value={draft.socialMedia.whatsapp ?? ""} onChange={(e) => setDraft((d) => ({ ...d, socialMedia: { ...d.socialMedia, whatsapp: e.target.value } }))} placeholder="+91 98765 43210" />
              </div>
            </SettingsField>
          </div>
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
    </div>
  );
};

export default RestaurantDetailsPanel;
