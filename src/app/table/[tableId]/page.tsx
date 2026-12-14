"use client";

import React from "react";
import { useParams } from "next/navigation";
import { QrTableOrderingView } from "@/components/qr/QrTableOrderingView";
import { PlanGate } from "@/components/auth/PlanGate";

export default function TableQrOrderPage() {
  const params = useParams<{ tableId: string }>();
  const tableId = typeof params?.tableId === "string" ? decodeURIComponent(params.tableId) : undefined;
  return (
    <PlanGate module="qr">
      <QrTableOrderingView initialTableId={tableId} />
    </PlanGate>
  );
}
