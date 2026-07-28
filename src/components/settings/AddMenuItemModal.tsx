"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useRestaurant } from "@/context/RestaurantContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { ImageDropzone } from "@/components/settings/ImageDropzone";
import { withSpecialCategory } from "@/lib/categories";

const emptyForm = {
  name: "", category: "", foodType: "VEG" as "VEG" | "NON_VEG",
  price: "", description: "", availability: true, image: undefined as string | undefined,
};

export function AddMenuItemModal({
  open, onOpenChange, categoryOptions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryOptions: string[];
}) {
  const { addMenuItem } = useRestaurant();
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const categories = withSpecialCategory(categoryOptions);

  const handleSave = async () => {
    if (!form.name.trim() || !form.category || !form.price.trim()) {
      toast.error("Name, category and price are required");
      return;
    }
    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) { toast.error("Enter a valid price"); return; }

    setSubmitting(true);
    await addMenuItem({
      name: form.name.trim(),
      category: form.category,
      foodType: form.foodType,
      price,
      description: form.description.trim() || undefined,
      availability: form.availability,
      image: form.image,
    });
    setSubmitting(false);
    setForm(emptyForm);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setForm(emptyForm); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto space-y-6">
        <DialogHeader>
          <DialogTitle>Add New Menu Item</DialogTitle>
          <DialogDescription>Create a new dish for the ordering menu.</DialogDescription>
        </DialogHeader>

        <ImageDropzone value={form.image} onChange={(v) => setForm((f) => ({ ...f, image: v }))} label="Drag & drop a food photo" className="h-36 rounded-2xl" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SettingsField label="Item Name">
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Chicken Curry" />
          </SettingsField>
          <SettingsField label="Type">
            <Select value={form.foodType} onValueChange={(v) => setForm((f) => ({ ...f, foodType: v as any }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="VEG">Veg</SelectItem>
                <SelectItem value="NON_VEG">Non-Veg</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
          <SettingsField label="Category">
            <Select value={form.category || undefined} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </SettingsField>
          <SettingsField label="Price (₹)">
            <Input type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} placeholder="e.g. 250" />
          </SettingsField>
        </div>

        <SettingsField label="Description (optional)">
          <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Short description shown to staff" rows={3} />
        </SettingsField>

        <div className="border-t border-border pt-4">
          <SettingsToggleRow label="Available" description="Show this item on the ordering menu" checked={form.availability} onCheckedChange={(v) => setForm((f) => ({ ...f, availability: v }))} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={submitting} className="gradient-primary text-primary-foreground gap-2">
            <Plus className="w-4 h-4" /> {submitting ? "Saving…" : "Save Item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
