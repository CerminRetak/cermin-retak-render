import React from "react";
import { Composition } from "remotion";
import { StarterTest, STARTER_FRAMES } from "./videos/_starter/test/StarterTest";
import { Dutchman, DUTCHMAN_FRAMES } from "./videos/dutchman/Dutchman";

// Register each new short here, e.g.:
// <Composition id="MyShort" component={MyShort} durationInFrames={MY_FRAMES} fps={30} width={1080} height={1920} />
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StarterTest" component={StarterTest} durationInFrames={STARTER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dutchman" component={Dutchman} durationInFrames={DUTCHMAN_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
