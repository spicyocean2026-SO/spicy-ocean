"use client";

import React, { useMemo, useState } from "react";
import { Percent, Eye } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const INVOICE_FORMATS = ["INV-0001", "YYYY-0001", "DD-MM-0001"];

type Draft = {
  gstNumber: string;
  taxPercent: number;
  serviceChargePercent: number;
  cgstPercent: number;
  sgstPercent: number;
  taxEnabled: boolean;
  invoicePrefix: string;
  invoiceFormat: string;
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    gstNumber: s.gstNumber,
    taxPercent: s.taxPercent,
    serviceChargePercent: s.serviceChargePercent ?? 0,
    cgstPercent: s.cgstPercent ?? 0,
    sgstPercent: s.sgstPercent ?? 0,
    taxEnabled: s.taxEnabled ?? true,
    invoicePrefix: s.invoicePrefix ?? "INV",
    invoiceFormat: s.invoiceFormat ?? "INV-0001",
  };
}

const TaxSettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);

  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  const sampleSubtotal = 1000;
  const cgst = (sampleSubtotal * draft.cgstPercent) / 100;
  const sgst = (sampleSubtotal * draft.sgstPercent) / 100;
  const service = (sampleSubtotal * draft.serviceChargePercent) / 100;
  const total = sampleSubtotal + (draft.taxEnabled ? cgst + sgst : 0) + service;

  return (
    <div>
      <SettingsPageHeader
        icon={Percent}
        title="GST & Tax"
        description="Configure tax rates and invoice numbering"
        action={<Button variant="outline" className="gap-2" onClick={() => setPreviewOpen(true)}><Eye className="w-4 h-4" /> Preview Invoice</Button>}
      />

      <div className="space-y-6">
        <SettingsCard title="Tax">
          <SettingsToggleRow label="Enable Tax" description="Apply tax to bills" checked={draft.taxEnabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, taxEnabled: v }))} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <SettingsField label="GST Number">
              <Input value={draft.gstNumber} onChange={(e) => setDraft((d) => ({ ...d, gstNumber: e.target.value }))} placeholder="e.g. 29ABCDE1234F1Z5" />
            </SettingsField>
            <SettingsField label="Tax Rate (%)">
              <Input type="number" value={draft.taxPercent} onChange={(e) => setDraft((d) => ({ ...d, taxPercent: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
            <SettingsField label="CGST (%)">
              <Input type="number" value={draft.cgstPercent} onChange={(e) => setDraft((d) => ({ ...d, cgstPercent: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
            <SettingsField label="SGST (%)">
              <Input type="number" value={draft.sgstPercent} onChange={(e) => setDraft((d) => ({ ...d, sgstPercent: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
            <SettingsField label="Service Charge (%)">
              <Input type="number" value={draft.serviceChargePercent} onChange={(e) => setDraft((d) => ({ ...d, serviceChargePercent: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Invoicing">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsField label="Invoice Prefix">
              <Input value={draft.invoicePrefix} onChange={(e) => setDraft((d) => ({ ...d, invoicePrefix: e.target.value }))} placeholder="e.g. INV" />
            </SettingsField>
            <SettingsField label="Invoice Number Format">
              <Select value={draft.invoiceFormat} onValueChange={(v) => setDraft((d) => ({ ...d, invoiceFormat: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{INVOICE_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
          </div>
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Invoice Preview</DialogTitle>
            <DialogDescription>Sample invoice using your current tax settings</DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border p-4 font-mono text-sm space-y-2">
            <p className="text-center font-semibold">{draft.invoicePrefix}-0001</p>
            {draft.gstNumber && <p className="text-xs text-center text-muted-foreground">GSTIN: {draft.gstNumber}</p>}
            <div className="border-t border-dashed border-border my-2" />
            <div className="flex justify-between"><span>Sample Item x1</span><span>₹{sampleSubtotal.toFixed(2)}</span></div>
            {draft.serviceChargePercent > 0 && <div className="flex justify-between text-muted-foreground"><span>Service Charge ({draft.serviceChargePercent}%)</span><span>₹{service.toFixed(2)}</span></div>}
            {draft.taxEnabled && (
              <>
                <div className="flex justify-between text-muted-foreground"><span>CGST ({draft.cgstPercent}%)</span><span>₹{cgst.toFixed(2)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>SGST ({draft.sgstPercent}%)</span><span>₹{sgst.toFixed(2)}</span></div>
              </>
            )}
            <div className="border-t border-dashed border-border my-2" />
            <div className="flex justify-between font-semibold"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TaxSettingsPanel;
