// Generate one self-contained playground run. Only the sample main changes.
import { readFileSync } from "node:fs";
import { all } from "../../spec/cases.mjs";

const [fn, start, end] = process.argv.slice(2);
const cases = all().filter((c) => c.fn === fn);
const first = Number(start), last = Number(end);
if (!["clean", "view"].includes(fn) || !Number.isInteger(first) || !Number.isInteger(last)
    || first < 1 || first > last || last > cases.length) {
  throw new Error("Use clean or view followed by first and last case numbers (starting at 1).");
}
const source = readFileSync(new URL("src/todo.rt", import.meta.url), "utf8");
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const bytes = (input) => JSON.stringify(utf8.decode(input)) + ".as_bytes()";
const calls = cases.slice(first - 1, last).map((c, i) => {
  const check = c.fn === "clean"
    ? `clean(${bytes(c.input)}).as_slice() == ${bytes(c.want)}`
    : `view(${bytes(c.input)}, ${c.filter}).as_slice() == &[${c.want.join(",")}][..]`;
  return `    println!("${fn} ${first + i} {}", ${check});`;
});
console.log(source.slice(0, source.indexOf("fn main()")) + "fn main() {\n" + calls.join("\n") + "\n}");
