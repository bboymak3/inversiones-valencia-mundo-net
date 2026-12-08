import type { Category } from "@/data/catalog";

// Utilidades de servidor para las rutas /api/admin (Cloudflare Pages, edge)

const DEFAULT_ADMIN_PASSWORD = "valencia2025";

export function getEnv(): any {
  return (process as any).env || (globalThis as any).env || {};
}

// El token de sesión es btoa(`${password}:${timestamp}:${random}`) (ver /api/admin/auth).
// Las acciones peligrosas lo exigen en el header "x-admin-token".
export function isAdminRequest(req: Request): boolean {
  const token = req.headers.get("x-admin-token");
  if (!token) return false;
  try {
    const decoded = atob(token);
    const last = decoded.lastIndexOf(":");
    const secondLast = decoded.lastIndexOf(":", last - 1);
    if (last < 0 || secondLast < 0) return false;
    const password = decoded.slice(0, secondLast);
    const adminPassword = getEnv().ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
    return password === adminPassword;
  } catch {
    return false;
  }
}

// --------------------------------------------------------
// Categorías creadas desde el panel (se suman a CATEGORIES)
// --------------------------------------------------------
export async function ensureCustomCategoriesTable(db: any) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ivmn_custom_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        icon TEXT,
        sort_order INTEGER DEFAULT 100,
        created_at TEXT DEFAULT (datetime('now'))
      )`
    )
    .run();
}

export async function loadCustomCategories(db: any): Promise<Category[]> {
  if (!db) return [];
  try {
    await ensureCustomCategoriesTable(db);
    const result = await db
      .prepare("SELECT * FROM ivmn_custom_categories ORDER BY sort_order, name")
      .all();
    return (result.results || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description || `Catálogo de ${row.name}.`,
      icon: row.icon || "package",
      sortOrder: row.sort_order ?? 100,
    }));
  } catch (err) {
    console.warn("Error leyendo categorías custom:", err);
    return [];
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}
