"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CreditCard, Smartphone, Banknote, Wallet, Globe } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { generateQrCodeDataUrl } from "@/lib/utils/qr";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Draft = {
  paymentMethods: { upi: boolean; cash: boolean; card: boolean; online: boolean };
  defaultPaymentMethod: "upi" | "cash" | "card" | "online";
  transactionFeePercent: number;
  upiId: string;
};

const METHOD_LABELS: Record<keyof Draft["paymentMethods"], { label: string; icon: React.ReactNode }> = {
  upi: { label: "UPI", icon: <Smartphone className="w-4 h-4 text-muted-foreground" /> },
  cash: { label: "Cash", icon: <Banknote className="w-4 h-4 text-muted-foreground" /> },
  card: { label: "Card", icon: <CreditCard className="w-4 h-4 text-muted-foreground" /> },
  online: { label: "Online Payment", icon: <Globe className="w-4 h-4 text-muted-foreground" /> },
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    paymentMethods: s.paymentMethods ?? { upi: true, cash: true, card: true, online: false },
    defaultPaymentMethod: s.defaultPaymentMethod ?? "cash",
    transactionFeePercent: s.transactionFeePercent ?? 0,
    upiId: s.upiId ?? "",
  };
}

const PaymentSettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);
  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  const enabledMethods = (Object.keys(draft.paymentMethods) as (keyof Draft["paymentMethods"])[]).filter((k) => draft.paymentMethods[k]);

  useEffect(() => {
    if (!draft.upiId.trim()) { setQrDataUrl(null); return; }
    let cancelled = false;
    generateQrCodeDataUrl(`upi://pay?pa=${encodeURIComponent(draft.upiId.trim())}&pn=${encodeURIComponent(settings.restaurantName || "Restaurant")}`)
      .then((url) => { if (!cancelled) setQrDataUrl(url); })
      .catch(() => { if (!cancelled) setQrDataUrl(null); });
    return () => { cancelled = true; };
  }, [draft.upiId, settings.restaurantName]);

  return (
    <div>
      <SettingsPageHeader icon={Wallet} title="Payment Settings" description="Enable payment methods and generate your UPI QR" />

      <div className="space-y-6">
        <SettingsCard title="Payment Methods">
          {(Object.keys(METHOD_LABELS) as (keyof Draft["paymentMethods"])[]).map((key) => (
            <SettingsToggleRow
              key={key}
              icon={METHOD_LABELS[key].icon}
              label={METHOD_LABELS[key].label}
              checked={draft.paymentMethods[key]}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, paymentMethods: { ...d.paymentMethods, [key]: v } }))}
            />
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <SettingsField label="Default Payment Method">
              <Select
                value={enabledMethods.includes(draft.defaultPaymentMethod) ? draft.defaultPaymentMethod : enabledMethods[0]}
                onValueChange={(v) => setDraft((d) => ({ ...d, defaultPaymentMethod: v as Draft["defaultPaymentMethod"] }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {enabledMethods.map((m) => <SelectItem key={m} value={m}>{METHOD_LABELS[m].label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingsField>
            {(draft.paymentMethods.card || draft.paymentMethods.online) && (
              <SettingsField label="Transaction Fee (%)">
                <Input type="number" value={draft.transactionFeePercent} onChange={(e) => setDraft((d) => ({ ...d, transactionFeePercent: parseFloat(e.target.value) || 0 }))} />
              </SettingsField>
            )}
          </div>
        </SettingsCard>

        {draft.paymentMethods.upi && (
          <SettingsCard title="UPI" description="Customers can scan this QR to pay directly">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-5 items-start">
              <SettingsField label="UPI ID">
                <Input value={draft.upiId} onChange={(e) => setDraft((d) => ({ ...d, upiId: e.target.value }))} placeholder="e.g. restaurant@upi" />
              </SettingsField>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-28 h-28 rounded-xl border border-border bg-white flex items-center justify-center overflow-hidden">
                  {qrDataUrl ? <img src={qrDataUrl} alt="UPI QR" className="w-full h-full object-contain" /> : <span className="text-xs text-muted-foreground text-center px-2">Enter a UPI ID to preview</span>}
                </div>
                <span className="text-xs text-muted-foreground">QR Preview</span>
              </div>
            </div>
          </SettingsCard>
        )}
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
    </div>
  );
};

export default PaymentSettingsPanel;
