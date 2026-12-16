"use client";

import { adminPage, canManage } from "@/lib/adminAccess";
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ReceiptIndianRupee,
  Users,
  LifeBuoy,
  Megaphone,
  Settings,
  ScrollText,
  ChartNoAxesColumn,
  MessageSquareText,
  Palette,
  ShieldCheck,
} from "lucide-react";
import { AdminNotificationItem, AdminSidebar, SidebarNavGroup } from "@/components/layout/AdminSidebar";
import { usePos } from "@/context/PosContext";

const BRAND_CATEGORIES = new Set(["Website theme", "Website logo", "Website theme and logo"]);

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const { tickets, demoLeads, brandOutlets, authProfile } = usePos();
  const [newEnquiries, setNewEnquiries] = useState(0);

  useEffect(() => {
    if (!canManage(authProfile, "enquiries")) return;
    let active = true;
    const fetchCount = async () => {
      try {
        const res = await fetch("/api/admin/enquiries", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!active) return;
        const list = Array.isArray(json.enquiries) ? json.enquiries : [];
        setNewEnquiries(list.filter((e: { status?: string }) => e.status === "New").length);
      } catch {
        // Ignore badge fetch errors if migration hasn't been run yet
      }
    };
    void fetchCount();
    const onUpdate = () => void fetchCount();
    window.addEventListener("rk-enquiries-updated", onUpdate);
    return () => {
      active = false;
      window.removeEventListener("rk-enquiries-updated", onUpdate);
    };
  }, [authProfile?.id, authProfile?.adminPermissions?.join(",")]);

  const openTickets = tickets.filter((t) => t.status !== "Resolved");
  const openBrandRequests = openTickets.filter((t) => BRAND_CATEGORIES.has(t.category)).length;
  const openPlanRequests = openTickets.filter((t) => t.category === "Account & Plan").length;
  const openSupportCount = openTickets.length;
  const newLeads = demoLeads.filter((l) => l.status === "New").length;
  const dueInvoices = brandOutlets.filter((b) => b.paymentStatus !== "paid").length;

  const notifications: AdminNotificationItem[] = [
    {
      label: "New Demo Requests",
      count: newLeads,
      href: "/super-admin/sales",
      tone: "emerald",
    },
    {
      label: "New Contact Enquiries",
      count: newEnquiries,
      href: "/super-admin/enquiries",
      tone: "blue",
    },
    {
      label: "Plan & Add-on Requests",
      count: openPlanRequests,
      href: "/super-admin/tickets",
      tone: "purple",
    },
    {
      label: "Theme & Logo Requests",
      count: openBrandRequests,
      href: "/super-admin/themes",
      tone: "amber",
    },
    {
      label: "Other Open Support Tickets",
      count: Math.max(0, openSupportCount - openPlanRequests - openBrandRequests),
      href: "/super-admin/tickets",
      tone: "amber",
    },
    {
      label: "Unpaid / Due Invoices",
      count: dueInvoices,
      href: "/super-admin/invoices",
      tone: "amber",
    },
  ];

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
        {
          label: "Themes & Branding",
          href: "/super-admin/themes",
          icon: Palette,
          badge: openBrandRequests || undefined,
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
          label: "Contact Enquiries",
          href: "/super-admin/enquiries",
          icon: MessageSquareText,
          badge: newEnquiries || undefined,
        },
        {
          label: "Support Queue",
          href: "/super-admin/tickets",
          icon: LifeBuoy,
          badge: openSupportCount || undefined,
        },
        { label: "Announcements", href: "/super-admin/announcements", icon: Megaphone },
      ],
    },
    {
      title: "Administration",
      items: [
        { label: "Sub-Admins", href: "/super-admin/sub-admins", icon: ShieldCheck },
        { label: "Website & Settings", href: "/super-admin/settings", icon: Settings },
        { label: "System health", href: "/super-admin/integrations", icon: ShieldCheck },
        { label: "Audit Logs", href: "/super-admin/audit-logs", icon: ScrollText },
      ],
    },
  ];

  return (
    <AdminSidebar
      platformBrand
      brandTitle="Rakvih Software HQ"
      brandSubtitle="Super Admin Console"
      groups={groups
        .map((g) => ({ ...g, items: g.items.filter((i) => adminPage(authProfile, i.href)) }))
        .filter((g) => g.items.length)}
      notifications={notifications.filter((n) => adminPage(authProfile, n.href))}
      userName={authProfile?.fullName || "Super Admin"}
      userRole={authProfile?.role === "sub_admin" ? "Sub-Admin" : "Platform Super Admin"}
    >
      {children}
    </AdminSidebar>
  );
}
