/** Owner calendar. Clients abroad and a UTC Broker must agree at midnight. */
const hour = 3_600_000;
export function japanDay(iso: string): string | null {
  if (typeof iso !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(iso)) return null;
  const instant = Date.parse(iso);
  if (!Number.isFinite(instant) || Number(iso.slice(11, 13)) > 23 ||
      new Date(iso.slice(0, 10)).toISOString().slice(0, 10) !== iso.slice(0, 10)) return null;
  return new Date(instant + 9 * hour).toISOString().slice(0, 10);
}
export function previousJapanDay(now: Date): string {
  return new Date(now.getTime() + (9 - 24) * hour).toISOString().slice(0, 10);
}
export function isYesterdayContinuation(text: string): boolean {
  return /^(?:昨日|きのう)の(?:続き|つづき)(?:から|を)?(?:再開|再開して|お願い|お願いします|やって|進めて|続けて)?[!。?]*$/u
    .test(text.normalize("NFKC").replace(/[\s、,]/gu, ""));
}
