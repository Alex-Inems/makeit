"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";
import { friendlyStoreError } from "@/lib/storefront/errors";

export type ReviewItem = {
  id: string;
  author_name: string;
  rating: number;
  title?: string | null;
  body: string;
  created_at: string;
};

type Summary = { count: number; average: number };
type ReviewPayload = { author_name: string; rating: number; body: string };

function Stars({ value, onChange, label }: { value: number; onChange?: (n: number) => void; label?: string }) {
  return (
    <div className={`sf-stars${onChange ? " is-picker" : ""}`} role={onChange ? "radiogroup" : "img"} aria-label={label || `${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            className={`sf-star${n <= value ? " is-on" : ""}`}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            aria-checked={n === value}
            role="radio"
            onClick={() => onChange(n)}
          >
            <span aria-hidden="true">★</span>
          </button>
        ) : (
          <span key={n} className={`sf-star${n <= value ? " is-on" : ""}`} aria-hidden="true">
            ★
          </span>
        ),
      )}
    </div>
  );
}

function ReviewForm({
  onSubmit,
  busy,
  error,
}: {
  onSubmit: (payload: ReviewPayload) => Promise<void>;
  busy: boolean;
  error: string;
}) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");

  return (
    <form
      className="sf-review-form"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit({ author_name: name, rating, body });
      }}
    >
      <div className="sf-field sf-rating-field">
        <span>Your rating</span>
        <Stars value={rating} onChange={setRating} label="Your rating" />
      </div>
      <label className="sf-field">
        <span>Your name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Name" />
      </label>
      <label className="sf-field">
        <span>Your review</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          minLength={3}
          maxLength={2000}
          rows={3}
          placeholder="What did you think?"
          enterKeyHint="done"
          autoComplete="off"
        />
      </label>
      {error ? <p className="sf-notice" role="status">{error}</p> : null}
      <button type="submit" className="sf-cta" disabled={busy}>
        {busy ? "Posting…" : "Post review"}
      </button>
    </form>
  );
}

function ReviewList({ reviews }: { reviews: ReviewItem[] }) {
  if (!reviews.length) return <p className="sf-meta">No reviews yet. Be the first.</p>;
  return (
    <ul className="sf-review-list">
      {reviews.map((review) => (
        <li key={review.id} className="sf-review-item">
          <div className="sf-review-head">
            <span className="sf-review-avatar" aria-hidden="true">
              {(review.author_name || "?").trim().charAt(0).toUpperCase()}
            </span>
            <div className="sf-review-meta">
              <strong>{review.author_name}</strong>
              <Stars value={review.rating} />
            </div>
            <time dateTime={review.created_at}>
              {new Date(review.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </time>
          </div>
          <p className="sf-review-body">{review.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const pathname = usePathname();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ count: 0, average: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void storeFetch(`/api/shop/products/${productId}/reviews`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setReviews(json.reviews ?? []);
        setSummary(json.summary ?? { count: 0, average: 0 });
      })
      .catch(() => undefined);
  }, [pathname, productId]);

  async function submit(payload: ReviewPayload) {
    setBusy(true);
    setError("");
    try {
      const res = await storeFetch(
        `/api/shop/products/${productId}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        pathname,
      );
      const json = await res.json();
      if (!res.ok) {
        setError(friendlyStoreError(json.error, "Couldn’t post your review. Please try again."));
        return;
      }
      setReviews(json.reviews ?? []);
      setSummary(json.summary ?? { count: 0, average: 0 });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sf-reviews" aria-label="Product reviews">
      <div className="sf-reviews-header">
        <h2 className="sf-title" style={{ fontSize: 16 }}>
          Reviews
        </h2>
        {summary.count ? (
          <p className="sf-meta">
            {summary.average} ★ · {summary.count}
          </p>
        ) : null}
      </div>
      <ReviewList reviews={reviews} />
      {open ? (
        <ReviewForm onSubmit={submit} busy={busy} error={error} />
      ) : (
        <button type="button" className="sf-btn-secondary" onClick={() => setOpen(true)}>
          Write a review
        </button>
      )}
    </section>
  );
}

export function ShopReviews() {
  const pathname = usePathname();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ count: 0, average: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/reviews", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setReviews(json.reviews ?? []);
        setSummary(json.summary ?? { count: 0, average: 0 });
      })
      .catch(() => undefined);
  }, [pathname]);

  async function submit(payload: ReviewPayload) {
    setBusy(true);
    setError("");
    try {
      const res = await storeFetch(
        "/api/shop/reviews",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        pathname,
      );
      const json = await res.json();
      if (!res.ok) {
        setError(friendlyStoreError(json.error, "Couldn’t post your review. Please try again."));
        return;
      }
      setReviews(json.reviews ?? []);
      setSummary(json.summary ?? { count: 0, average: 0 });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sf-reviews sf-shop-reviews" aria-label="Store reviews">
      <div className="sf-reviews-header">
        <div>
          <h2 className="sf-reviews-title">What shoppers say</h2>
          {summary.count ? (
            <p className="sf-reviews-summary">
              <span className="sf-reviews-avg">{summary.average.toFixed(1)}</span>
              <Stars value={Math.round(summary.average)} />
              <span className="sf-meta">{summary.count} review{summary.count === 1 ? "" : "s"}</span>
            </p>
          ) : (
            <p className="sf-meta">Honest notes from people who bought here</p>
          )}
        </div>
        {!open ? (
          <button type="button" className="sf-reviews-write" onClick={() => setOpen(true)}>
            Write a review
          </button>
        ) : null}
      </div>
      <ReviewList reviews={reviews.slice(0, 6)} />
      {open ? <ReviewForm onSubmit={submit} busy={busy} error={error} /> : null}
    </section>
  );
}
