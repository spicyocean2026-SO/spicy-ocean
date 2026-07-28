"use client";

import React, { useMemo, useState } from "react";
import { Printer, Eye } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { ReceiptPreview } from "@/components/settings/ReceiptPreview";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

type Draft = {
  receiptWidth: "58mm" | "80mm";
  printLogo: boolean;
  printQrCode: boolean;
  footerMessage: string;
  kitchenPrinterName: string;
  counterPrinterName: string;
  autoPrint: boolean;
  printCopies: number;
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    receiptWidth: s.receiptWidth ?? "80mm",
    printLogo: s.printLogo ?? true,
    printQrCode: s.printQrCode ?? true,
    footerMessage: s.footerMessage ?? "",
    kitchenPrinterName: s.kitchenPrinterName ?? "",
    counterPrinterName: s.counterPrinterName ?? "",
    autoPrint: s.autoPrint ?? false,
    printCopies: s.printCopies ?? 1,
  };
}

const PrintingBillingPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);
  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  return (
    <div>
      <SettingsPageHeader
        icon={Printer}
        title="Printing & Billing"
        description="Receipt format, printers and auto-print behavior"
        action={<Button variant="outline" className="gap-2" onClick={() => setPreviewOpen(true)}><Eye className="w-4 h-4" /> Preview / Test Print</Button>}
      />

      <div className="space-y-6">
        <SettingsCard title="Receipt Format">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsField label="Receipt Width">
              <div className="inline-flex rounded-full bg-muted p-1 w-full">
                {(["58mm", "80mm"] as const).map((w) => (
                  <button key={w} onClick={() => setDraft((d) => ({ ...d, receiptWidth: w }))}
                    className={`flex-1 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${draft.receiptWidth === w ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
                    {w}
                  </button>
                ))}
              </div>
            </SettingsField>
            <SettingsField label="Print Copies">
              <Input type="number" min={1} max={5} value={draft.printCopies} onChange={(e) => setDraft((d) => ({ ...d, printCopies: parseInt(e.target.value) || 1 }))} />
            </SettingsField>
          </div>
          <SettingsToggleRow label="Print Logo" checked={draft.printLogo} onCheckedChange={(v) => setDraft((d) => ({ ...d, printLogo: v }))} />
          <SettingsToggleRow label="Print QR Code" checked={draft.printQrCode} onCheckedChange={(v) => setDraft((d) => ({ ...d, printQrCode: v }))} />
          <SettingsField label="Footer Message">
            <Textarea rows={2} value={draft.footerMessage} onChange={(e) => setDraft((d) => ({ ...d, footerMessage: e.target.value }))} placeholder="e.g. Thank you for dining with us!" />
          </SettingsField>
        </SettingsCard>

        <SettingsCard title="Printers">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsField label="Kitchen Printer" hint="Name or IP of the KOT printer">
              <Input value={draft.kitchenPrinterName} onChange={(e) => setDraft((d) => ({ ...d, kitchenPrinterName: e.target.value }))} placeholder="e.g. Kitchen-Epson-01" />
            </SettingsField>
            <SettingsField label="Counter Printer" hint="Name or IP of the billing printer">
              <Input value={draft.counterPrinterName} onChange={(e) => setDraft((d) => ({ ...d, counterPrinterName: e.target.value }))} placeholder="e.g. Counter-Epson-01" />
            </SettingsField>
          </div>
          <SettingsToggleRow label="Auto Print" description="Automatically print the receipt once a bill is generated" checked={draft.autoPrint} onCheckedChange={(v) => setDraft((d) => ({ ...d, autoPrint: v }))} />
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
      <ReceiptPreview open={previewOpen} onOpenChange={setPreviewOpen} showTestPrint />
    </div>
  );
};

export default PrintingBillingPanel;
