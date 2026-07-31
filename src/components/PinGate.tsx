"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';

const KEYS: (number | 'del' | null)[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, 'del'];

const PinGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isCounterAuthenticated, authenticateCounter } = useRestaurant();
  const [pin, setPin] = useState('');

  if (isCounterAuthenticated) return <>{children}</>;

  const press = (key: number | 'del' | null) => {
    if (key === null) return;
    if (key === 'del') { setPin((p) => p.slice(0, -1)); return; }
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const newPin = prev + key;
      if (newPin.length === 4) {
        setTimeout(() => { const ok = authenticateCounter(newPin); if (!ok) setPin(''); }, 120);
      }
      return newPin;
    });
  };

  return (
    <div className="flex items-center justify-center min-h-[80vh] p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="bg-card rounded-2xl border border-border p-8 w-full max-w-sm shadow-lg">
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center mb-4">
            <Lock className="w-7 h-7 text-primary-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Authentication Required</h2>
          <p className="text-sm text-muted-foreground">Enter 4-digit PIN to continue</p>
        </div>
        <div className="flex justify-center gap-3 mb-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-xl font-bold ${pin.length > i ? 'border-primary bg-primary/5 text-foreground' : 'border-border text-transparent'}`}>
              {pin[i] || '•'}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {KEYS.map((key, idx) => (
            <button key={idx} onClick={() => press(key)}
              className={`h-12 rounded-xl font-semibold text-lg transition-colors ${key === null ? '' : 'bg-muted hover:bg-primary/10 text-foreground active:bg-primary/20'}`}>
              {key === 'del' ? '⌫' : key ?? ''}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default PinGate;
