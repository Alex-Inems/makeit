"use client";

export function OutlineEditor({
  label,
  help,
  lines,
  onChange,
}: {
  label: string;
  help: string;
  lines: string[];
  onChange: (lines: string[]) => void;
}) {
  return (
    <div>
      <p className="text-[14px] font-medium">{label}</p>
      <p className="mt-0.5 text-[13px] font-normal leading-5 text-[#667085]">{help}</p>
      <div className="mt-2 space-y-2">
        {lines.map((line, index) => (
          <div key={`outline-${index}`} className="flex gap-2">
            <input
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#ece7f2] px-3 text-[14px]"
              value={line}
              placeholder={`Step ${index + 1}`}
              onChange={(event) => onChange(lines.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
            />
            <button type="button" className="h-11 rounded-xl border border-[#ece7f2] px-3 text-[13px]" onClick={() => onChange(lines.filter((_, itemIndex) => itemIndex !== index))}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="h-10 rounded-full border border-[#ece7f2] px-4 text-[14px]" onClick={() => onChange([...lines, ""])}>
          Add a line
        </button>
      </div>
    </div>
  );
}
