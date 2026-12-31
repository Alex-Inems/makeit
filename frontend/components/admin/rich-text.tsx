"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function RichText({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || node.innerHTML === value) return;
    node.innerHTML = value || "";
  }, [value]);

  function apply(command: string, argument?: string) {
    ref.current?.focus();
    document.execCommand(command, false, argument);
    onChange(ref.current?.innerHTML || "");
  }

  function link() {
    const url = window.prompt("Link address");
    if (!url) return;
    apply("createLink", url);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#ece7f2]">
      <div className="flex flex-wrap gap-1 border-b border-[#ece7f2] bg-[#faf8fc] p-1.5">
        <Tool label="Bold" onClick={() => apply("bold")}>B</Tool>
        <Tool label="Italic" onClick={() => apply("italic")}><span className="italic">I</span></Tool>
        <Tool label="Heading" onClick={() => apply("formatBlock", "H2")}>H</Tool>
        <Tool label="List" onClick={() => apply("insertUnorderedList")}>List</Tool>
        <Tool label="Link" onClick={link}>Link</Tool>
      </div>
      <div
        ref={ref}
        role="textbox"
        aria-label="Blog"
        contentEditable
        suppressContentEditableWarning
        className="min-h-40 px-3 py-2 text-[15px] leading-7 outline-none [&_a]:underline [&_h2]:text-[20px] [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
        onInput={() => onChange(ref.current?.innerHTML || "")}
      />
    </div>
  );
}

function Tool({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} className="min-h-9 rounded-lg px-2.5 text-[13px] font-semibold" onMouseDown={(event) => event.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}
