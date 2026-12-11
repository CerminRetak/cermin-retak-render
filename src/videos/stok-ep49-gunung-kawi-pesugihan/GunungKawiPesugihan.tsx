// "Gunung Kawi: Pesugihan" — Stok 50 Ep 49, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep49-gunung-kawi-pesugihan/): 223 kata, VO 97,98 s. Composition id `GunungKawiPesugihan`.
import React from "react";
import * as THREE from "three";
import { FlowShot, FlowStack, PostChain } from "./flow/FlowShot";
import { World } from "./world";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Captions } from "./CaptionLayer";
import { timeline, rig, TOTAL, dofAt, lightAt } from "./story";
import { useCurrentFrame } from "remotion";

const makeWorld = () => new World();

/** post chain: ink -> lens blur -> bloom -> neutral tone -> grade per flight light
 * (senja/pagi golden, malam night). NO grain. */
const makePost = (scene: THREE.Scene, cam: THREE.PerspectiveCamera): PostChain => {
  const ink = new InkPass(scene, cam);
  const lens = new LensBlur();
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.55, intensity: 0.5 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.night, GRADE_STRENGTH.night);
  return {
    before: [ink, lens.pre, lens.main],
    after: [bloom, tone, grade],
    frame: ({ f, cam: c, focus }) => {
      lens.focus = c.position.distanceTo(focus);
      lens.cInf = dofAt(f).cInf;
      gradeFor(grade, lightAt(f));
    },
    dispose: () => {
      const safe = (o: { dispose?: unknown }) => { if (typeof o.dispose === "function") (o as { dispose: () => void }).dispose(); };
      safe(lens); safe(bloom); safe(tone); safe(grade);
    },
  };
};

export const GunungKawiPesugihan: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <FlowStack layers={timeline.layersAt(f)} background="#060f1e"
      render={(l) => <FlowShot id={l.id} alpha={l.alpha} rig={rig} timeline={timeline} makeWorld={makeWorld} makePost={makePost} />}>
      <Captions />
    </FlowStack>
  );
};

export const GUNUNG_KAWI_PESUGIHAN_FRAMES = TOTAL;
