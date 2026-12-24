// node langs/ship/check-js.mjs   checks and times the JavaScript that Ship generates
const R = new URL("../../", import.meta.url).href;
const { conform, time } = await import(R+"scripts/check.mjs"); const { flags } = await import(R+"spec/cases.mjs");
const m = await import(R+"langs/ship/dist/core.js");
const l={clean:b=>m["Todo.clean"](b),view:(b,f)=>new Uint32Array(m["Todo.view"](b,BigInt(f)).slice().buffer),left:b=>Number(m["Todo.left"](b))};
const c=conform(l); console.log("ship js",c.pass,"/",c.total,c.fails.slice(0,3));
const t=new TextEncoder().encode("  Ship   the \t benchmark  before  the café ☕ closes  "),big=flags(10000,1);
console.log({clean:time(()=>l.clean(t)),view:time(()=>l.view(big,0)),left:time(()=>l.left(big))});
