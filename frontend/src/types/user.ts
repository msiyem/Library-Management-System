export type UserRole = "librarian" | "student";

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  user: UserResponse;
  token: string;
}

/** Minimal student record for the librarian's student directory / issue-book search. */
export interface StudentSummary {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  registrationNo?: string | null;
  session?: string | null;
  department?: string | null;
  isActive: boolean;
  createdAt: string;
}
