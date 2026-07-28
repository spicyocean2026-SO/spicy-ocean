"use client";

import React, { useState } from "react";
import { Users, Plus, Trash2, History } from "lucide-react";
import { toast } from "sonner";
import { ROLES, type Role } from "@/lib/roles";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField } from "@/components/settings/SettingsCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface StaffMember {
  id: string;
  name: string;
  role: Role;
  pin: string;
}

const INITIAL_STAFF: StaffMember[] = [
  { id: "1", name: "Ravi Kumar", role: "cashier", pin: "1111" },
  { id: "2", name: "Priya Singh", role: "server", pin: "2222" },
  { id: "3", name: "Suresh Rao", role: "kitchen", pin: "3333" },
];

const roleBadgeVariant = (role: Role): "default" | "secondary" => (role === "owner" ? "default" : "secondary");

const StaffAccessPanel: React.FC = () => {
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [activity, setActivity] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("server");
  const [pin, setPin] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const logActivity = (msg: string) => setActivity((a) => [msg, ...a].slice(0, 20));

  const handleAdd = () => {
    if (!name.trim()) { toast.error("Enter a staff name"); return; }
    if (!/^\d{4}$/.test(pin)) { toast.error("PIN must be 4 digits"); return; }
    const member: StaffMember = { id: crypto.randomUUID(), name: name.trim(), role, pin };
    setStaff((s) => [...s, member]);
    logActivity(`Added ${member.name} as ${ROLES.find((r) => r.value === role)?.label}`);
    toast.success("Staff member added");
    setName(""); setPin(""); setRole("server");
  };

  const handleRoleChange = (id: string, newRole: Role) => {
    setStaff((s) => s.map((m) => (m.id === id ? { ...m, role: newRole } : m)));
    const member = staff.find((m) => m.id === id);
    if (member) logActivity(`Changed ${member.name}'s role to ${ROLES.find((r) => r.value === newRole)?.label}`);
    toast.success("Role updated");
  };

  const handleRemove = () => {
    if (!deleteTarget) return;
    setStaff((s) => s.filter((m) => m.id !== deleteTarget.id));
    logActivity(`Removed ${deleteTarget.name}`);
    toast.success("Staff member removed");
    setDeleteTarget(null);
  };

  return (
    <div>
      <SettingsPageHeader icon={Users} title="Staff & Access" description="Manage counter, kitchen and admin users" />

      <div className="space-y-6">
        <SettingsCard title="Add Staff">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_120px_auto] gap-3 items-end">
            <SettingsField label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Anitha Reddy" />
            </SettingsField>
            <SettingsField label="Role">
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="PIN">
              <Input type="password" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
            </SettingsField>
            <Button onClick={handleAdd} className="gradient-primary text-primary-foreground gap-2"><Plus className="w-4 h-4" /> Add</Button>
          </div>
        </SettingsCard>

        <SettingsCard title={`Staff (${staff.length})`}>
          <div className="divide-y divide-border -mx-6">
            {staff.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{m.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={roleBadgeVariant(m.role)}>{ROLES.find((r) => r.value === m.role)?.label}</Badge>
                    <span className="text-xs text-muted-foreground">PIN assigned</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select value={m.role} onValueChange={(v) => handleRoleChange(m.id, v as Role)}>
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>{ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(m)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                </div>
              </div>
            ))}
          </div>
        </SettingsCard>

        <SettingsCard title="Activity Log" description="Actions taken in this session">
          {activity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
              <History className="w-8 h-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No changes made yet this session.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {activity.map((a, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" /> {a}
                </li>
              ))}
            </ul>
          )}
        </SettingsCard>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>They will lose access immediately.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleRemove}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default StaffAccessPanel;
