"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Volume2, VolumeX, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/context/RestaurantContext';
import { useRouter } from 'next/navigation';

const SettingsPage: React.FC = () => {
  const { isCounterAuthenticated, settings, updateSettings, playOrderSound, changePin } = useRestaurant();
  const router = useRouter();
  const [showPinChange, setShowPinChange] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  if (!isCounterAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] p-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login via Counter Dashboard first</p>
          <button onClick={() => router.push('/counter')} className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-medium text-sm">Go to Counter</button>
        </div>
      </div>
    );
  }

  const handlePinChange = () => {
    if (newPin !== confirmPin) {
      toast.error('New PINs do not match');
      return;
    }
    const success = changePin(currentPin, newPin);
    if (success) {
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setShowPinChange(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><Settings className="w-7 h-7 text-primary" /> Account Settings</h2>
        <p className="text-sm text-muted-foreground">Manage your preferences &amp; security</p>
      </div>

      {/* General Settings */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-xl border border-border p-6 shadow-sm mb-6 space-y-4">
        <h3 className="font-semibold text-foreground">General Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Tax Rate (%)</label>
            <input type="number" value={settings.taxPercent} onChange={e => updateSettings({ taxPercent: parseFloat(e.target.value) || 0 })}
              className="w-full px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">GST Number</label>
            <input type="text" value={settings.gstNumber} onChange={e => updateSettings({ gstNumber: e.target.value })} placeholder="e.g. 29ABCDE1234F1Z5"
              className="w-full px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-muted-foreground" />}
            <span className="text-sm font-medium text-foreground">Notification Sounds</span>
          </div>
          <button onClick={() => { updateSettings({ soundEnabled: !settings.soundEnabled }); if (!settings.soundEnabled) playOrderSound(); }}
            className={`w-12 h-7 rounded-full transition-colors relative ${settings.soundEnabled ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 rounded-full bg-white shadow-sm absolute top-1 transition-transform ${settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
      </motion.div>

      {/* Change PIN */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="bg-card rounded-xl border border-border p-6 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2"><KeyRound className="w-5 h-5 text-primary" /> Security</h3>
          <button onClick={() => setShowPinChange(!showPinChange)}
            className="px-4 py-2 rounded-lg bg-muted text-sm font-medium text-foreground hover:bg-muted/70 transition-colors">
            {showPinChange ? 'Cancel' : 'Change PIN'}
          </button>
        </div>
        {showPinChange && (
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Current PIN</label>
              <input type="password" maxLength={4} value={currentPin} onChange={e => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" placeholder="••••" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">New PIN</label>
              <input type="password" maxLength={4} value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" placeholder="••••" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Confirm New PIN</label>
              <input type="password" maxLength={4} value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" placeholder="••••" />
            </div>
            <button onClick={handlePinChange} className="w-full py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm">
              Update PIN
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default SettingsPage;
