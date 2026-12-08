import React from "react";
import type { Scene } from "../../schema/episode";
import type { CanvasTheme } from "../../lib/theme";
import { TitleCardScene } from "./TitleCardScene";
import { QuoteMomentScene } from "./QuoteMomentScene";
import { SplitCompareScene } from "./SplitCompareScene";
import { StatRevealScene } from "./StatRevealScene";
import { TimelineScene } from "./TimelineScene";
import { DiagramFlowScene } from "./DiagramFlowScene";
import { CallToActionScene } from "./CallToActionScene";
import { PunchBeatScene } from "./PunchBeatScene";

interface SceneRendererProps {
  scene: Scene;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  durationFrames,
  canvasTheme,
  sceneIndex,
}) => {
  switch (scene.type) {
    case "title-card":
      return (
        <TitleCardScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "quote-moment":
      return (
        <QuoteMomentScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "split-compare":
      return (
        <SplitCompareScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "stat-reveal":
      return (
        <StatRevealScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "timeline":
      return (
        <TimelineScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "diagram-flow":
      return (
        <DiagramFlowScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "call-to-action":
      return (
        <CallToActionScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
    case "punch-beat":
      return (
        <PunchBeatScene
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      );
  }
};
