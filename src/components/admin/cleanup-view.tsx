"use client";

import { useState } from "react";
import { AlertTriangle, ImageOff, Loader2, PackageX, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Action = "delete-all-products" | "restore-all-products" | "delete-all-images";

const ACTIONS: Record<
  Action,
  { title: string; description: string; confirmWord: string; button: string; danger: boolean }
> = {
  "delete-all-products": {
    title: "Eliminar todos los productos",
    description:
      "Todos los productos desaparecen de la tienda. Puedes volver a mostrarlos después con \"Restaurar productos\".",
    confirmWord: "ELIMINAR",
    button: "Eliminar todos los productos",
    danger: true,
  },
  "restore-all-products": {
    title: "Restaurar todos los productos",
    description: "Vuelve a mostrar en la tienda todos los productos que se eliminaron.",
    confirmWord: "RESTAURAR",
    button: "Restaurar productos",
    danger: false,
  },
  "delete-all-images": {
    title: "Borrar todas las fotos",
    description:
      "Se borran definitivamente todas las fotos de productos guardadas en R2. Los productos quedan con la imagen genérica. Esto NO se puede deshacer.",
    confirmWord: "BORRAR FOTOS",
    button: "Borrar todas las fotos",
    danger: true,
  },
};

// Vista del panel: acciones masivas para vaciar la tienda
export function CleanupView({
  token,
  totalProducts,
  onProductsDeleted,
  onProductsRestored,
}: {
  token: string;
  totalProducts: number;
  onProductsDeleted: () => void;
  onProductsRestored: () => void;
}) {
  const [pending, setPending] = useState<Action | null>(null);
  const [typed, setTyped] = useState("");
  const [running, setRunning] = useState(false);

  const open = (action: Action) => {
    setPending(action);
    setTyped("");
  };

  const run = async () => {
    if (!pending) return;
    setRunning(true);
    try {
      const res = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ action: pending }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        if (pending === "delete-all-products") onProductsDeleted();
        if (pending === "restore-all-products") onProductsRestored();
        setPending(null);
      } else {
        toast.error(data.message || "No se pudo completar la acción");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setRunning(false);
    }
  };

  const current = pending ? ACTIONS[pending] : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Limpiar tienda</h1>
        <p className="text-sm text-gray-500">
          Acciones masivas para empezar la tienda desde cero. Cada una pide confirmación.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="bg-white rounded-2xl p-5 border border-red-100 shadow-sm space-y-3">
          <div className="h-10 w-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <PackageX className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-gray-900">Productos</h3>
          <p className="text-sm text-gray-600">
            Hay <strong>{totalProducts}</strong> productos visibles en la tienda.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => open("delete-all-products")}
              disabled={totalProducts === 0}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              <PackageX className="h-4 w-4 mr-2" />
              Eliminar todos
            </Button>
            <Button variant="outline" onClick={() => open("restore-all-products")}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Restaurar productos
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-red-100 shadow-sm space-y-3">
          <div className="h-10 w-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <ImageOff className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-gray-900">Fotos</h3>
          <p className="text-sm text-gray-600">
            Borra todas las fotos de productos. No se puede deshacer.
          </p>
          <Button onClick={() => open("delete-all-images")} className="bg-red-600 text-white hover:bg-red-700">
            <ImageOff className="h-4 w-4 mr-2" />
            Borrar todas las fotos
          </Button>
        </div>
      </div>

      <Dialog open={!!pending} onOpenChange={(o) => !o && !running && setPending(null)}>
        <DialogContent>
          {current && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {current.danger && <AlertTriangle className="h-5 w-5 text-red-600" />}
                  {current.title}
                </DialogTitle>
                <DialogDescription>{current.description}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <p className="text-sm text-gray-700">
                  Escribe <strong>{current.confirmWord}</strong> para confirmar:
                </p>
                <Input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={current.confirmWord}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPending(null)} disabled={running}>
                  Cancelar
                </Button>
                <Button
                  onClick={run}
                  disabled={running || typed.trim().toUpperCase() !== current.confirmWord}
                  className={current.danger ? "bg-red-600 text-white hover:bg-red-700" : "gradient-ivmn text-white"}
                >
                  {running && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {current.button}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
