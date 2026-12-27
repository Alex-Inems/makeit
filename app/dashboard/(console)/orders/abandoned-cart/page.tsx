"use client";

import { useMemo, useState } from "react";
import { Field, areaClass, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

const DEFAULT_SUBJECT = "Where'd you go? You still haven't purchased {product_names}";
const DEFAULT_BODY =
  "Hi {fullname}\n\nWhere'd you go? One minute you were attempting to pay for {product_names} , then we lost you.\n\nDid you have any issue making the payment? If you did, please reply this email, and we'll help right away.\n\nIf you got distracted (all of us do), click the button below to complete your purchase";
const DEFAULT_CTA = "Complete your purchase 😊";

export default function Page() {
  const [testTo, setTestTo] = useState("");
  const [testNote, setTestNote] = useState("");

  return (
    <SettingsForm
      title="Abandoned Cart Email"
      subtitle="You can customize your stores abandoned cart email template content."
      stayOnSave
      saveLabel="Save E-mail Design"
      build={(form, current) => ({
        settings: {
          ...current.settings,
          notifications: {
            ...((current.settings.notifications as object) || {}),
            abandoned_cart_email: {
              subject: String(form.get("subject") || DEFAULT_SUBJECT),
              body: String(form.get("body") || DEFAULT_BODY),
              cta: String(form.get("cta") || DEFAULT_CTA),
            },
          },
        },
      })}
    >
      {(current) => {
        const saved = ((current.settings.notifications as { abandoned_cart_email?: Record<string, string> } | undefined)
          ?.abandoned_cart_email || {}) as Record<string, string>;
        return (
          <AbandonedCartFields
            subject={saved.subject || DEFAULT_SUBJECT}
            body={saved.body || DEFAULT_BODY}
            cta={saved.cta || DEFAULT_CTA}
            testTo={testTo}
            testNote={testNote}
            onTestTo={setTestTo}
            onTest={() => setTestNote("Save your design first: the test sends what is stored, not unsaved edits.")}
          />
        );
      }}
    </SettingsForm>
  );
}

function AbandonedCartFields({
  subject,
  body,
  cta,
  testTo,
  testNote,
  onTestTo,
  onTest,
}: {
  subject: string;
  body: string;
  cta: string;
  testTo: string;
  testNote: string;
  onTestTo: (value: string) => void;
  onTest: () => void;
}) {
  const preview = useMemo(
    () => ({
      subject: subject.replaceAll("{product_names}", "Sample Product 1, Sample Product 2"),
      body: body.replaceAll("{fullname}", "Akin Chinedu").replaceAll("{product_names}", "Sample Product 1, Sample Product 2"),
    }),
    [subject, body],
  );

  return (
    <>
      <h2 className="text-[16px] font-semibold">Email Details</h2>
      <Field label="Email Subject*">
        <input name="subject" defaultValue={subject} placeholder="Finish your purchase of {product_names}" className={inputClass} />
      </Field>
      <Field label="E-mail Content*">
        <textarea name="body" defaultValue={body} className={areaClass} />
      </Field>
      <p className="text-[13px] text-muted">
        Use {"{fullname}"}, {"{checkout_url}"}, {"{product_names}"} in your subject or body and we&apos;ll swap in each customer&apos;s values.
      </p>
      <h2 className="text-[16px] font-semibold">Call to Action</h2>
      <p className="text-[13px] text-muted">Set up your Call-to-Action Button</p>
      <Field label="CTA Button Text*">
        <input name="cta" defaultValue={cta} placeholder="Enter a button label" className={inputClass} />
      </Field>
      <h2 className="text-[16px] font-semibold">Send a test email</h2>
      <p className="text-[13px] text-muted">
        Send the saved email design to an inbox of your choice. Save your design first: the test sends what is stored, not unsaved edits.
      </p>
      <Field label="Send to">
        <input value={testTo} onChange={(event) => onTestTo(event.target.value)} placeholder="you@example.com" className={inputClass} />
      </Field>
      <button type="button" className="p-btn p-btn-secondary" onClick={onTest}>
        Send test
      </button>
      {testNote ? <p className="text-[13px] text-muted">{testNote}</p> : null}
      <h2 className="text-[16px] font-semibold">Preview</h2>
      <p className="text-[13px] text-muted">This is what your users see when you hit &apos;send&apos;.</p>
      <div className="rounded-xl border border-line p-4">
        <p className="font-semibold">{preview.subject}</p>
        <p className="mt-3 whitespace-pre-wrap text-[14px]">{preview.body}</p>
        <span className="mt-4 inline-flex rounded-full bg-[#ff751f] px-4 py-2 text-[14px] font-semibold text-white">{cta}</span>
      </div>
    </>
  );
}
