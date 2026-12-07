export type IconName =
  | "Home"
  | "BookOpen"
  | "Archive"
  | "Tags"
  | "UserSquare2"
  | "Building2"
  | "BookCopy"
  | "ClipboardList"
  | "Users2"
  | "FileBarChart"
  | "Database"
  | "User";

export interface NavItem {
  title: string;
  url: string;
  /** Icon name (string), NOT a component reference - component references (functions) can't
   *  cross the Server Component -> Client Component prop boundary. The actual icon component
   *  is resolved from this name inside the client-side DashboardNav component's icon registry. */
  icon: IconName;
  exactMatch?: boolean;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}
