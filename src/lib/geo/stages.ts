// The nine stages a GEO analysis moves through. The progress view shows these
// with the real counts the job writes to `geo_analyses.progress`.

export const STAGES = [
  "Reading your website",
  "Understanding what you offer",
  "Writing same-intent wordings",
  "Asking the AI engines",
  "Reading every answer",
  "Finding the brands and sources AI uses",
  "Checking the leading competitor’s site",
  "Calculating scores and ranges",
  "Writing your report",
] as const;

export type GeoProgress = {
  asked?: number; // answers collected so far
  total?: number; // answers planned
  failed?: number;
  pagesRead?: number;
  note?: string;
};
