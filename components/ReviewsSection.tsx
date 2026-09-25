"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiClientError } from "../lib/api";
import { useStore } from "../context/StoreContext";
import type { Product, Review } from "../types";
import Skeleton from "./ui/Skeleton";

const SORTS = [
  { id: "recent", label: "Most recent" },
  { id: "helpful", label: "Most helpful" },
  { id: "rating-high", label: "Highest rated" },
  { id: "rating-low", label: "Lowest rated" },
] as const;

type Sort = (typeof SORTS)[number]["id"];

const FALLBACK_REVIEWS: Review[] = [
  {
    id: "fallback-1",
    productId: "",
    authorName: "Sample Reviewer",
    rating: 5,
    title: "Exactly what I needed",
    body: "This product works as described and feels well made. I would happily recommend it.",
    helpful: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: "fallback-2",
    productId: "",
    authorName: "Sample Reviewer",
    rating: 4,
    title: "Great quality and value",
    body: "Solid build and fast delivery. Setup took a few minutes but the results are worth it.",
    helpful: 0,
    createdAt: new Date(Date.now() - 86_400_000 * 9).toISOString(),
  },
];

function Stars({ rating, label }: { rating: number; label?: string }) {
  const rounded = Math.round(rating);
  return (
    <p className="text-warning" aria-label={label ?? `${rating} out of 5 stars`}>
      {"★".repeat(rounded)}
      <span className="text-border">{"★".repeat(5 - rounded)}</span>
    </p>
  );
}

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal text-text-primary outline-none transition focus:border-accent";

export default function ReviewsSection({ product }: { product: Product }) {
  const { authUser } = useStore();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(product.reviewCount);
  const [sort, setSort] = useState<Sort>("recent");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [voted, setVoted] = useState<Set<string>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState("");
  const [formPending, setFormPending] = useState(false);

  const load = useCallback(async (nextSort: Sort, nextPage: number) => {
    setLoading(true);
    try {
      const data = await api.get<{ reviews: Review[]; total: number; page: number; pages: number }>(
        `/api/products/${product.id}/reviews?sort=${nextSort}&page=${nextPage}&limit=5`,
      );
      setReviews(data.reviews);
      setTotal(data.total);
      setPage(data.page);
      setPages(data.pages);
      setOfflineFallback(false);
    } catch (error) {
      if (error instanceof ApiClientError && error.isNetworkError) {
        setReviews(FALLBACK_REVIEWS);
        setTotal(product.reviewCount);
        setPages(1);
        setOfflineFallback(true);
      }
    } finally {
      setLoading(false);
    }
  }, [product.id, product.reviewCount]);

  useEffect(() => {
    void load(sort, 1);
  }, [load, sort]);

  async function voteHelpful(reviewId: string) {
    if (voted.has(reviewId)) return;
    setVoted((prev) => new Set(prev).add(reviewId));
    setReviews((prev) => prev.map((review) => (review.id === reviewId ? { ...review, helpful: review.helpful + 1 } : review)));
    try {
      await api.post(`/api/reviews/${reviewId}/helpful`);
    } catch {
      // Local count already updated; the vote simply won't persist.
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formPending) return;
    setFormError("");
    setFormPending(true);
    try {
      const { review } = await api.post<{ review: Review }>(`/api/products/${product.id}/reviews`, { rating, title: title.trim(), body: body.trim() });
      setReviews((prev) => [review, ...prev]);
      setTotal((prev) => prev + 1);
      setFormOpen(false);
      setTitle("");
      setBody("");
      setRating(5);
    } catch (error) {
      if (error instanceof ApiClientError && !error.isNetworkError) {
        setFormError(error.code === "REVIEW_EXISTS" ? "You have already reviewed this product." : error.message);
      } else {
        setFormError("Network unavailable. Please try again.");
      }
    } finally {
      setFormPending(false);
    }
  }

  return (
    <section id="reviews" className="mt-16 border-t border-border pt-12" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="reviews-heading" className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Customer Reviews
        </h2>
        {authUser && !formOpen && (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-text-primary transition hover:border-accent hover:bg-surface"
          >
            Write a review
          </button>
        )}
      </div>

      {offlineFallback && (
        <p role="status" className="mt-4 rounded-xl border border-warning/40 bg-surface px-4 py-3 text-sm text-text-secondary">
          Showing sample reviews while offline.
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <div>
          <p className="text-4xl font-bold tracking-tight text-text-primary">
            {product.rating.toFixed(1)}
            <span className="text-xl font-semibold text-text-secondary">/5</span>
          </p>
          <div className="mt-1"><Stars rating={product.rating} /></div>
          <p className="mt-2 text-sm text-text-secondary">{total.toLocaleString()} ratings</p>
        </div>

        <div className="min-w-0">
          {!authUser && !offlineFallback && (
            <p className="mb-5 text-sm text-text-secondary">
              <Link href={`/auth?redirect=/product/${product.id}`} className="font-semibold text-accent-secondary hover:underline">Sign in</Link> to write a review.
            </p>
          )}

          {formOpen && (
            <form onSubmit={submitReview} className="mb-6 space-y-3 rounded-2xl border border-border p-5">
              <label className="block text-sm font-semibold text-text-primary">
                Your rating
                <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className={inputClass}>
                  {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold text-text-primary">
                Review title
                <input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} className={inputClass} />
              </label>
              <label className="block text-sm font-semibold text-text-primary">
                Your review
                <textarea value={body} onChange={(event) => setBody(event.target.value)} required minLength={10} maxLength={2000} rows={4} className={inputClass} />
              </label>
              {formError && <p role="alert" className="rounded-xl border border-danger/40 px-3 py-2 text-sm text-danger">{formError}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" disabled={formPending} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60">
                  {formPending ? "Submitting…" : "Submit review"}
                </button>
                <button type="button" onClick={() => { setFormOpen(false); setFormError(""); }} className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-text-secondary">No reviews yet. Be the first to share your experience.</p>
          ) : (
            <>
              <div className="mb-5 flex items-center gap-2 text-sm">
                <label htmlFor="review-sort" className="font-semibold text-text-primary">Sort by:</label>
                <select
                  id="review-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-sm text-text-primary outline-none focus:border-accent"
                >
                  {SORTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </div>

              <div className="space-y-4">
                {reviews.map((review) => (
                  <article key={review.id} className="rounded-2xl border border-border p-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <Stars rating={review.rating} />
                      <h3 className="font-semibold text-text-primary">{review.title}</h3>
                    </div>
                    <p className="mt-2 text-xs text-text-secondary">
                      {review.authorName} · {new Date(review.createdAt).toLocaleDateString("en-US", { dateStyle: "long" })}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">{review.body}</p>
                    <button
                      type="button"
                      disabled={voted.has(review.id)}
                      onClick={() => void voteHelpful(review.id)}
                      className="mt-3 rounded-full border border-border px-3 py-1 text-xs font-medium text-text-secondary transition hover:border-accent hover:text-text-primary disabled:opacity-50"
                    >
                      Helpful ({review.helpful})
                    </button>
                  </article>
                ))}
              </div>

              {pages > 1 && (
                <div className="mt-6 flex items-center gap-3 text-sm">
                  <button type="button" disabled={page <= 1} onClick={() => void load(sort, page - 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold text-text-primary transition hover:bg-surface disabled:opacity-40">
                    Previous
                  </button>
                  <span className="text-text-secondary">Page {page} of {pages}</span>
                  <button type="button" disabled={page >= pages} onClick={() => void load(sort, page + 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold text-text-primary transition hover:bg-surface disabled:opacity-40">
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
