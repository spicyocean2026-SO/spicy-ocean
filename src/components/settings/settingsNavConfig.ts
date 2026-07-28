import {
  Settings, UtensilsCrossed, Bell, ShieldCheck, Percent, Printer, CreditCard,
  Store, Users, PackageSearch, FileText, type LucideIcon,
} from "lucide-react";

export interface SettingsNavItem {
  key: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const SETTINGS_NAV: SettingsNavItem[] = [
  { key: "general", href: "/settings/general", label: "General Settings", description: "Identity, regional & preferences", icon: Settings },
  { key: "menu", href: "/settings/menu", label: "Menu Management", description: "Items, categories & availability", icon: UtensilsCrossed },
  { key: "notifications", href: "/settings/notifications", label: "Notifications", description: "Sounds & alerts", icon: Bell },
  { key: "security", href: "/settings/security", label: "Security", description: "PIN, sessions & access", icon: ShieldCheck },
  { key: "tax", href: "/settings/tax", label: "GST & Tax", description: "Tax rates & invoicing", icon: Percent },
  { key: "printing", href: "/settings/printing", label: "Printing & Billing", description: "Receipts & printers", icon: Printer },
  { key: "payments", href: "/settings/payments", label: "Payment Settings", description: "Methods & UPI QR", icon: CreditCard },
  { key: "restaurant", href: "/settings/restaurant", label: "Restaurant Details", description: "Contact & hours", icon: Store },
  { key: "staff", href: "/settings/staff", label: "Staff & Access", description: "Roles & permissions", icon: Users },
  { key: "inventory", href: "/settings/inventory", label: "Inventory Preferences", description: "Stock & suppliers", icon: PackageSearch },
  { key: "receipt", href: "/settings/receipt", label: "Receipt Settings", description: "Customize printed receipts", icon: FileText },
];
