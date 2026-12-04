import { useId, useState } from "react";
import { buildReviewReport, reviewStatuses, type ReviewEvidence, type ReviewStatus } from "./reviewReport";

export function ReviewExport({ evidence }: { evidence: ReviewEvidence }) {
  const id = useId();
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<ReviewStatus>(reviewStatuses[0]);
  const [downloadRequested, setDownloadRequested] = useState(false);

  function downloadReview() {
    const { filename, text } = buildReviewReport(evidence, status, notes);
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadRequested(true);
  }

  return (
    <details className="mt-5 rounded-xl border border-line bg-background p-4">
      <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold text-primary">Export evidence review</summary>
      <p className="text-sm leading-6 text-muted">Keep the scene dates, sources and limitations together. Your notes stay in this page until you download them.</p>
      <label htmlFor={`${id}-status`} className="mt-4 block text-sm font-medium">Review status</label>
      <select id={`${id}-status`} value={status} onChange={event => setStatus(event.target.value as ReviewStatus)}
        className="mt-1.5 min-h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm">
        {reviewStatuses.map((value) => <option key={value}>{value}</option>)}
      </select>
      <label htmlFor={`${id}-notes`} className="mt-4 block text-sm font-medium">Reviewer notes <span className="font-normal text-muted">(optional)</span></label>
      <textarea id={`${id}-notes`} rows={3} maxLength={1000} value={notes}
        onChange={event => setNotes(event.target.value)}
        placeholder="What changed? What still needs checking?"
        aria-describedby={`${id}-limit`}
        className="mt-1.5 w-full resize-y rounded-lg border border-input bg-surface px-3 py-2 text-sm placeholder:text-muted" />
      <p id={`${id}-limit`} className="mt-1 text-xs text-muted">Up to 1,000 characters. No upload.</p>
      <button type="button" onClick={downloadReview}
        className="mt-4 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
        Download review (.txt)
      </button>
      <p role="status" className="mt-2 text-xs text-muted">{downloadRequested ? "Download requested in your browser." : ""}</p>
    </details>
  );
}
