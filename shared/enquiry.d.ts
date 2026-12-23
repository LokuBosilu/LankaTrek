export type Tour = { id: number; slug: string; url: string; title: string; region: string; place: string; lat: number; lon: number; days: number; duration: string; from: number; group: number[] | null; kinds: string[]; level: string | null; km: number | null; climb: number | null; ages: string | null; pickup: string | null; pickupTime: string | null; overview: string[]; highlights: string[]; days_: { n: number; title: string; text: string[]; km?: string | null; up?: string | null }[]; bring: string[]; notice: string[]; includes: string[]; excludes: string[]; pics: string[] };
export const WHATSAPP: string, EMAIL: string;
export function price(tour: Tour | null | undefined, people: number): { total: number; each: number } | null;
export function isCamping(tour: Tour): boolean;
export type Result = { ok: true; text: string; total: number | null; whatsapp: string; email: string } | { ok: false; errors: Record<string, string> };
export function buildEnquiry(input: unknown, tours: Tour[], now?: number): Result;
