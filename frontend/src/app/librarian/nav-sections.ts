import type { NavSection } from "@/components/layout/nav-types";

export const librarianNavSections: NavSection[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/librarian", icon: "Home", exactMatch: true }],
  },
  {
    label: "Catalog",
    items: [
      { title: "Books", url: "/librarian/books", icon: "BookOpen", exactMatch: true },
      { title: "Archive", url: "/librarian/books/archive", icon: "Archive", exactMatch: true },
      // { title: "Categories", url: "/librarian/categories", icon: "Tags" },
      // { title: "Authors", url: "/librarian/authors", icon: "UserSquare2" },
      // { title: "Publishers", url: "/librarian/publishers", icon: "Building2" },
    ],
  },
  {
    label: "Circulation",
    items: [
      { title: "Issue / Return", url: "/librarian/borrow", icon: "BookCopy" },
      { title: "Borrow Requests", url: "/librarian/requests", icon: "ClipboardList" },
      { title: "Borrow Records", url: "/librarian/records", icon: "ClipboardList" },
      { title: "Students", url: "/librarian/students", icon: "Users2" },
    ],
  },
  {
    label: "Insights",
    items: [
      { title: "Reports", url: "/librarian/reports", icon: "FileBarChart" },
      { title: "Database Backup", url: "/librarian/database-backup", icon: "Database", exactMatch: true },
      { title: "Profile", url: "/librarian/profile", icon: "User" },
    ],
  },
];
