import { Receipt, ChefHat, Users, Table2, Package, BarChart3 } from "lucide-react";

export const SOFTWARE_FEATURES = [
  {
    icon: Receipt,
    title: "POS billing",
    description:
      "Create dine-in and takeaway bills, calculate GST, record payments received and print receipts.",
    image: "/images/hero-slide-2-ordering.png",
  },
  {
    icon: Table2,
    title: "Tables and waiter ordering",
    description:
      "See running tables, send orders from the waiter app, add dishes to an open bill and settle tables.",
    image: "/images/hero-slide-1-pos.png",
  },
  {
    icon: ChefHat,
    title: "Kitchen display",
    description:
      "Give the kitchen a shared order queue with preparation status, station filters and pickup tokens.",
    image: "/images/hero-slide-3-dining.jpg",
  },
  {
    icon: Package,
    title: "Inventory and purchasing",
    description: "Track ingredients, receive purchases, maintain base recipes and record kitchen wastage.",
    image: "/images/hero-slide-1-pos.png",
  },
  {
    icon: Users,
    title: "Staff and customer records",
    description: "Assign staff access and keep customer details and bill history entered through your POS.",
    image: "/images/hero-slide-2-ordering.png",
  },
  {
    icon: BarChart3,
    title: "Owner reports",
    description:
      "Review recorded sales, GST, payment methods and cash reconciliation from the restaurant dashboard.",
    image: "/images/hero-slide-1-pos.png",
  },
];
