"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { prefersReducedMotion } from "@/lib/storefront/defaults";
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
type Eligibility = {
  can_review: boolean;
  login_required: boolean;
  purchase_required: boolean;
  cooldown_until: string | null;
  reason: string;
};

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

function ReviewDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sf-review-back" onClick={onClose}>
      <div
        className="sf-review-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sf-review-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="sf-review-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2 id="sf-review-dialog-title">Write a review</h2>
        {children}
      </div>
    </div>
  );
}

function ReviewCard({ review }: { review: ReviewItem }) {
  return (
    <>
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
    </>
  );
}

function ReviewList({ reviews }: { reviews: ReviewItem[] }) {
  if (!reviews.length) return <p className="sf-meta">No reviews yet. Be the first.</p>;
  return (
    <ul className="sf-review-list">
      {reviews.map((review) => (
        <li key={review.id} className="sf-review-item">
          <ReviewCard review={review} />
        </li>
      ))}
    </ul>
  );
}

function ReviewReel({ reviews }: { reviews: ReviewItem[] }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (reviews.length < 2 || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % reviews.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [reviews.length]);
  if (!reviews.length) return <p className="sf-meta">No reviews yet. Be the first.</p>;
  return (
    <div className="sf-review-viewport" aria-live="polite">
      <ul className="sf-review-reel" style={{ transform: `translateX(-${frame * 100}%)` }}>
        {reviews.map((review) => (
          <li key={review.id} className="sf-review-item">
            <ReviewCard review={review} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewGate({ eligibility, pathname }: { eligibility: Eligibility | null; pathname: string }) {
  const storeHref = useStoreHref();
  if (!eligibility || eligibility.can_review) return null;
  if (eligibility.login_required) {
    return (
      <p className="sf-meta">
        <Link href={storeHref(`/account/login?next=${encodeURIComponent(pathname || "/")}`, pathname)}>Sign in</Link>
        {" "}to leave a review after you’ve bought something here.
      </p>
    );
  }
  if (eligibility.purchase_required) {
    return <p className="sf-meta">{eligibility.reason || "Buy a product first to leave a review."}</p>;
  }
  if (eligibility.cooldown_until) {
    const when = new Date(eligibility.cooldown_until);
    const label = Number.isFinite(when.getTime())
      ? when.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      : "48 hours";
    return <p className="sf-meta">You can post another review after {label}.</p>;
  }
  return <p className="sf-meta">{eligibility.reason || "Reviews aren’t available right now."}</p>;
}

function useReviews(endpoint: string) {
  const pathname = usePathname();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ count: 0, average: 0 });
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void storeFetch(endpoint, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setReviews(json.reviews ?? []);
        setSummary(json.summary ?? { count: 0, average: 0 });
        setEligibility(json.eligibility ?? null);
      })
      .catch(() => undefined);
  }, [pathname, endpoint]);

  async function submit(payload: ReviewPayload) {
    setBusy(true);
    setError("");
    try {
      const res = await storeFetch(
        endpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        pathname,
      );
      const json = await res.json();
      if (json.eligibility) setEligibility(json.eligibility);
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

  return { pathname, reviews, summary, eligibility, busy, error, open, setOpen, submit };
}

export function ProductReviews({ productId }: { productId: string }) {
  const { pathname, reviews, summary, eligibility, busy, error, open, setOpen, submit } = useReviews(
    `/api/shop/products/${productId}/reviews`,
  );
  const [showAll, setShowAll] = useState(false);
  const canWrite = Boolean(eligibility?.can_review);
  const shown = showAll ? reviews : reviews.slice(0, 3);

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
      <ReviewList reviews={shown} />
      {reviews.length > 3 ? (
        <button type="button" className="sf-reviews-more" onClick={() => setShowAll((open) => !open)}>
          {showAll ? "See less" : "See more"}
        </button>
      ) : null}
      <button type="button" className="sf-reviews-write" onClick={() => setOpen(true)}>
        Write a review
      </button>
      <ReviewDialog open={open} onClose={() => setOpen(false)}>
        {canWrite ? <ReviewForm onSubmit={submit} busy={busy} error={error} /> : <ReviewGate eligibility={eligibility} pathname={pathname} />}
      </ReviewDialog>
    </section>
  );
}

export function ShopReviews({ slide = false }: { slide?: boolean }) {
  const { pathname, reviews, summary, eligibility, busy, error, open, setOpen, submit } = useReviews("/api/shop/reviews");
  const canWrite = Boolean(eligibility?.can_review);
  const shown = reviews.slice(0, 8);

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
        <button type="button" className="sf-reviews-write" onClick={() => setOpen(true)}>
          Write a review
        </button>
      </div>
      {slide ? <ReviewReel reviews={shown} /> : <ReviewList reviews={shown} />}
      <ReviewDialog open={open} onClose={() => setOpen(false)}>
        {canWrite ? <ReviewForm onSubmit={submit} busy={busy} error={error} /> : <ReviewGate eligibility={eligibility} pathname={pathname} />}
      </ReviewDialog>
    </section>
  );
}
