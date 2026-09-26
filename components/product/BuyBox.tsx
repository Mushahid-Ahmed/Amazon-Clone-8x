"use client";

import { Check, Minus, Plus, ShieldCheck, Truck, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Product } from "../../types";
import { useStore } from "../../context/StoreContext";
import { openCartDrawer } from "../cart/CartDrawer";
import Toast, { useToast } from "../ui/Toast";

const MAX_QUANTITY = 10;

export default function BuyBox({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const { message, show } = useToast();

  const savings = product.discount ? product.discount.originalPrice - product.price : 0;

  function add() {
    addToCart(product, quantity);
    openCartDrawer(product);
    show(`Added to cart: ${product.title}`);
  }

  function buyNow() {
    addToCart(product, quantity);
    router.push("/checkout");
  }

  return (
    <aside aria-label="Purchase options">
      <div className="mt-5 flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-bold tracking-tight text-text-primary">${product.price.toFixed(2)}</span>
        {product.discount && (
          <>
            <span className="text-lg text-text-secondary line-through">${product.discount.originalPrice.toFixed(2)}</span>
            <span className="text-sm font-semibold text-success">
              Save ${savings.toFixed(2)} ({product.discount.percent}% off)
            </span>
          </>
        )}
      </div>

      <div className="mt-5 rounded-xl border border-border p-4">
        <ul className="space-y-2 text-sm">
          <li className="flex items-start gap-2 text-success">
            <Truck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span className="text-text-primary">
              {product.isPrime
                ? "✓ FREE delivery with Prime"
                : "✓ FREE delivery on orders over $25"}
            </span>
          </li>
          <li className="flex items-center gap-2 text-text-secondary">
            <ShieldCheck size={16} className="shrink-0 text-success" aria-hidden="true" />
            <span>Cancel any time before it ships</span>
          </li>
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <span className="text-sm font-medium text-text-primary">Quantity</span>
        <div className="inline-flex items-center rounded-full border border-border">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity === 1}
            aria-label="Decrease quantity"
            className="p-2.5 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
          >
            <Minus size={16} />
          </button>
          <span className="min-w-8 text-center text-sm font-semibold text-text-primary" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(MAX_QUANTITY, value + 1))}
            disabled={quantity === MAX_QUANTITY}
            aria-label="Increase quantity"
            className="p-2.5 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <button
          type="button"
          onClick={add}
          className="w-full rounded-full bg-accent py-3 font-semibold text-white transition hover:bg-accent-dark"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={buyNow}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-accent py-3 font-semibold text-text-primary transition hover:bg-surface"
        >
          <Zap size={18} aria-hidden="true" /> Buy Now
        </button>
      </div>

      <h2 className="mt-8 text-lg font-semibold text-text-primary">About this item</h2>
      <ul className="mt-3 space-y-2">
        {product.features.map((feature) => (
          <li key={feature} className="flex gap-2 text-sm text-text-secondary">
            <Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Toast message={message} />
    </aside>
  );
}
