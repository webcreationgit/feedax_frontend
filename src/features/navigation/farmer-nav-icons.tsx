import {
  AlarmClock,
  Bell,
  CalendarCheck2,
  Dna,
  Headset,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Milk,
  PawPrint,
  Settings,
  UserRound,
  Warehouse,
  Wheat,
} from "lucide-react";
import type { ReactNode } from "react";

import type { FarmerNavIcon } from "./farmer-navigation";

/** Shared icon set so the sidebar, bottom bar and More sheet stay consistent. */
export const farmerNavIcons: Record<FarmerNavIcon, ReactNode> = {
  dashboard: <LayoutDashboard aria-hidden="true" />,
  profile: <UserRound aria-hidden="true" />,
  farms: <Warehouse aria-hidden="true" />,
  animals: <PawPrint aria-hidden="true" />,
  milk: <Milk aria-hidden="true" />,
  feed: <Wheat aria-hidden="true" />,
  health: <HeartPulse aria-hidden="true" />,
  reproduction: <Dna aria-hidden="true" />,
  notifications: <Bell aria-hidden="true" />,
  reminders: <AlarmClock aria-hidden="true" />,
  visits: <CalendarCheck2 aria-hidden="true" />,
  help: <Headset aria-hidden="true" />,
  feedback: <MessageSquare aria-hidden="true" />,
  settings: <Settings aria-hidden="true" />,
  logout: <LogOut aria-hidden="true" />,
};
