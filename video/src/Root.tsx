import { Composition } from "remotion";
import { LangBench } from "./LangBench";

export const Root = () => (
  <Composition id="LangBench" component={LangBench} width={1080} height={1080} fps={60} durationInFrames={600} />
);
