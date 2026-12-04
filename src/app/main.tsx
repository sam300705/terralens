import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { AssamDemo } from "@/features/demo/AssamDemo";
import { SilcharDemo } from "@/features/demo/SilcharDemo";
import "./styles.css";

const WorkspaceApp = lazy(() => import("./WorkspaceApp"));
const demo = new URLSearchParams(window.location.search).get("demo");

createRoot(document.getElementById("root")!).render(
  demo === "silchar" ? <SilcharDemo /> : demo === "assam" ? <AssamDemo /> : (
    <Suspense fallback={<p role="status" className="p-5 text-muted">Loading the map workspace…</p>}>
      <WorkspaceApp />
    </Suspense>
  ),
);
