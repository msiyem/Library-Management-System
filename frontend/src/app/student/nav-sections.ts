import type { NavSection } from "@/components/layout/nav-types";

export const studentNavSections: NavSection[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/student", icon: "Home", exactMatch: true }],
  },
  {
    label: "Library",
    items: [
      { title: "Search Books", url: "/student/books", icon: "BookOpen" },
      { title: "My Borrow Requests", url: "/student/requests", icon: "ClipboardList" },
      { title: "My Borrows", url: "/student/borrows", icon: "ClipboardList" },
    ],
  },
  {
    label: "Account",
    items: [{ title: "Profile", url: "/student/profile", icon: "User" }],
  },
];
