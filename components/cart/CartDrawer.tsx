"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Product } from "../../types";
import { useStore } from "../../context/StoreContext";
import { formatPrice } from "../../lib/utils";

export const CART_DRAWER_EVENT = "techdrop:cart-drawer";

export function openCartDrawer(product?: Product) {
  window.dispatchEvent(new CustomEvent(CART_DRAWER_EVENT, { detail: product }));
}

export default function CartDrawer() {
  const { cart, cartSubtotal, cartItemCount, updateCartQuantity } = useStore();
  const [open, setOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<Product | null>(null);

  useEffect(() => {
    const onCartEvent = (event: Event) => {
      const product = (event as CustomEvent<Product | undefined>).detail;
      if (product) setJustAdded(product);
      setOpen(true);
    };
    window.addEventListener(CART_DRAWER_EVENT, onCartEvent);
    return () => window.removeEventListener(CART_DRAWER_EVENT, onCartEvent);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) setJustAdded(null);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div aria-hidden="true" onClick={() => setOpen(false)} className="absolute inset-0 bg-text-primary/40" />
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-border bg-background"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-text-primary">
            <ShoppingBag size={20} aria-hidden="true" /> Shopping Cart
          </h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close cart" className="rounded-full p-1.5 text-text-secondary transition hover:bg-surface hover:text-text-primary">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {justAdded && (
            <div className="mb-5 flex gap-3 rounded-2xl border border-border bg-surface p-3 text-sm">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-background">
                <Image src={justAdded.images[0]} alt="" fill sizes="56px" className="object-contain" />
              </div>
              <p>
                <strong className="block text-text-primary">Added to cart</strong>
                <span className="line-clamp-2 text-text-secondary">{justAdded.title}</span>
              </p>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag size={44} className="mx-auto text-text-muted" aria-hidden="true" />
              <p className="mt-4 text-text-secondary">Your cart is empty.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {cart.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-3 py-5 first:pt-0">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                    <Image src={product.images[0]} alt={product.title} fill sizes="80px" className="object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/product/${product.id}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-semibold text-text-primary hover:underline">
                      {product.title}
                    </Link>
                    <p className="mt-1 text-sm font-semibold text-text-primary">{formatPrice(product.price)}</p>
                    <div className="mt-2 inline-flex items-center rounded-full border border-border">
                      <button
                        type="button"
                        className="p-1.5 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
                        disabled={quantity <= 1}
                        onClick={() => updateCartQuantity(product.id, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.title}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-7 text-center text-sm font-semibold text-text-primary">{quantity}</span>
                      <button
                        type="button"
                        className="p-1.5 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
                        disabled={quantity >= 10}
                        onClick={() => updateCartQuantity(product.id, quantity + 1)}
                        aria-label={`Increase quantity of ${product.title}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  <span className="shrink-0 text-right text-sm font-semibold text-text-primary">
                    {formatPrice(product.price * quantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-border px-6 py-5">
          <div className="mb-4 flex items-baseline justify-between">
            <span className="text-sm text-text-secondary">Subtotal ({cartItemCount} {cartItemCount === 1 ? "item" : "items"})</span>
            <strong className="text-lg font-bold text-text-primary">{formatPrice(cartSubtotal)}</strong>
          </div>
          <Link
            href="/checkout"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 rounded-full bg-accent py-3 font-semibold text-white transition hover:bg-accent-dark"
          >
            Proceed to Checkout <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/cart" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm font-medium text-accent-secondary transition hover:text-accent-hover hover:underline">
            View cart
          </Link>
        </div>
      </aside>
    </div>
  );
}
