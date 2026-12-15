"use client";

import React from "react";
import { useParams } from "next/navigation";
import { usePos } from "@/context/PosContext";
import { StorefrontView } from "@/components/storefront/StorefrontView";

export default function TenantStorefrontReservationsPage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params?.slug || "").toLowerCase();
  const { brandOutlets } = usePos();

  const outlet = brandOutlets.find((o) => o.slug?.toLowerCase() === slug);

  return <StorefrontView outlet={outlet} requestedSlug={slug} activePage="reservations" />;
}
