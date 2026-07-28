"use client";

import React, { useMemo, useState } from "react";
import { FileText, Eye } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { ImageDropzone } from "@/components/settings/ImageDropzone";
import { ReceiptPreview } from "@/components/settings/ReceiptPreview";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

type Draft = {
  logoUrl?: string;
  receiptHeader: string;
  receiptFooter: string;
  receiptTerms: string;
  showGstOnReceipt: boolean;
  showBarcode: boolean;
  showQrOnReceipt: boolean;
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    logoUrl: s.logoUrl,
    receiptHeader: s.receiptHeader ?? "",
    receiptFooter: s.receiptFooter ?? "",
    receiptTerms: s.receiptTerms ?? "",
    showGstOnReceipt: s.showGstOnReceipt ?? true,
    showBarcode: s.showBarcode ?? false,
    showQrOnReceipt: s.showQrOnReceipt ?? true,
  };
}

const ReceiptSettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);
  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  return (
    <div>
      <SettingsPageHeader
        icon={FileText}
        title="Receipt Settings"
        description="Customize what's printed on every receipt"
        action={<Button variant="outline" className="gap-2" onClick={() => setPreviewOpen(true)}><Eye className="w-4 h-4" /> Preview Receipt</Button>}
      />

      <div className="space-y-6">
        <SettingsCard title="Branding">
          <ImageDropzone value={draft.logoUrl} onChange={(v) => setDraft((d) => ({ ...d, logoUrl: v }))} label="Logo" className="w-32 h-32 rounded-2xl" />
        </SettingsCard>

        <SettingsCard title="Content">
          <SettingsField label="Header">
            <Input value={draft.receiptHeader} onChange={(e) => setDraft((d) => ({ ...d, receiptHeader: e.target.value }))} placeholder="e.g. Fine Dining Experience" />
          </SettingsField>
          <SettingsField label="Footer">
            <Input value={draft.receiptFooter} onChange={(e) => setDraft((d) => ({ ...d, receiptFooter: e.target.value }))} placeholder="e.g. Thank you for dining with us!" />
          </SettingsField>
          <SettingsField label="Terms & Conditions">
            <Textarea rows={3} value={draft.receiptTerms} onChange={(e) => setDraft((d) => ({ ...d, receiptTerms: e.target.value }))} placeholder="e.g. Prices are inclusive of applicable taxes." />
          </SettingsField>
        </SettingsCard>

        <SettingsCard title="Display Elements">
          <SettingsToggleRow label="GST Details" description="Show GSTIN on the receipt" checked={draft.showGstOnReceipt} onCheckedChange={(v) => setDraft((d) => ({ ...d, showGstOnReceipt: v }))} />
          <SettingsToggleRow label="Barcode" checked={draft.showBarcode} onCheckedChange={(v) => setDraft((d) => ({ ...d, showBarcode: v }))} />
          <SettingsToggleRow label="QR Code" checked={draft.showQrOnReceipt} onCheckedChange={(v) => setDraft((d) => ({ ...d, showQrOnReceipt: v }))} />
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
      <ReceiptPreview open={previewOpen} onOpenChange={setPreviewOpen} />
    </div>
  );
};

export default ReceiptSettingsPanel;
