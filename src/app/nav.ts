import type { LucideIcon } from 'lucide-react';
import {
  Apple,
  Dumbbell,
  Gauge,
  HeartPulse,
  LayoutDashboard,
  Microscope,
  Settings,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  primary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, primary: true },
  { to: '/training', label: 'Training', icon: Dumbbell, primary: true },
  { to: '/recovery', label: 'Recovery', icon: HeartPulse, primary: true },
  { to: '/nutrition', label: 'Nutrition', icon: Apple, primary: true },
  { to: '/performance', label: 'Performance', icon: Gauge },
  { to: '/evolution', label: 'Evolution', icon: TrendingUp },
  { to: '/ai', label: 'Vyora AI', icon: Sparkles },
  { to: '/research', label: 'Research', icon: Microscope },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const PRIMARY_NAV = NAV_ITEMS.filter((item) => item.primary);
export const SECONDARY_NAV = NAV_ITEMS.filter((item) => !item.primary);
