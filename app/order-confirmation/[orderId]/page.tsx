"use client";

import Link from "next/link";
import { Check, Package, Truck } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useRequireAuth, useStore } from "../../../context/StoreContext";
import { api } from "../../../lib/api";
import { formatPrice } from "../../../lib/utils";
import type { Order } from "../../../types";

export default function OrderConfirmationPage() {
  const params = useParams<{ orderId: string }>();
  const { orders, hydrated, authUser, recordOrder } = useStore();
  useRequireAuth(`/order-confirmation/${params.orderId}`);
  const localOrder = orders.find((item) => item.id === params.orderId);
  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);
  const [checkedRemote, setCheckedRemote] = useState(false);

  useEffect(() => {
    if (localOrder || !hydrated || checkedRemote) return;
    let cancelled = false;
    api
      .get<{ order: Order }>(`/api/orders/${params.orderId}`)
      .then(({ order }) => {
        if (cancelled) return;
        setRemoteOrder(order);
        recordOrder(order);
      })
      .catch(() => {
        if (!cancelled) setCheckedRemote(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, localOrder, params.orderId, checkedRemote]);

  const order = localOrder ?? remoteOrder;

  if (!hydrated || !authUser) return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-text-secondary">Loading order…</div>;
  if (!order && !checkedRemote) return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-text-secondary">Loading order…</div>;
  if (!order) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Order not found</h1>
      <p className="mt-3 text-text-secondary">This order may have been placed on another device or the link may be invalid.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/orders" className="rounded-full border border-border px-6 py-3 font-semibold transition hover:bg-surface">View orders</Link>
        <Link href="/" className="rounded-full bg-accent px-6 py-3 font-semibold text-white transition hover:bg-accent-dark">Continue shopping</Link>
      </div>
    </div>
  );

  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><section className="rounded-2xl border border-border p-8 text-center sm:p-12"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent"><Check size={32} strokeWidth={3} className="text-white" aria-hidden="true" /></span><h1 className="mt-6 text-3xl font-bold sm:text-4xl">Order Confirmed!</h1><p className="mt-3 text-text-secondary">We&apos;ve saved your order to your account.</p><p className="mt-5 text-sm text-text-secondary">Order <strong className="text-text-primary">{order.id}</strong> · Placed {new Date(order.placedAt).toLocaleDateString("en-US", { dateStyle: "long" })}</p></section>
    <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]"><section className="rounded-2xl border border-border p-6"><h2 className="text-xl font-bold">Order details</h2><div className="mt-4 divide-y divide-border">{order.items.map(({ product, quantity }) => <div key={product.id} className="flex justify-between gap-4 py-3 text-sm"><span>{product.title} <span className="text-text-secondary">× {quantity}</span></span><strong>{formatPrice(product.price * quantity)}</strong></div>)}</div><div className="mt-4 border-t border-border pt-4 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div><div className="mt-2 flex justify-between"><span>Shipping</span><span>{order.shipping === 0 ? "FREE" : formatPrice(order.shipping)}</span></div><div className="mt-2 flex justify-between"><span>Tax</span><span>{formatPrice(order.tax)}</span></div><div className="mt-3 flex justify-between text-lg font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></div>{order.paymentMethod && <p className="mt-4 border-t border-border pt-3 text-text-secondary">Paid with <strong className="text-text-primary">{order.paymentMethod}</strong></p>}</div></section><aside className="rounded-2xl border border-border p-6"><h2 className="font-bold">Delivery details</h2><address className="mt-3 text-sm not-italic leading-6 text-text-secondary">{order.shippingAddress.fullName}<br />{order.shippingAddress.line1}{order.shippingAddress.line2 && <><br />{order.shippingAddress.line2}</>}<br />{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}</address><div className="mt-5 border-t border-border pt-4 text-sm"><p className="flex items-center gap-2 font-semibold"><Truck size={18} className="text-accent-secondary" aria-hidden="true" /> {order.status === "cancelled" ? "Order cancelled" : "Status: " + order.status}</p><p className="mt-2 text-text-secondary">{order.tracking.find((step) => step.completed)?.description ?? order.tracking[0]?.description}</p></div></aside></div>
    <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/orders" className="flex items-center gap-2 rounded-full border border-border px-5 py-2.5 font-medium transition hover:bg-surface"><Package size={17} aria-hidden="true" /> View your orders</Link><Link href="/" className="rounded-full bg-accent px-6 py-2.5 font-semibold text-white transition hover:bg-accent-dark">Continue shopping</Link></div>
  </div>;
}
