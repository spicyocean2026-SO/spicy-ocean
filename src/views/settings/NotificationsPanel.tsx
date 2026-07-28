"use client";

import React from "react";
import { Bell, Volume2, PlayCircle } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsCard, SettingsToggleRow } from "@/components/settings/SettingsCard";
import { Button } from "@/components/ui/button";

const NotificationsPanel: React.FC = () => {
  const { settings, updateSettings, playOrderSound, playReadySound } = useRestaurant();

  return (
    <div>
      <SettingsPageHeader icon={Bell} title="Notifications" description="Control sound alerts for orders and kitchen updates" />

      <div className="space-y-6">
        <SettingsCard title="Sound Alerts">
          <SettingsToggleRow
            icon={<Volume2 className="w-4 h-4 text-muted-foreground" />}
            label="Enable Notification Sounds"
            description="Master switch for all sound alerts"
            checked={settings.soundEnabled}
            onCheckedChange={(v) => updateSettings({ soundEnabled: v })}
          />
        </SettingsCard>

        <SettingsCard title="Test Sounds" description="Preview what staff will hear on each event">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="gap-2" disabled={!settings.soundEnabled} onClick={playOrderSound}>
              <PlayCircle className="w-4 h-4" /> New Order Sound
            </Button>
            <Button variant="outline" className="gap-2" disabled={!settings.soundEnabled} onClick={playReadySound}>
              <PlayCircle className="w-4 h-4" /> Order Ready Sound
            </Button>
          </div>
        </SettingsCard>
      </div>
    </div>
  );
};

export default NotificationsPanel;
