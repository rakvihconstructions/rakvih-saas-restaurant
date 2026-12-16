"use client";

import React from "react";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ReceiptIndianRupee,
  Users,
  LifeBuoy,
  Megaphone,
  Activity,
  Settings,
  ScrollText,
  ChartNoAxesColumn,
} from "lucide-react";
import { AdminSidebar, SidebarNavGroup } from "@/components/layout/AdminSidebar";
import { usePos } from "@/context/PosContext";

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const { tickets, demoLeads, brandOutlets, authProfile } = usePos();

  const openTickets = tickets.filter((t) => t.status !== "Resolved").length;
  const newLeads = demoLeads.filter((l) => l.status === "New").length;
  const dueInvoices = brandOutlets.filter((b) => b.paymentStatus !== "paid").length;

  const groups: SidebarNavGroup[] = [
    {
      title: "Platform",
      items: [
        { label: "Overview", href: "/super-admin", icon: LayoutDashboard },
        { label: "Reports", href: "/super-admin/reports", icon: ChartNoAxesColumn },
        {
          label: "Brands & Outlets",
          href: "/super-admin/outlets",
          icon: Building2,
          badge: brandOutlets.length,
        },
        { label: "Subscriptions", href: "/super-admin/subscriptions", icon: CreditCard },
        {
          label: "Invoices & Billing",
          href: "/super-admin/invoices",
          icon: ReceiptIndianRupee,
          badge: dueInvoices || undefined,
        },
      ],
    },
    {
      title: "Growth & Support",
      items: [
        {
          label: "Sales & Onboarding",
          href: "/super-admin/sales",
          icon: Users,
          badge: newLeads || undefined,
        },
        {
          label: "Support Queue",
          href: "/super-admin/tickets",
          icon: LifeBuoy,
          badge: openTickets || undefined,
        },
        { label: "Announcements", href: "/super-admin/announcements", icon: Megaphone },
      ],
    },
    {
      title: "Infrastructure",
      items: [
        { label: "System Health", href: "/super-admin/integrations", icon: Activity },
        { label: "Platform Settings", href: "/super-admin/settings", icon: Settings },
        { label: "Audit Logs", href: "/super-admin/audit-logs", icon: ScrollText },
      ],
    },
  ];

  return (
    <AdminSidebar
      platformBrand
      brandTitle="Rakvih Software HQ"
      brandSubtitle="Super Admin Console"
      groups={groups}
      userName={authProfile?.fullName || "Super Admin"}
      userRole="Platform Super Admin"
    >
      {children}
    </AdminSidebar>
  );
}
