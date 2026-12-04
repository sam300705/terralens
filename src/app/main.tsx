import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { AssamDemo } from "@/features/demo/AssamDemo";
import "./styles.css";

const WorkspaceApp = lazy(() => import("./WorkspaceApp"));
const showAssam = new URLSearchParams(window.location.search).get("demo") === "assam";

createRoot(document.getElementById("root")!).render(
  showAssam ? <AssamDemo /> : (
    <Suspense fallback={<p role="status" className="p-5 text-muted">Loading the map workspace…</p>}>
      <WorkspaceApp />
    </Suspense>
  ),
);
