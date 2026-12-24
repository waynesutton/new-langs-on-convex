import { loadFont } from "./font";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

loadFont();
const GO = "#3fcf63", DEEP = "#2fb552", INK = "#0c1a10", PALE = "#edf2ed";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);

// The first line of the counting function in each language, copied from app/src/sources.
const CODE = [
  { name: "zerolang", logo: "zerolang.png", code: "026f: 80 82 80 80 00" },
  { name: "Blood", logo: "blood.svg", code: "pub fn left(flags: [u8]) -> u32 {" },
  { name: "Ultra", logo: "ultra.svg", code: "io left (p:i64, len:i64)" },
  { name: "Mk", logo: "mk.svg", code: "export Left(flags: []u8): int {" },
  { name: "Truss", code: "function left(flags: &Slice<UInt8>)" },
  { name: "Alang", logo: "alang.svg", code: "def left(flags):" },
  { name: "Ship", logo: "ship.svg", code: "(fn left ((flags Std.Bytes))" },
];
// Production timings for sorting 10,000 todos inside a Convex mutation, in microseconds.
const RACE = [
  { name: "zerolang", logo: "zerolang.png", us: 32.0 },
  { name: "Blood", logo: "blood.svg", us: 45.7 },
  { name: "TypeScript", us: 99.2 },
  { name: "Ultra", logo: "ultra.svg", us: 145 },
];

const Mark = ({ name, logo, size }: { name: string; logo?: string; size: number }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", background: "#fff", color: INK, display: "grid", placeItems: "center", fontWeight: 700, fontSize: size * 0.42, flex: "none" }}>
    {logo ? <Img src={staticFile(logo)} style={{ width: size * 0.66, height: size * 0.66, objectFit: "contain" }} /> : name.slice(0, 2)}
  </div>
);

const Title = ({ children, size }: { children: React.ReactNode; size: number }) => (
  <div style={{ fontSize: size, lineHeight: 0.95, fontWeight: 700, fontStretch: "75%", letterSpacing: "-.015em", whiteSpace: "nowrap" }}>{children}</div>
);

const Code = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 64, top: 60, translate: `0px ${interpolate(frame, [0, 20], [-520, 0], { ...clamp, easing: OUT }) + interpolate(frame, [3 * fps, 3.2 * fps], [0, -520], { ...clamp, easing: Easing.in(Easing.cubic) })}px` }}>
        <Title size={124}>One todo app,<br />seven new languages,<br />all on Convex</Title>
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 520, height: 600, borderRadius: "44px 44px 0 0", background: INK, color: PALE, padding: "32px 32px 0", translate: `0px ${interpolate(frame, [0, 22], [620, 0], { ...clamp, easing: OUT }) + interpolate(frame, [3 * fps, 3.2 * fps], [0, 620], { ...clamp, easing: Easing.in(Easing.cubic) })}px` }}>
        {CODE.map((l, i) => {
          const start = 14 + i * 9;
          return (
            <div key={l.name} style={{ display: "grid", gridTemplateColumns: "50px 168px 1fr", gap: 20, alignItems: "center", height: 71, fontSize: 36, fontWeight: 700, whiteSpace: "nowrap" }}>
              <Mark {...l} size={50} />
              <div>{l.name}</div>
              <div style={{ fontFamily: "Martian Mono", fontWeight: 400, fontStretch: "75%", fontSize: 32, color: GO }}>
                {l.code.slice(0, Math.max(0, Math.floor((frame - start) * 1)))}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const LANE = 124, BEAD = 96, PAD = 14, WIDTH = 1000;
const START = 16, FASTEST = 40; // frames
// The first frame is the thumbnail, so everything is already in place.
const Race = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gone = interpolate(frame, [4.25 * fps, 4.45 * fps], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 64, top: 60, opacity: 1 - gone }}>
        <Title size={128}>Sorting 10,000<br />todos on Convex</Title>
      </div>
      {RACE.map((l, i) => {
        // Constant speed, to scale: twice the microseconds takes twice the frames.
        const finish = START + (FASTEST * l.us) / RACE[0].us;
        const x = interpolate(frame, [START, finish], [0, WIDTH - BEAD - PAD * 2], clamp);
        const pop = spring({ frame: frame - finish, fps, config: { damping: 11, stiffness: 190 } });
        const squash = interpolate(frame, [finish, finish + 5, finish + 18], [1, 1.14, 1], clamp);
        const leave = interpolate(frame, [4.2 * fps + i * 2, 4.4 * fps + i * 2], [0, 1100], { ...clamp, easing: Easing.in(Easing.cubic) });
        return (
          <div key={l.name} style={{ position: "absolute", left: 40, top: 372 + i * (LANE + 20), width: WIDTH, height: LANE, borderRadius: LANE, background: DEEP, translate: `${leave}px 0px` }}>
            <div style={{ position: "absolute", right: PAD, top: PAD, width: BEAD, height: BEAD, borderRadius: "50%", boxShadow: `inset 0 0 0 6px ${GO}` }} />
            <div style={{ position: "absolute", left: 134, top: 0, height: LANE, display: "flex", alignItems: "center", fontSize: 48, fontWeight: 700 }}>{l.name}</div>
            <div style={{ position: "absolute", right: 134, top: 0, height: LANE, display: "flex", alignItems: "center", gap: 22, fontSize: 48, fontWeight: 700, fontVariantNumeric: "tabular-nums", scale: String(pop), transformOrigin: "right center" }}>
              {i > 0 && <span style={{ fontWeight: 400 }}>{(l.us / RACE[0].us).toFixed(1)}x</span>}
              <span>{l.us >= 100 ? l.us : l.us.toFixed(1)} µs</span>
            </div>
            <div style={{ position: "absolute", left: PAD, top: PAD, translate: `${x}px 0px`, scale: String(squash) }}><Mark {...l} size={BEAD} /></div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 64, right: 64, top: 962, fontSize: 36, lineHeight: 1.3, opacity: 1 - gone }}>
        Real timings, drawn to scale. µs = millionths of a second.
      </div>
    </AbsoluteFill>
  );
};

const End = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ padding: "0 64px", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: 20, marginBottom: 52 }}>
        {CODE.map((l, i) => (
          <div key={l.name} style={{ scale: String(spring({ frame: frame - i * 3, fps, config: { damping: 11, stiffness: 190 } })) }}><Mark {...l} size={116} /></div>
        ))}
      </div>
      <div style={{ opacity: interpolate(frame, [4, 14], [0, 1], clamp), translate: interpolate(frame, [4, 24], ["0px 50px", "0px 0px"], { ...clamp, easing: OUT }) }}>
        <Title size={172}>Try all seven<br />yourself</Title>
      </div>
      <div style={{ marginTop: 56, alignSelf: "flex-start", background: INK, color: PALE, borderRadius: 32, padding: "26px 38px", fontSize: 58, fontWeight: 700, fontStretch: "88%", whiteSpace: "nowrap", scale: String(spring({ frame: frame - 16, fps, config: { damping: 13, stiffness: 170 } })), transformOrigin: "left center" }}>
        tremendous-rook-16.convex.site
      </div>
    </AbsoluteFill>
  );
};

export const LangBench = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: GO, color: INK, fontFamily: "Instrument Sans, Helvetica Neue, Helvetica, sans-serif" }}>
      <Sequence name="Race" durationInFrames={4.6 * fps}><Race /></Sequence>
      <Sequence name="Seven languages" from={4.5 * fps} durationInFrames={3.2 * fps}><Code /></Sequence>
      <Sequence name="Link" from={7.65 * fps}><End /></Sequence>
    </AbsoluteFill>
  );
};
