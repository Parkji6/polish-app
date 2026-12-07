import type { Item } from "@/lib/vocab/types";

/** Gender, verb forms and the example phrase, whichever the word has. */
export default function WordDetails({ item }: { item: Item }) {
  const forms = [
    item.gender,
    item.formJa && `ja: ${item.formJa}`,
    item.formTy && `ty: ${item.formTy}`,
    item.aspectPartner && `pair: ${item.aspectPartner}`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-2">
      {forms.length > 0 && <p className="text-[13px] text-bd-ink2">{forms.join(" · ")}</p>}
      {item.examplePl && (
        <div className="border-l-2 border-bd-ember pl-3">
          <p className="bd-display-md text-[18px] text-bd-ink">{item.examplePl}</p>
          {item.exampleEn && <p className="text-[13px] text-bd-ink2">{item.exampleEn}</p>}
        </div>
      )}
    </div>
  );
}
