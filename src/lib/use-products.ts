"use client";

import { useState, useEffect } from "react";
import {
  PRODUCTS,
  getAllCategories,
  registerCategories,
  type Category,
  type Product,
} from "@/data/catalog";

// Hook para cargar productos desde la API (catálogo base + overrides de D1)
// Arranca vacío (para no mostrar productos que el admin ya eliminó) y,
// si la API falla, usa el catálogo base como respaldo.
// También trae las categorías creadas desde el panel admin.
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(getAllCategories);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    fetch("/api/admin/products?limit=1000", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data.success && data.data?.items) {
          if (Array.isArray(data.categories)) {
            registerCategories(data.categories);
            setCategories(getAllCategories());
          }
          setProducts(data.data.items);
        } else {
          setProducts(PRODUCTS);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn("Error cargando productos desde API, usando catálogo base:", err);
        if (mounted) {
          setProducts(PRODUCTS);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { products, categories, loading };
}
