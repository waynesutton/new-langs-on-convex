import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

let started = false;
export function loadFont() {
  if (started) return;
  started = true;
  const wait = delayRender("Loading fonts");
  const faces = [
    new FontFace("Instrument Sans", `url(${staticFile("instrument-sans-latin-wdth-normal.woff2")})`, { weight: "400 700", stretch: "75% 100%" }),
    new FontFace("Martian Mono", `url(${staticFile("martian-mono-latin-wdth-normal.woff2")})`, { weight: "100 800", stretch: "75% 112.5%" }),
  ];
  Promise.all(faces.map((f) => f.load().then((x) => document.fonts.add(x)))).then(() => continueRender(wait)).catch(cancelRender);
}
