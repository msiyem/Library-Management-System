export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL as string;

export const APP_NAME = "IICT Library";

export const ROLE_HOME: Record<string, string> = {
  librarian: "/librarian",
  student: "/student",
};

/** BASE_URL includes the "/api/v1" suffix; static assets (uploaded book covers) are served
 *  from the backend's origin without that suffix, e.g. http://localhost:5000/uploads/covers/x.jpg */
export const ASSET_ORIGIN = BASE_URL.replace(/\/api\/v1\/?$/, "");

export function assetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${ASSET_ORIGIN}${path}`;
}
