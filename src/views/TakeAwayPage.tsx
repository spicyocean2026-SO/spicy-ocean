"use client";

import React from 'react';
import { PackageOpen } from 'lucide-react';
import TakeAwayFlow from '@/components/TakeAwayFlow';

const TakeAwayPage: React.FC = () => (
  <TakeAwayFlow orderType="TAKE_AWAY" title="Take Away" icon={PackageOpen} />
);

export default TakeAwayPage;
