"use client";

import { useState } from "react";
import { Loader2, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { getAllCategories, type Product } from "@/data/catalog";

// Vista del panel: ver categorías y crear categorías nuevas
export function CategoriesView({
  token,
  products,
  customIds,
  onChanged,
}: {
  token: string;
  products: Product[];
  customIds: string[];
  onChanged: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categories = getAllCategories();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setName("");
        setDescription("");
        onChanged();
      } else {
        toast.error(data.message || "No se pudo crear la categoría");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (!confirm(`¿Borrar la categoría "${catName}"? Los productos que tenga quedarán sin categoría visible.`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "x-admin-token": token },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        // Recargar para que la categoría borrada desaparezca de la lista registrada
        window.location.reload();
      } else {
        toast.error(data.message || "No se pudo borrar");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
        <p className="text-sm text-gray-500">
          Crea categorías nuevas para la tienda. Aparecen en la tienda y al crear o editar productos.
        </p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <Plus className="h-4 w-4 text-emerald-600" />
          Nueva categoría
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Nombre *</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Cercos eléctricos"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-desc">Descripción (opcional)</Label>
            <Input
              id="cat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descripción para la página de la categoría"
            />
          </div>
        </div>
        <Button type="submit" disabled={saving || !name.trim()} className="gradient-ivmn text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
          Crear categoría
        </Button>
      </form>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
        {categories.map((cat) => {
          const isCustom = customIds.includes(cat.id);
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <div key={cat.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Tag className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900 truncate">{cat.name}</div>
                  <div className="text-xs text-gray-500 truncate">
                    /catalogo/{cat.slug} · {count} producto{count !== 1 ? "s" : ""}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isCustom ? (
                  <>
                    <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Nueva</Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(cat.id, cat.name)}
                      disabled={deletingId === cat.id}
                      className="text-red-600 hover:bg-red-50"
                      aria-label={`Borrar categoría ${cat.name}`}
                    >
                      {deletingId === cat.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </Button>
                  </>
                ) : (
                  <Badge variant="secondary">Base</Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
