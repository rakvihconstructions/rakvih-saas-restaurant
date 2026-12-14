"use client";

import React from "react";
import { usePos } from "@/context/PosContext";
import { StorefrontView } from "@/components/storefront/StorefrontView";

export default function OnlineStorefrontPage() {
  const { brandOutlets } = usePos();
  const defaultOutlet =
    brandOutlets.find((o) => o.status === "active" && o.addons.includes("Online Storefront")) || brandOutlets[0];

  return <StorefrontView outlet={defaultOutlet} />;
}
