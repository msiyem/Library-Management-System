import {
  Home,
  BookOpen,
  Archive,
  Tags,
  UserSquare2,
  Building2,
  BookCopy,
  ClipboardList,
  Users2,
  FileBarChart,
  Database,
  User,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "./nav-types";

/** Only ever imported from within "use client" components - see nav-types.ts for why icon
 *  component references can't be stored in data passed down from a Server Component layout. */
export const ICON_REGISTRY: Record<IconName, LucideIcon> = {
  Home,
  BookOpen,
  Archive,
  Tags,
  UserSquare2,
  Building2,
  BookCopy,
  ClipboardList,
  Users2,
  FileBarChart,
  Database,
  User,
};
