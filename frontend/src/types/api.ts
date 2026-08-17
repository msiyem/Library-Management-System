export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PagedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Normalized shape every server action returns to a component. */
export interface ActionResult<T> {
  success: boolean;
  data: T | null;
  message?: string;
  /** HTTP status of the underlying response, when available - lets role-guard layouts tell a
   *  genuine auth failure (401) apart from a transient one (rate limit, 500, network error). */
  statusCode?: number;
}
