'use client';

import { ReportedIssuesView } from '@/components/food-grocery/reported-issues-view';

export default function RestaurantReportedIssuesPage() {
  return (
    <ReportedIssuesView
      title="Reported Issues"
      subtitle="View-only log of customer-reported issues for your restaurant orders."
    />
  );
}
