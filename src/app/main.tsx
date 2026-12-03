import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { OfflineScenePanel } from "@/features/workspace/OfflineScenePanel";
import { WorkspaceMap } from "@/features/workspace/WorkspaceMap";
import type { ImageryScene } from "@/geo/providers";
import "./styles.css";

function App() {
  const [scene, setScene] = useState<ImageryScene | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh flex-col bg-background text-foreground">
        <header className="flex items-baseline gap-3 border-b border-line px-5 py-3.5">
          <h1 className="text-lg font-semibold tracking-tight">TerraLens</h1>
          <span className="text-xs text-muted">Observation workspace</span>
        </header>
        <div className="flex flex-1 flex-col md:flex-row">
          <WorkspaceMap scene={scene} />
          <OfflineScenePanel hasScene={Boolean(scene)} onSceneChange={setScene} />
        </div>
      </main>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
