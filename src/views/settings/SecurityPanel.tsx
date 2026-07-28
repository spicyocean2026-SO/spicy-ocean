"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound, LogOut, History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsField, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const AUTO_LOCK_OPTIONS = [5, 10, 15, 30, 60];
const SESSION_TIMEOUT_OPTIONS = [15, 30, 60, 120, 240];

const SecurityPanel: React.FC = () => {
  const { settings, updateSettings, changePin, logoutCounter } = useRestaurant();
  const router = useRouter();

  const [showPinChange, setShowPinChange] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const [resetOpen, setResetOpen] = useState(false);
  const [resetCurrentPin, setResetCurrentPin] = useState("");

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handlePinChange = () => {
    if (newPin !== confirmPin) { toast.error("New PINs do not match"); return; }
    const ok = changePin(currentPin, newPin);
    if (ok) {
      setCurrentPin(""); setNewPin(""); setConfirmPin(""); setShowPinChange(false);
    }
  };

  const handleReset = () => {
    const ok = changePin(resetCurrentPin, "1234");
    if (ok) { setResetCurrentPin(""); setResetOpen(false); }
  };

  const handleLogout = () => {
    logoutCounter();
    setLogoutConfirmOpen(false);
    router.push("/counter");
  };

  return (
    <div>
      <SettingsPageHeader icon={ShieldCheck} title="Security" description="PIN access, session limits & device controls" />

      <div className="space-y-6">
        <SettingsCard
          title="Counter PIN"
          description="The 4-digit PIN used to unlock the Counter dashboard and Settings"
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setResetOpen(true)}>
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowPinChange((v) => !v)}>
                <KeyRound className="w-3.5 h-3.5" /> {showPinChange ? "Cancel" : "Change PIN"}
              </Button>
            </div>
          }
        >
          {showPinChange && (
            <div className="space-y-3 pt-2 border-t border-border">
              <SettingsField label="Current PIN">
                <Input type="password" maxLength={4} value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
              </SettingsField>
              <SettingsField label="New PIN">
                <Input type="password" maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
              </SettingsField>
              <SettingsField label="Confirm New PIN">
                <Input type="password" maxLength={4} value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
              </SettingsField>
              <Button onClick={handlePinChange} className="w-full gradient-primary text-primary-foreground">Update PIN</Button>
            </div>
          )}
        </SettingsCard>

        <SettingsCard title="Session" description="Automatically lock Settings & Counter after inactivity">
          <SettingsToggleRow
            label="Auto Lock"
            description="Require the PIN again after a period of inactivity"
            checked={!!settings.autoLockEnabled}
            onCheckedChange={(v) => updateSettings({ autoLockEnabled: v })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <SettingsField label="Auto Lock After">
              <Select
                value={String(settings.autoLockMinutes ?? 15)}
                onValueChange={(v) => updateSettings({ autoLockMinutes: parseInt(v) })}
                disabled={!settings.autoLockEnabled}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AUTO_LOCK_OPTIONS.map((m) => <SelectItem key={m} value={String(m)}>{m} minutes</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
            <SettingsField label="Session Timeout">
              <Select
                value={String(settings.sessionTimeoutMinutes ?? 60)}
                onValueChange={(v) => updateSettings({ sessionTimeoutMinutes: parseInt(v) })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SESSION_TIMEOUT_OPTIONS.map((m) => <SelectItem key={m} value={String(m)}>{m} minutes</SelectItem>)}</SelectContent>
              </Select>
            </SettingsField>
          </div>
        </SettingsCard>

        <SettingsCard title="Recent Login Activity" description="A log of sign-ins to this device">
          <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
            <History className="w-8 h-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">Login activity tracking isn't enabled yet.</p>
          </div>
        </SettingsCard>

        <SettingsCard title="Danger Zone" className="border-destructive/30">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Logout This Device</p>
              <p className="text-xs text-muted-foreground">Ends the current Counter session on this device</p>
            </div>
            <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setLogoutConfirmOpen(true)}>
              <LogOut className="w-3.5 h-3.5" /> Logout
            </Button>
          </div>
        </SettingsCard>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset PIN to default?</AlertDialogTitle>
            <AlertDialogDescription>Enter your current PIN to confirm resetting it to the default (1234).</AlertDialogDescription>
          </AlertDialogHeader>
          <Input type="password" maxLength={4} value={resetCurrentPin} onChange={(e) => setResetCurrentPin(e.target.value.replace(/\D/g, ""))} placeholder="Current PIN" />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setResetCurrentPin("")}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReset}>Reset PIN</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Logout this device?</AlertDialogTitle>
            <AlertDialogDescription>You'll need the Counter PIN again to access Counter and Settings on this device.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleLogout}>
              Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SecurityPanel;
