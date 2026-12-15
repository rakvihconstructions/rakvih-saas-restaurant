"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { usePos } from "@/context/PosContext";
import { StorefrontView } from "@/components/storefront/StorefrontView";

function MenuPageInner() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = decodeURIComponent(params?.slug || "").toLowerCase();
  const category = searchParams?.get("category") || "all";
  const { brandOutlets } = usePos();

  const outlet = brandOutlets.find((o) => o.slug?.toLowerCase() === slug);

  return (
    <StorefrontView
      outlet={outlet}
      requestedSlug={slug}
      activePage="menu"
      initialCategory={category}
    />
  );
}

export default function TenantStorefrontMenuPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <MenuPageInner />
    </Suspense>
  );
}
