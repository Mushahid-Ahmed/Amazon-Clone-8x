"use client";

import Image from "next/image";
import Link from "next/link";
import { Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { estimateOrderTotals, formatPrice } from "../../lib/utils";

const MAX_QUANTITY = 10;

export default function CartContent() {
  const {
    cart,
    savedItems,
    cartSubtotal,
    cartItemCount,
    authUser,
    updateCartQuantity,
    removeFromCart,
    saveForLater,
    removeSavedItem,
    moveSavedToCart,
  } = useStore();

  const { subtotal, shipping, tax, total } = estimateOrderTotals(cartSubtotal, Boolean(authUser?.isPrime));
  const remainingForFreeShipping = 25 - subtotal;

  return (
    <div className="mx-auto max-w-7xl px-6 py-24">
      <h1 className="text-2xl font-bold tracking-tight text-text-primary">
        Shopping Cart <span className="font-normal text-text-secondary">({cartItemCount} {cartItemCount === 1 ? "item" : "items"})</span>
      </h1>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {cart.length === 0 ? (
            <section className="rounded-2xl border border-border bg-background px-6 py-20 text-center shadow-sm">
              <ShoppingBag size={56} className="mx-auto text-text-muted" aria-hidden="true" />
              <h2 className="mt-5 text-xl font-bold text-text-primary">Your cart is empty</h2>
              <p className="mt-2 text-text-secondary">Browse the catalog and add something to get started.</p>
              <Link
                href="/search"
                className="mt-7 inline-block rounded-full bg-accent px-7 py-3 font-semibold text-white transition hover:bg-accent-dark"
              >
                Start Shopping
              </Link>
            </section>
          ) : (
            <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h2 className="sr-only">Cart items</h2>
              <ul className="divide-y divide-border">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="flex min-w-0 gap-4 py-6 first:pt-0 last:pb-0">
                    <Link
                      href={`/product/${product.id}`}
                      className="relative aspect-square w-24 shrink-0 self-start overflow-hidden rounded-xl bg-surface sm:w-28"
                    >
                      <Image src={product.images[0]} alt={product.title} fill sizes="112px" className="object-contain" />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${product.id}`} className="line-clamp-2 font-semibold text-text-primary hover:underline">
                        {product.title}
                      </Link>
                      <p className="mt-1 text-sm text-text-secondary">{formatPrice(product.price)} each</p>

                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <div className="inline-flex items-center rounded-full border border-border">
                          <button
                            type="button"
                            disabled={quantity <= 1}
                            onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            aria-label={`Decrease quantity of ${product.title}`}
                            className="p-2 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
                          >
                            <Minus size={15} />
                          </button>
                          <span className="min-w-7 text-center text-sm font-semibold text-text-primary" aria-live="polite">{quantity}</span>
                          <button
                            type="button"
                            disabled={quantity >= MAX_QUANTITY}
                            onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            aria-label={`Increase quantity of ${product.title}`}
                            className="p-2 text-text-secondary transition hover:text-text-primary disabled:opacity-40"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="flex items-center gap-1.5 text-sm text-danger transition hover:underline"
                        >
                          <Trash2 size={14} aria-hidden="true" /> Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveForLater(product);
                            removeFromCart(product.id);
                          }}
                          className="text-sm text-text-secondary transition hover:text-text-primary hover:underline"
                        >
                          Save for later
                        </button>
                      </div>
                    </div>

                    <strong className="shrink-0 text-right text-lg font-bold text-text-primary">
                      {formatPrice(product.price * quantity)}
                    </strong>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {savedItems.length > 0 && (
            <section id="saved" className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h2 className="text-lg font-bold text-text-primary">Saved for later ({savedItems.length})</h2>
              <ul className="mt-2 divide-y divide-border">
                {savedItems.map((product) => (
                  <li key={product.id} className="flex gap-4 py-4 first:pt-4">
                    <div className="relative aspect-square w-20 shrink-0 self-start overflow-hidden rounded-xl bg-surface">
                      <Image src={product.images[0]} alt={product.title} fill sizes="80px" className="object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${product.id}`} className="line-clamp-2 text-sm font-semibold text-text-primary hover:underline">
                        {product.title}
                      </Link>
                      <p className="mt-1 font-semibold text-text-primary">{formatPrice(product.price)}</p>
                      <div className="mt-2 flex gap-4 text-sm">
                        <button type="button" onClick={() => moveSavedToCart(product.id)} className="font-medium text-accent-secondary transition hover:text-accent-hover hover:underline">
                          Move to cart
                        </button>
                        <button type="button" onClick={() => removeSavedItem(product.id)} className="text-danger transition hover:underline">
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="rounded-2xl border border-border bg-background p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-text-primary">Order Summary</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-secondary">Subtotal ({cartItemCount} {cartItemCount === 1 ? "item" : "items"})</dt>
              <dd className="font-medium text-text-primary">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Shipping</dt>
              <dd className={shipping === 0 ? "font-semibold text-success" : "font-medium text-text-primary"}>
                {shipping === 0 ? "FREE" : formatPrice(shipping)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Estimated tax</dt>
              <dd className="font-medium text-text-primary">{formatPrice(tax)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex justify-between border-t border-border pt-4 text-lg font-bold text-text-primary">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>

          <p className="mt-3 text-xs text-text-secondary">
            {shipping === 0
              ? "This order ships free."
              : `Add ${formatPrice(remainingForFreeShipping)} more to ship free.`}
          </p>

          <a
            href="/checkout"
            className="mt-5 block rounded-full bg-accent py-3 text-center font-semibold text-white transition hover:bg-accent-dark"
          >
            Proceed to Checkout
          </a>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-text-secondary">
            <Lock size={13} aria-hidden="true" /> Secure checkout
          </p>
        </aside>
      </div>
    </div>
  );
}
