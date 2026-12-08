export function isNurseRewardCheckpoint(slide: number, slideCount: number): boolean {
  return Number.isInteger(slide) && slide >= 1 && slide <= slideCount && (slide === 1 || slide % 5 === 0);
}

export function readNurseSlide(url: URL, path: string, slideCount: number): number | null {
  const pathname = url.pathname.replace(/\/$/, "");
  const prefix = `${path}/slide/`;
  if (pathname !== path && !pathname.startsWith(prefix)) return null;
  const value = pathname === path ? (url.searchParams.get("story") || "1") : pathname.slice(prefix.length);
  const slide = /^\d+$/.test(value) ? Number(value) : 0;
  if (slide >= 1 && slide <= slideCount) return slide;
  return pathname === path ? 1 : null;
}

export function getNurseSlideHref(path: string, slide: number, query = ""): string {
  const params = new URLSearchParams(query);
  params.delete("story");
  const search = params.toString();
  return `${slide === 1 ? path : `${path}/slide/${slide}`}${search ? `?${search}` : ""}`;
}
