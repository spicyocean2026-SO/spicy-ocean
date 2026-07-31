"use client";

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Palmtree, ArrowLeft, Loader2 } from 'lucide-react';
import TakeAwayFlow from '@/components/TakeAwayFlow';
import ResortOrderHistory from '@/components/ResortOrderHistory';
import { applyResortPricing } from '@/lib/resortPricing';
import { useResorts } from '@/hooks/useResorts';
import { slugify } from '@/lib/slug';

const ResortOrdersPage: React.FC = () => {
  const params = useParams<{ resort: string }>();
  const slug = decodeURIComponent(params.resort ?? '').toLowerCase();
  const { data: resorts, isLoading } = useResorts();
  const resort = (resorts ?? []).find((r) => slugify(r.resortName) === slug);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading resort…
      </div>
    );
  }

  if (!resort) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto text-center py-20">
        <Palmtree className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
        <p className="text-foreground font-medium mb-1">Resort not found</p>
        <p className="text-sm text-muted-foreground mb-4">It may have been removed, or the link is incorrect.</p>
        <Link href="/resort-takeaway" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Back to Resort Take Away
        </Link>
      </div>
    );
  }

  return (
    <div>
      <TakeAwayFlow
        orderType="RESORT_TAKE_AWAY"
        title="Resort Take Away"
        icon={Palmtree}
        applyPricing={applyResortPricing}
        dietFilter
        resortSelector
        fixedResort={{ id: resort._id, name: resort.resortName }}
      />
      <div className="px-4 md:px-6 max-w-6xl mx-auto">
        <ResortOrderHistory resortId={resort._id} />
      </div>
    </div>
  );
};

export default ResortOrdersPage;
