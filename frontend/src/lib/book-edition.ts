type EditionValue = number | string | null | undefined;

function getEditionNumber(edition: EditionValue): number | null {
  if (edition === null || edition === undefined || edition === "") return null;
  const value = typeof edition === "number" ? edition : Number.parseInt(edition, 10);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function formatEdition(edition: EditionValue): string | null {
  const value = getEditionNumber(edition);
  if (value === null) return null;
  const lastTwoDigits = value % 100;
  const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13
    ? "th"
    : value % 10 === 1
      ? "st"
      : value % 10 === 2
        ? "nd"
        : value % 10 === 3
          ? "rd"
          : "th";
  return `${value}${suffix} Edition`;
}

export function editionBadgeColor(edition: EditionValue): string {
  const colors = [
    "border-sky-200/40 bg-sky-600 text-white",
    "border-emerald-200/40 bg-emerald-600 text-white",
    "border-violet-200/40 bg-violet-600 text-white",
    "border-amber-200/40 bg-amber-500 text-slate-950",
    "border-rose-200/40 bg-rose-600 text-white",
    "border-cyan-200/40 bg-cyan-600 text-white",
  ];
  const value = getEditionNumber(edition);
  return value === null ? colors[0] : colors[(value - 1) % colors.length];
}
