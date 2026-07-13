"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import type { MenuItem } from '@/context/RestaurantContext';
import { getFoodType } from '@/lib/foodType';

interface FoodItemCardProps {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
}

const FoodItemCard: React.FC<FoodItemCardProps> = ({ item, onAdd }) => {
  const foodType = getFoodType(item);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-xl border border-border p-4 flex items-center justify-between gap-3 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="font-medium text-foreground truncate">{item.name}</h4>
          <span className={`text-[11px] font-semibold uppercase ${foodType === 'VEG' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'} px-2 py-0.5 rounded-full`}>{foodType === 'VEG' ? 'Veg' : 'Non-Veg'}</span>
        </div>
        <p className="text-sm text-muted-foreground">{item.category}</p>
        <p className="font-semibold text-primary mt-1">₹{item.price}</p>
      </div>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => onAdd(item)}
        className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground shadow-md flex-shrink-0"
      >
        <Plus className="w-5 h-5" />
      </motion.button>
    </motion.div>
  );
};

export default FoodItemCard;
