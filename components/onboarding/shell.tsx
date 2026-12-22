"use client";

import type { ReactNode } from "react";
import { MakeitMark } from "@/components/admin/icons";

export function OnboardShell({
  step,
  total,
  title,
  hint,
  children,
  error,
  actions,
  onSubmit,
}: {
  step: number;
  total: number;
  title: string;
  hint: string;
  children: ReactNode;
  error?: string;
  actions: ReactNode;
  onSubmit?: () => void;
}) {
  const body = (
    <>
      <div className="onboard-mark">
        <MakeitMark fill="#1E40AF" />
        <span>Yangaa</span>
      </div>
      <p className="onboard-step">
        Step {step} of {total}
      </p>
      <div className="onboard-dots" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={index < step ? "is-on" : ""} />
        ))}
      </div>
      <h1 className="onboard-title">{title}</h1>
      <p className="onboard-hint">{hint}</p>
      {children}
      {error ? <p className="onboard-error">{error}</p> : null}
      {actions ? <div className="onboard-actions">{actions}</div> : null}
    </>
  );

  return (
    <main className="onboard">
      {onSubmit ? (
        <form
          className="onboard-card"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {body}
        </form>
      ) : (
        <div className="onboard-card">{body}</div>
      )}
    </main>
  );
}

export function OnboardNext({
  children,
  busy,
  disabled,
  onClick,
}: {
  children: ReactNode;
  busy?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button type={onClick ? "button" : "submit"} className="onboard-next" disabled={busy || disabled} onClick={onClick}>
      {busy ? "One moment…" : children}
    </button>
  );
}

export function OnboardBack({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="onboard-back" onClick={onClick}>
      Back
    </button>
  );
}
