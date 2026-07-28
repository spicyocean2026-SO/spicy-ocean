"use client";

import React, { useEffect, useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { SaveBar } from "@/components/settings/SaveBar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STOCK_UNITS = ["kg", "g", "l", "ml", "pcs"];

type Draft = {
  lowStockThreshold: number;
  ingredientTrackingEnabled: boolean;
  defaultSupplierId?: string;
  purchaseReminderEnabled: boolean;
  stockUnit: string;
  defaultMeasurement: string;
  expiryAlertsEnabled: boolean;
};

function toDraft(s: ReturnType<typeof useRestaurant>["settings"]): Draft {
  return {
    lowStockThreshold: s.lowStockThreshold ?? 10,
    ingredientTrackingEnabled: s.ingredientTrackingEnabled ?? false,
    defaultSupplierId: s.defaultSupplierId,
    purchaseReminderEnabled: s.purchaseReminderEnabled ?? false,
    stockUnit: s.stockUnit ?? "kg",
    defaultMeasurement: s.defaultMeasurement ?? "kg",
    expiryAlertsEnabled: s.expiryAlertsEnabled ?? false,
  };
}

interface SupplierOption { _id: string; supplierName: string }

const InventoryPreferencesPanel: React.FC = () => {
  const { settings, updateSettings } = useRestaurant();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);

  useEffect(() => {
    fetch("/api/suppliers", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSuppliers(Array.isArray(data) ? data : []))
      .catch(() => setSuppliers([]));
  }, []);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(settings)), [draft, settings]);
  const handleSave = () => { setSaving(true); updateSettings(draft); setSaving(false); };

  return (
    <div>
      <SettingsPageHeader icon={PackageSearch} title="Inventory Preferences" description="Stock alerts, tracking & supplier defaults" />

      <div className="space-y-6">
        <SettingsCard title="Stock Alerts">
          <SettingsToggleRow label="Ingredient Tracking" description="Track stock levels per ingredient" checked={draft.ingredientTrackingEnabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, ingredientTrackingEnabled: v }))} />
          <SettingsToggleRow label="Expiry Alerts" description="Warn before stock expires" checked={draft.expiryAlertsEnabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, expiryAlertsEnabled: v }))} />
          <SettingsToggleRow label="Purchase Reminders" description="Remind to reorder low-stock ingredients" checked={draft.purchaseReminderEnabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, purchaseReminderEnabled: v }))} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <SettingsField label="Low Stock Threshold" hint="Alert when stock falls below this amount">
              <Input type="number" value={draft.lowStockThreshold} onChange={(e) => setDraft((d) => ({ ...d, lowStockThreshold: parseFloat(e.target.value) || 0 }))} />
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Units & Suppliers">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SettingsField label="Stock Unit">
              <Select value={draft.stockUnit} onValueChange={(v) => setDraft((d) => ({ ...d, stockUnit: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STOCK_UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="Default Measurement">
              <Select value={draft.defaultMeasurement} onValueChange={(v) => setDraft((d) => ({ ...d, defaultMeasurement: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STOCK_UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="Default Supplier">
              <Select value={draft.defaultSupplierId} onValueChange={(v) => setDraft((d) => ({ ...d, defaultSupplierId: v }))} disabled={suppliers.length === 0}>
                <SelectTrigger><SelectValue placeholder={suppliers.length === 0 ? "No suppliers yet" : "Select supplier"} /></SelectTrigger>
                <SelectContent>{suppliers.map((s) => <SelectItem key={s._id} value={s._id}>{s.supplierName}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
          </div>
        </SettingsCard>
      </div>

      <SaveBar visible={dirty} saving={saving} onSave={handleSave} onDiscard={() => setDraft(toDraft(settings))} />
    </div>
  );
};

export default InventoryPreferencesPanel;
