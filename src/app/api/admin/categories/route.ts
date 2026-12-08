import { NextRequest, NextResponse } from "next/server";
import { CATEGORIES } from "@/data/catalog";
import {
  ensureCustomCategoriesTable,
  getEnv,
  isAdminRequest,
  loadCustomCategories,
  slugify,
} from "@/lib/admin-server";

// Categorías: las base (catálogo) + las creadas desde el panel (D1)
// GET: lista todas | POST { name, description? }: crea | DELETE ?id=: borra una creada en el panel

export const runtime = "edge";

export async function GET() {
  const custom = await loadCustomCategories(getEnv().DB);
  return NextResponse.json({
    success: true,
    categories: [...CATEGORIES, ...custom],
    customIds: custom.map((c) => c.id),
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
  }
  const db = getEnv().DB;
  if (!db) {
    return NextResponse.json({ success: false, message: "D1 no configurado" }, { status: 503 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ success: false, message: "El nombre es obligatorio" }, { status: 400 });
    }
    const slug = slugify(body.slug || name);
    if (!slug) {
      return NextResponse.json({ success: false, message: "Nombre inválido" }, { status: 400 });
    }

    const custom = await loadCustomCategories(db);
    if ([...CATEGORIES, ...custom].some((c) => c.slug === slug)) {
      return NextResponse.json(
        { success: false, message: `Ya existe una categoría con el enlace "${slug}"` },
        { status: 409 }
      );
    }

    await ensureCustomCategoriesTable(db);
    const id = `cat-${slug}`;
    const description = String(body.description || "").trim() || `Catálogo de ${name}.`;
    await db
      .prepare(
        "INSERT INTO ivmn_custom_categories (id, name, slug, description, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind(id, name, slug, description, "package", 100 + custom.length)
      .run();

    return NextResponse.json({
      success: true,
      message: `Categoría "${name}" creada`,
      category: { id, name, slug, description, icon: "package", sortOrder: 100 + custom.length },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: "Error: " + err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
  }
  const db = getEnv().DB;
  if (!db) {
    return NextResponse.json({ success: false, message: "D1 no configurado" }, { status: 503 });
  }
  const id = new URL(req.url).searchParams.get("id") || "";
  if (CATEGORIES.some((c) => c.id === id)) {
    return NextResponse.json(
      { success: false, message: "Las categorías base no se pueden borrar" },
      { status: 400 }
    );
  }
  try {
    await ensureCustomCategoriesTable(db);
    await db.prepare("DELETE FROM ivmn_custom_categories WHERE id = ?").bind(id).run();
    return NextResponse.json({ success: true, message: "Categoría eliminada" });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: "Error: " + err.message }, { status: 500 });
  }
}
