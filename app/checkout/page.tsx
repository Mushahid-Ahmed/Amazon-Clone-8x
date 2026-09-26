"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Lock, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useRequireAuth, useStore } from "../../context/StoreContext";
import { ApiClientError } from "../../lib/api";
import type { Address } from "../../types";
import { estimateOrderTotals, formatPrice } from "../../lib/utils";

const STEPS = ["Shipping", "Payment", "Review"] as const;

const emptyAddress: Address = {
  id: "checkout-address",
  fullName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "United States",
  isDefault: false,
};

const ADDRESS_FIELDS: Array<[keyof Address, string, string]> = [
  ["fullName", "Full name", "sm:col-span-2"],
  ["line1", "Address line 1", "sm:col-span-2"],
  ["line2", "Address line 2 (optional)", "sm:col-span-2"],
  ["city", "City", "sm:col-span-2"],
  ["state", "State", ""],
  ["postalCode", "ZIP code", ""],
];

const REQUIRED_ADDRESS_FIELDS: Array<keyof Address> = ["fullName", "line1", "city", "state", "postalCode"];

type PaymentMode = "card" | "cod";

interface CardFields {
  number: string;
  expiry: string;
  cvv: string;
  name: string;
}

const emptyCard: CardFields = { number: "", expiry: "", cvv: "", name: "" };

function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function expiryIsFuture(value: string): boolean {
  const [month, year] = value.split("/");
  const monthNumber = Number(month);
  if (monthNumber < 1 || monthNumber > 12) return false;
  const now = new Date();
  const expiryYear = 2000 + Number(year);
  const endOfMonth = new Date(expiryYear, monthNumber, 0, 23, 59, 59);
  return endOfMonth >= now;
}

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotal, authUser, hydrated, placeOrderRemote } = useStore();
  useRequireAuth("/checkout");

  const [step, setStep] = useState(0);
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [mode, setMode] = useState<PaymentMode>("card");
  const [card, setCard] = useState<CardFields>(emptyCard);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const defaultAddress = authUser?.addresses.find((item) => item.isDefault);
    if (defaultAddress) setAddress(defaultAddress);
  }, [hydrated, authUser]);

  const { subtotal, shipping, tax, total } = estimateOrderTotals(cartSubtotal, Boolean(authUser?.isPrime));
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0);
  const cardDigits = card.number.replace(/\D/g, "");
  const cardLast4 = cardDigits.slice(-4);

  function updateAddress(field: keyof Address, value: string) {
    setAddress((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function continueFromShipping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = Object.fromEntries(
      REQUIRED_ADDRESS_FIELDS.filter((field) => !String(address[field]).trim()).map((field) => [field, "Required"]),
    ) as Record<string, string>;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) setStep(1);
  }

  function continueFromPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (mode === "card") {
      if (cardDigits.length < 15 || cardDigits.length > 16) nextErrors.number = "Enter a 15 or 16 digit card number.";
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) nextErrors.expiry = "Use MM/YY.";
      else if (!expiryIsFuture(card.expiry)) nextErrors.expiry = "That card has expired.";
      if (!/^\d{3,4}$/.test(card.cvv)) nextErrors.cvv = "3 or 4 digits.";
      if (!card.name.trim()) nextErrors.name = "Required.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setSubmitError("");
      setStep(2);
    }
  }

  // The mock gateway resolves a method from its trailing four digits, so only
  // that fragment leaves the browser — the card number itself is never sent.
  function paymentMethodLabel(): string {
    return mode === "cod" ? "Cash on delivery" : `Card ending in ${cardLast4}`;
  }

  async function submitOrder() {
    if (submitting || cart.length === 0) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const order = await placeOrderRemote(address, paymentMethodLabel());
      router.push(`/order-confirmation/${order.id}`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSubmitError(
          error.isNetworkError
            ? "We couldn't reach the store. Check your connection and try again."
            : error.message,
        );
        if (error.code === "PAYMENT_DECLINED" || error.code === "INVALID_PAYMENT_METHOD") setStep(1);
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  if (cart.length === 0 && submitting) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">Placing your order…</h1>
        <p className="mt-3 text-text-secondary">Hang tight — we&apos;re confirming your order.</p>
      </div>
    );
  }

  if (hydrated && authUser && cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">Your cart is empty</h1>
        <p className="mt-3 text-text-secondary">Add items to your cart to start checkout.</p>
        <Link href="/search" className="mt-8 inline-block rounded-full bg-accent px-7 py-3 font-semibold text-white transition hover:bg-accent-dark">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <nav aria-label="Checkout progress" className="no-scrollbar mb-10 flex items-center justify-center overflow-x-auto">
        {STEPS.map((label, index) => (
          <div key={label} className="flex shrink-0 items-center">
            <div className={`flex items-center gap-1.5 text-xs sm:gap-2 sm:text-sm ${index <= step ? "font-semibold text-text-primary" : "text-text-secondary"}`}>
              <span
                aria-current={index === step ? "step" : undefined}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold sm:h-8 sm:w-8 ${
                  index < step
                    ? "bg-accent text-white"
                    : index === step
                      ? "bg-accent text-white"
                      : "border border-border bg-background text-text-secondary"
                }`}
              >
                {index < step ? <Check size={16} aria-hidden="true" /> : index + 1}
              </span>
              <span>{label}</span>
            </div>
            {index < STEPS.length - 1 && (
              <span className={`mx-2 h-px w-5 shrink-0 sm:mx-3 sm:w-16 ${index < step ? "bg-accent" : "bg-border"}`} aria-hidden="true" />
            )}
          </div>
        ))}
      </nav>

      {!hydrated || !authUser ? (
        <p role="status" className="rounded-2xl border border-border bg-background p-6 text-center text-sm text-text-secondary">
          Preparing your secure checkout…
        </p>
      ) : (
        <div className="space-y-6">
          {step === 0 && (
            <form onSubmit={continueFromShipping} className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Shipping Address</h1>
              <p className="mt-1 text-sm text-text-secondary">Where should we deliver your order?</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {ADDRESS_FIELDS.map(([field, label, span]) => (
                  <label key={field} className={span}>
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{label}</span>
                    <input
                      value={String(address[field] ?? "")}
                      onChange={(event) => updateAddress(field, event.target.value)}
                      aria-invalid={errors[field] ? true : undefined}
                      className={`${inputClass} ${errors[field] ? "border-danger" : ""}`}
                    />
                    {errors[field] && <span role="alert" className="mt-1 block text-xs text-danger">{errors[field]}</span>}
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="mt-7 flex items-center gap-1.5 rounded-full bg-accent px-8 py-3 font-semibold text-white transition hover:bg-accent-dark"
              >
                Continue to Payment <ChevronRight size={18} aria-hidden="true" />
              </button>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={continueFromPayment} className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Payment</h1>
              <p className="mt-1 text-sm text-text-secondary">Choose how you&apos;d like to pay.</p>

              {submitError && (
                <p role="alert" className="mt-5 rounded-xl border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
                  {submitError}
                </p>
              )}

              <fieldset className="mt-6 space-y-3">
                <legend className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Method</legend>
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${mode === "card" ? "border-accent bg-surface" : "border-border"}`}>
                  <input type="radio" name="mode" checked={mode === "card"} onChange={() => setMode("card")} />
                  <span className="text-sm font-medium text-text-primary">Credit or debit card</span>
                </label>
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${mode === "cod" ? "border-accent bg-surface" : "border-border"}`}>
                  <input type="radio" name="mode" checked={mode === "cod"} onChange={() => setMode("cod")} />
                  <span className="text-sm font-medium text-text-primary">Cash on delivery</span>
                </label>
              </fieldset>

              {mode === "card" && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Card number</span>
                    <input
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={formatCardNumber(cardDigits)}
                      onChange={(event) => {
                        setCard((current) => ({ ...current, number: event.target.value.replace(/\D/g, "").slice(0, 16) }));
                        setErrors((current) => ({ ...current, number: "" }));
                      }}
                      placeholder="4242 4242 4242 4242"
                      aria-invalid={errors.number ? true : undefined}
                      className={`${inputClass} ${errors.number ? "border-danger" : ""}`}
                    />
                    {errors.number && <span role="alert" className="mt-1 block text-xs text-danger">{errors.number}</span>}
                  </label>
                  <label>
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Expiry</span>
                    <input
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={card.expiry}
                      onChange={(event) => {
                        setCard((current) => ({ ...current, expiry: formatExpiry(event.target.value) }));
                        setErrors((current) => ({ ...current, expiry: "" }));
                      }}
                      placeholder="MM/YY"
                      aria-invalid={errors.expiry ? true : undefined}
                      className={`${inputClass} ${errors.expiry ? "border-danger" : ""}`}
                    />
                    {errors.expiry && <span role="alert" className="mt-1 block text-xs text-danger">{errors.expiry}</span>}
                  </label>
                  <label>
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">CVV</span>
                    <input
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      type="password"
                      value={card.cvv}
                      onChange={(event) => {
                        setCard((current) => ({ ...current, cvv: event.target.value.replace(/\D/g, "").slice(0, 4) }));
                        setErrors((current) => ({ ...current, cvv: "" }));
                      }}
                      placeholder="123"
                      aria-invalid={errors.cvv ? true : undefined}
                      className={`${inputClass} ${errors.cvv ? "border-danger" : ""}`}
                    />
                    {errors.cvv && <span role="alert" className="mt-1 block text-xs text-danger">{errors.cvv}</span>}
                  </label>
                  <label className="sm:col-span-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Name on card</span>
                    <input
                      autoComplete="cc-name"
                      value={card.name}
                      onChange={(event) => {
                        setCard((current) => ({ ...current, name: event.target.value }));
                        setErrors((current) => ({ ...current, name: "" }));
                      }}
                      aria-invalid={errors.name ? true : undefined}
                      className={`${inputClass} ${errors.name ? "border-danger" : ""}`}
                    />
                    {errors.name && <span role="alert" className="mt-1 block text-xs text-danger">{errors.name}</span>}
                  </label>
                  <p className="text-xs text-text-secondary sm:col-span-2">
                    Test card: 4242 4242 4242 4242. This demo gateway approves cards ending 4242 or 5555 and declines 0000.
                    Only the last four digits are sent to the server.
                  </p>
                </div>
              )}

              <div className="mt-7 flex gap-3">
                <button type="button" onClick={() => setStep(0)} className="rounded-full border border-border px-6 py-3 font-medium text-text-primary transition hover:bg-surface">
                  Back
                </button>
                <button type="submit" className="flex items-center gap-1.5 rounded-full bg-accent px-8 py-3 font-semibold text-white transition hover:bg-accent-dark">
                  Review Order <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Review your order</h1>

              <ul className="mt-5 divide-y divide-border">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="flex gap-3 py-3 first:pt-0">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                      <Image src={product.images[0]} alt={product.title} fill sizes="56px" className="object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-text-primary">{product.title}</p>
                      <p className="text-xs text-text-secondary">Qty {quantity}</p>
                    </div>
                    <span className="text-sm font-semibold text-text-primary">{formatPrice(product.price * quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 grid gap-4 rounded-2xl bg-surface p-5 text-sm sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Ship to</h2>
                  <p className="mt-2 text-text-primary">
                    {address.fullName}
                    <br />
                    {address.line1}
                    {address.line2 && (
                      <>
                        <br />
                        {address.line2}
                      </>
                    )}
                    <br />
                    {address.city}, {address.state} {address.postalCode}
                  </p>
                  <button type="button" onClick={() => setStep(0)} className="mt-2 font-medium text-accent-secondary transition hover:text-accent-hover hover:underline">
                    Change
                  </button>
                </div>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Paying with</h2>
                  <p className="mt-2 text-text-primary">{paymentMethodLabel()}</p>
                  <button type="button" onClick={() => setStep(1)} className="mt-2 font-medium text-accent-secondary transition hover:text-accent-hover hover:underline">
                    Change
                  </button>
                </div>
              </div>

              <dl className="mt-5 space-y-2 border-t border-border pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</dt>
                  <dd className="font-medium text-text-primary">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Shipping</dt>
                  <dd className={shipping === 0 ? "font-semibold text-success" : "font-medium text-text-primary"}>{shipping === 0 ? "FREE" : formatPrice(shipping)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Estimated tax</dt>
                  <dd className="font-medium text-text-primary">{formatPrice(tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-lg font-bold text-text-primary">
                  <dt>Total</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>

              {submitError && (
                <p role="alert" className="mt-5 rounded-xl border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
                  {submitError}
                </p>
              )}

              <div className="mt-7 flex gap-3">
                <button type="button" onClick={() => setStep(1)} disabled={submitting} className="rounded-full border border-border px-6 py-3 font-medium text-text-primary transition hover:bg-surface disabled:opacity-50">
                  Back
                </button>
                <button
                  type="button"
                  onClick={submitOrder}
                  disabled={submitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-accent px-8 py-3 font-semibold text-white transition hover:bg-accent-dark disabled:cursor-wait disabled:opacity-60"
                >
                  <Lock size={16} aria-hidden="true" /> {submitting ? "Placing order…" : "Place Order"}
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-text-secondary">
        <ShieldCheck size={14} className="text-success" aria-hidden="true" />
        Card details are never stored — an order keeps only a label like “Card ending in 4242”.
      </p>
    </div>
  );
}
