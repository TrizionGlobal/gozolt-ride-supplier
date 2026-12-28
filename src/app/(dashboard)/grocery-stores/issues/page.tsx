'use client';

import { ReportedIssuesView } from '@/components/food-grocery/reported-issues-view';

export default function GroceryStoreReportedIssuesPage() {
  return (
    <ReportedIssuesView
      title="Reported Issues"
      subtitle="View-only log of customer-reported issues for your grocery store orders."
    />
  );
}
