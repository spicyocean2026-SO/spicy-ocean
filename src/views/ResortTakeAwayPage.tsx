"use client";

import React from 'react';
import { Palmtree } from 'lucide-react';
import TakeAwayFlow from '@/components/TakeAwayFlow';
import { applyResortPricing } from '@/lib/resortPricing';

const ResortTakeAwayPage: React.FC = () => (
  <TakeAwayFlow orderType="RESORT_TAKE_AWAY" title="Resort Take Away" icon={Palmtree} applyPricing={applyResortPricing} dietFilter resortSelector />
);

export default ResortTakeAwayPage;
