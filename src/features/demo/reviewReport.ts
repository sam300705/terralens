export type ReviewEvidence = {
  id: string;
  title: string;
  location: string;
  scenes: readonly { role: string; acquired: string; source: string }[];
  sources: readonly { label: string; url: string }[];
  limitations: readonly string[];
};

export const reviewStatuses = ["Needs review", "Ready for human review"] as const;
export type ReviewStatus = (typeof reviewStatuses)[number];

export function buildReviewReport(evidence: ReviewEvidence, status: ReviewStatus, notes: string, now = new Date()) {
  return {
    filename: `terralens-${evidence.id}-review.txt`,
    text: [
      "TerraLens evidence review",
      evidence.title,
      evidence.location,
      `Case: ${evidence.id}`,
      `Exported (UTC): ${now.toISOString()}`,
      `Review status: ${status}`,
      "",
      "Observations",
      ...evidence.scenes.map((scene) => `- ${scene.role}: ${scene.acquired} | ${scene.source}`),
      "",
      "Sources",
      ...evidence.sources.map((source) => `- ${source.label}: ${source.url}`),
      "",
      "Limitations",
      ...evidence.limitations.map((limit) => `- ${limit}`),
      "",
      "Reviewer notes (not independently verified)",
      notes.replace(/\r\n?/g, "\n").trim().slice(0, 1000) || "No notes provided.",
      "",
    ].join("\n"),
  };
}
