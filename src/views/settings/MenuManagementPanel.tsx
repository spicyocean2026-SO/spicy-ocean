"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { UtensilsCrossed, Plus, Search, Pencil, Trash2, Check, X, Copy, Upload, Download, Clock } from "lucide-react";
import { toast } from "sonner";
import { useRestaurant, type MenuItem } from "@/context/RestaurantContext";
import { getFoodType } from "@/lib/foodType";
import { withSpecialCategory } from "@/lib/categories";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { AddMenuItemModal } from "@/components/settings/AddMenuItemModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const dietFilters = ["All", "Veg", "Non-Veg"] as const;
const foodTypeOptions = ["VEG", "NON_VEG"] as const;

function timeAgo(iso?: string) {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

const MenuManagementPanel: React.FC = () => {
  const { menuItems, addMenuItem, updateMenuItem, deleteMenuItem } = useRestaurant();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [diet, setDiet] = useState<(typeof dietFilters)[number]>("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editFoodType, setEditFoodType] = useState<(typeof foodTypeOptions)[number]>("VEG");
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  const categoryOptions = useMemo(() => {
    const derived = Array.from(new Set(menuItems.map((i) => i.category))).filter(Boolean);
    return withSpecialCategory(derived).sort((a, b) => a.localeCompare(b));
  }, [menuItems]);

  const filtered = useMemo(() => {
    return menuItems.filter((item) => {
      const d = getFoodType(item);
      const matchCategory = category === "All" || item.category === category;
      const matchDiet = diet === "All" || d === (diet === "Veg" ? "VEG" : "NON_VEG");
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchDiet && matchSearch;
    });
  }, [menuItems, category, diet, search]);

  const recentChanges = useMemo(() => {
    return [...menuItems]
      .filter((i) => i.updatedAt)
      .sort((a, b) => new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime())
      .slice(0, 5);
  }, [menuItems]);

  const startEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditPrice(String(item.price));
    setEditFoodType(item.foodType ?? item.diet ?? "VEG");
  };
  const cancelEdit = () => setEditingId(null);
  const saveEdit = (id: string) => {
    const p = parseFloat(editPrice);
    if (!editName.trim() || isNaN(p) || p < 0) { toast.error("Enter a valid name and price"); return; }
    updateMenuItem(id, { name: editName.trim(), price: p, foodType: editFoodType });
    cancelEdit();
  };

  const duplicateItem = async (item: MenuItem) => {
    await addMenuItem({
      name: `${item.name} (Copy)`, price: item.price, category: item.category,
      foodType: item.foodType ?? item.diet ?? "VEG",
      description: item.description, availability: item.availability, image: item.image,
    });
  };

  return (
    <div>
      <SettingsPageHeader
        icon={UtensilsCrossed}
        title="Menu Management"
        description="Add, edit and organize everything on your ordering menu"
        action={
          <Button onClick={() => setAddOpen(true)} className="gradient-primary text-primary-foreground gap-2">
            <Plus className="w-4 h-4" /> Add Menu Item
          </Button>
        }
      />

      <div className="space-y-6">
        {recentChanges.length > 0 && (
          <SettingsCard title="Recent Changes">
            <div className="flex flex-wrap gap-2">
              {recentChanges.map((item) => (
                <span key={item.id} className="inline-flex items-center gap-1.5 text-xs bg-muted rounded-full px-3 py-1.5 text-muted-foreground">
                  <Clock className="w-3 h-3" /> <span className="font-medium text-foreground">{item.name}</span> · {timeAgo(item.updatedAt)}
                </span>
              ))}
            </div>
          </SettingsCard>
        )}

        <SettingsCard>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search menu items…" className="pl-10" />
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <span><Button variant="outline" disabled className="gap-2"><Upload className="w-4 h-4" /> Bulk Import</Button></span>
              </TooltipTrigger>
              <TooltipContent>Coming soon</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span><Button variant="outline" disabled className="gap-2"><Download className="w-4 h-4" /> Bulk Export</Button></span>
              </TooltipTrigger>
              <TooltipContent>Coming soon</TooltipContent>
            </Tooltip>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative inline-flex w-full sm:w-64 overflow-hidden rounded-full bg-muted p-1 shrink-0">
              <motion.div layout transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className={`absolute inset-y-1 rounded-full ${diet === "Veg" ? "bg-emerald-500" : diet === "Non-Veg" ? "bg-rose-500" : "bg-slate-950"}`}
                style={{ width: `${100 / dietFilters.length}%`, left: `${(dietFilters.findIndex((d) => d === diet) * 100) / dietFilters.length}%` }} />
              {dietFilters.map((d) => (
                <button key={d} type="button" onClick={() => setDiet(d)}
                  className={`relative z-10 flex-1 px-3 py-1.5 text-sm font-medium text-center transition-colors ${diet === d ? "text-white" : "text-muted-foreground"}`}>
                  {d}
                </button>
              ))}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {["All", ...categoryOptions].map((c) => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${category === c ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </SettingsCard>

        <SettingsCard className="p-0 overflow-hidden">
          <div className="px-6 pt-6 pb-2">
            <h3 className="font-semibold text-foreground text-base">
              Current Menu ({filtered.length}{filtered.length !== menuItems.length ? ` of ${menuItems.length}` : ""})
            </h3>
          </div>
          {filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-10 text-sm">No items match your filters</p>
          ) : (
            <div className="max-h-[32rem] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id}>
                    {editingId === item.id ? (
                      <>
                        <TableCell colSpan={2}>
                          <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="mb-1" />
                        </TableCell>
                        <TableCell>
                          <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
                        </TableCell>
                        <TableCell>
                          <select value={editFoodType} onChange={(e) => setEditFoodType(e.target.value as any)}
                            className="px-2 py-1.5 rounded-lg bg-muted text-sm text-foreground focus:outline-none">
                            <option value="VEG">Veg</option>
                            <option value="NON_VEG">Non-Veg</option>
                          </select>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="icon" variant="ghost" onClick={() => saveEdit(item.id)}><Check className="w-4 h-4 text-primary" /></Button>
                            <Button size="icon" variant="ghost" onClick={cancelEdit}><X className="w-4 h-4" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.category}</TableCell>
                        <TableCell className="font-semibold text-primary">₹{item.price}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={(item.foodType ?? item.diet) === "NON_VEG" ? "destructive" : "secondary"}>
                              {(item.foodType ?? item.diet) === "NON_VEG" ? "Non-Veg" : "Veg"}
                            </Badge>
                            {item.availability === false && <Badge variant="outline">Unavailable</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="icon" variant="ghost" onClick={() => startEdit(item)} title="Quick edit"><Pencil className="w-4 h-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => duplicateItem(item)} title="Duplicate"><Copy className="w-4 h-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(item)} title="Delete"><Trash2 className="w-4 h-4 text-destructive" /></Button>
                          </div>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </SettingsCard>
      </div>

      <AddMenuItemModal open={addOpen} onOpenChange={setAddOpen} categoryOptions={categoryOptions} />

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this item from the menu. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) deleteMenuItem(deleteTarget.id); setDeleteTarget(null); }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MenuManagementPanel;
