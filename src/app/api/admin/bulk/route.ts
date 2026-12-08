import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS } from "@/data/catalog";
import { getEnv, isAdminRequest } from "@/lib/admin-server";

// Acciones masivas del panel admin. POST { action }:
// - "delete-all-products": oculta todos los productos de la tienda (base + creados en el panel)
// - "restore-all-products": vuelve a mostrar todos los productos ocultados
// - "delete-all-images": borra todas las fotos de productos en R2 (no se puede deshacer)

export const runtime = "edge";

const PRODUCTS_PREFIX = "inversiones-valencia/products/";
const BATCH_SIZE = 50;

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
  }

  const env = getEnv();
  let action = "";
  try {
    action = (await req.json()).action;
  } catch {}

  try {
    if (action === "delete-all-products" || action === "restore-all-products") {
      const db = env.DB;
      if (!db) {
        return NextResponse.json({ success: false, message: "D1 no configurado" }, { status: 503 });
      }
      const deleted = action === "delete-all-products" ? 1 : 0;

      const stmt = db.prepare(
        `INSERT INTO ivmn_product_overrides (sku, is_deleted, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(sku) DO UPDATE SET is_deleted = excluded.is_deleted, updated_at = datetime('now')`
      );
      for (let i = 0; i < PRODUCTS.length; i += BATCH_SIZE) {
        await db.batch(
          PRODUCTS.slice(i, i + BATCH_SIZE).map((p) => stmt.bind(p.sku, deleted))
        );
      }
      await db
        .prepare("UPDATE ivmn_custom_products SET is_active = ?, updated_at = datetime('now')")
        .bind(deleted ? 0 : 1)
        .run();

      return NextResponse.json({
        success: true,
        message: deleted
          ? "Todos los productos fueron eliminados de la tienda"
          : "Todos los productos volvieron a la tienda",
      });
    }

    if (action === "delete-all-images") {
      const bucket = env.PRODUCTS_BUCKET;
      if (!bucket) {
        return NextResponse.json({ success: false, message: "R2 no configurado" }, { status: 503 });
      }
      let removed = 0;
      let cursor: string | undefined;
      do {
        const listed = await bucket.list({ prefix: PRODUCTS_PREFIX, limit: 1000, cursor });
        const keys = listed.objects.map((o: any) => o.key);
        if (keys.length) {
          await bucket.delete(keys);
          removed += keys.length;
        }
        cursor = listed.truncated ? listed.cursor : undefined;
      } while (cursor);

      return NextResponse.json({
        success: true,
        message: `Se borraron ${removed} fotos`,
        removed,
      });
    }

    return NextResponse.json({ success: false, message: "Acción desconocida" }, { status: 400 });
  } catch (err: any) {
    console.error("Error en acción masiva:", err);
    return NextResponse.json({ success: false, message: "Error: " + err.message }, { status: 500 });
  }
}
