export const nurseEntryProgressKey = "nurse:reward-entry:v1";

export function nurseEntryScope(search: string): string {
  const params = new URLSearchParams(search);
  params.delete("story");
  return params.size > 0 ? `/nurse?${params}` : "/nurse";
}

export function readNurseEntryProgress(saved: string | null, entry: string): 0 | 1 | 2 {
  if (saved === `1:${entry}`) return 1;
  if (saved === `2:${entry}`) return 2;
  return 0;
}
