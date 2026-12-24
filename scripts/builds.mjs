// Median clean build time per language, one build at a time. Writes spec/builds.json.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const R = fileURLToPath(new URL("..", import.meta.url)), box = R + "scripts/box.sh";
const f = R + "spec/builds.json", out = existsSync(f) ? JSON.parse(readFileSync(f)) : {};
const sh = (c, env = {}) => { const r = spawnSync("/bin/sh", ["-c", c], { env: { ...process.env, ...env }, encoding: "utf8" }); if (r.status) throw new Error(c + "\n" + r.stderr); };
const jobs = {
  zerolang: [5, () => sh(`sh ${R}langs/zerolang/build.sh`)],
  blood: [5, () => sh(`sh ${R}langs/blood/build.sh`)], // the script clears its own cache
  rust: [5, () => sh(`sh ${R}langs/rust/build.sh`)], // the script clears its target folder
  ultra: [5, () => sh(`sh ${R}langs/ultra/build.sh`)],
  mk: [5, () => sh(`cd ${R}langs/mk && ${box} ${R}toolchains/mk/bin/mk build --release --no-cache --bin todocore --target aarch64-linux -o ${R}.tmp/mk-time .`)],
  truss: [5, () => sh(`TARGET=aarch64-unknown-linux-gnu sh ${R}langs/truss/build.sh`)], // includes checking every proof
  alang: [3, () => { const c = R + ".tmp/alang-time"; rmSync(c, { recursive: true, force: true });
    sh(`cp ../src/todo.al todo.al && ${box} ${R}toolchains/go/bin/go build -trimpath -ldflags='-s -w' -o ${R}.tmp/alang-out . ; s=$?; rm -f todo.al; exit $s`.replace(/^/, `cd ${R}langs/alang/host-native && `),
      { BOX_PATH: `${R}toolchains/go/bin:/usr/bin:/bin`, BOX_ENV: `GOOS=linux GOARCH=arm64 CGO_ENABLED=0 GOTOOLCHAIN=local GOFLAGS=-mod=mod GOPROXY=off GOPATH=${R}toolchains/go-cache GOMODCACHE=${R}toolchains/go-cache/mod GOCACHE=${c}` }); }],
};
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs)) {
  const [n, go] = jobs[id], ms = [];
  for (let i = 0; i < n; i++) { const t = performance.now(); go(); ms.push(Math.round(performance.now() - t)); }
  out[id] = [...ms].sort((a, b) => a - b)[n >> 1];
  console.log(id, out[id], "ms", ms.join(" "));
  writeFileSync(f, JSON.stringify(out, null, 2) + "\n");
}
