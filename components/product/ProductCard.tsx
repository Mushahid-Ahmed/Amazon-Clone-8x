"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart } from "lucide-react";
import type { Product } from "../../types";
import { useStore } from "../../context/StoreContext";
import { openCartDrawer } from "../cart/CartDrawer";
import Toast, { useToast } from "../ui/Toast";

function Stars({ rating, count }: { rating: number; count: number }) {
  const rounded = Math.round(rating);
  return (
    <div className="mt-1 flex items-center gap-1.5">
      <span className="text-sm text-warning" aria-label={`${rating} out of 5 stars`}>
        {"★".repeat(rounded)}
        <span className="text-border">{"★".repeat(5 - rounded)}</span>
      </span>
      <span className="text-xs text-text-secondary">{count.toLocaleString()}</span>
    </div>
  );
}

function Badge({ product }: { product: Product }) {
  if (product.isBestSeller) {
    return <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">Best Seller</span>;
  }
  if (product.discount) {
    return <span className="absolute left-3 top-3 rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white">Sale</span>;
  }
  if (product.isNew) {
    return <span className="absolute left-3 top-3 rounded-full bg-accent-secondary px-2.5 py-0.5 text-xs font-semibold text-white">New</span>;
  }
  return null;
}

export default function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { addToCart, saveForLater } = useStore();
  const { message, show } = useToast();
  const [saved, setSaved] = useState(false);

  function handleAdd(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    addToCart(product);
    openCartDrawer(product);
    show(`Added to cart: ${product.title}`);
  }

  function handleSave(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!saved) {
      saveForLater(product);
      setSaved(true);
      show("Saved for later");
    }
  }

  return (
    <Link
      href={`/product/${product.id}`}
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        compact ? "w-[220px] shrink-0" : ""
      }`}
    >
      <div className="relative aspect-square bg-surface p-4">
        <Image src={product.images[0]} alt={product.title} fill sizes="(max-width: 640px) 45vw, 260px" className="object-contain transition duration-300 group-hover:scale-[1.03]" />
        <Badge product={product} />
        <button
          type="button"
          onClick={handleSave}
          aria-label={saved ? `${product.title} saved for later` : `Save ${product.title} for later`}
          className={`absolute right-3 top-3 rounded-full border p-1.5 transition ${
            saved
              ? "border-accent bg-accent text-white"
              : "border-border bg-background text-text-secondary opacity-0 group-hover:opacity-100 hover:text-text-primary"
          }`}
        >
          <Heart size={16} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {product.brand && (
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-secondary">{product.brand}</p>
        )}
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-text-primary group-hover:underline">{product.title}</h3>
        <Stars rating={product.rating} count={product.reviewCount} />

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-bold text-text-primary">${product.price.toFixed(2)}</span>
          {product.discount && (
            <>
              <span className="text-sm text-text-secondary line-through">${product.discount.originalPrice.toFixed(2)}</span>
              <span className="text-xs font-semibold text-danger">{product.discount.percent}% off</span>
            </>
          )}
        </div>

        <p className="mt-1 text-xs text-success">
          {product.isPrime ? "✓ FREE delivery with Prime" : "✓ FREE delivery over $25"}
        </p>

        <button
          type="button"
          onClick={handleAdd}
          className="mt-3 w-full rounded-full bg-accent py-2 text-sm font-semibold text-white transition hover:bg-accent-dark"
        >
          Add to Cart
        </button>
      </div>

      <Toast message={message} />
    </Link>
  );
}
