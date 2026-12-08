import React from "react";
import type { Scene } from "../../schema/episode";
import { TitleCardScene } from "./TitleCardScene";
import { QuoteMomentScene } from "./QuoteMomentScene";
import { SplitCompareScene } from "./SplitCompareScene";
import { StatRevealScene } from "./StatRevealScene";
import { TimelineScene } from "./TimelineScene";
import { DiagramFlowScene } from "./DiagramFlowScene";
import { CallToActionScene } from "./CallToActionScene";

interface SceneRendererProps {
  scene: Scene;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({ scene }) => {
  switch (scene.type) {
    case "title-card":
      return <TitleCardScene scene={scene} />;
    case "quote-moment":
      return <QuoteMomentScene scene={scene} />;
    case "split-compare":
      return <SplitCompareScene scene={scene} />;
    case "stat-reveal":
      return <StatRevealScene scene={scene} />;
    case "timeline":
      return <TimelineScene scene={scene} />;
    case "diagram-flow":
      return <DiagramFlowScene scene={scene} />;
    case "call-to-action":
      return <CallToActionScene scene={scene} />;
  }
};
