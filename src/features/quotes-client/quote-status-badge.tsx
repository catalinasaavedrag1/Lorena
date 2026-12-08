"use client";

import type { Quote } from "@/domain";
import { Badge } from "@/components/ui/feedback";
import { QUOTE_STATUS } from "@/data/vocabulary";
import { effectiveStatus } from "@/services/quotes";
import { useNow } from "@/features/account/use-now";

/** Estado de la cotización tal como lo ve el cliente (incluye vencimiento). */
export function QuoteStatusBadge({ quote, className }: { quote: Quote; className?: string }) {
  const now = useNow();
  const status = now ? effectiveStatus(quote, now) : quote.status;
  const paid = status === "aprobado" && !!quote.depositOrderId;
  return (
    <Badge tone={paid ? "olive" : QUOTE_STATUS[status].tone} dot className={className}>
      {paid ? "Aprobado · abono pagado" : QUOTE_STATUS[status].client}
    </Badge>
  );
}
