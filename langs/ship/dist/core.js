function checked(n) { if (n < -9223372036854775807n || n > 9223372036854775807n) throw new RangeError("Ship integer overflow"); return n; }
function span(a,i,j) { if (i < 0n || i > j || j > BigInt(a.length)) throw new RangeError("Ship index out of bounds"); }
function at(a,i) { span(a,i,i+1n); return a[Number(i)]; }
const utf8 = new TextEncoder();
function bytes(s) { return typeof s === "string" ? utf8.encode(s) : s; }
const decoder = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
function textValue(s) { return typeof s === "string" ? s : decoder.decode(s); }
function cut(s,n,drop) { const a = bytes(s); if (n < 0n || n > BigInt(a.length)) throw new RangeError("byte offset " + n + " is outside a slice of " + a.length + " bytes"); if ((a[Number(n)] & 192) === 128) throw new RangeError("byte offset " + n + " splits a UTF-8 character"); return drop ? a.subarray(Number(n)) : a.subarray(0,Number(n)); }
function compare(a,b) {
  if(typeof a==='string'||a instanceof Uint8Array) {
    a=bytes(a); b=bytes(b);
    for(let i=0;i<Math.min(a.length,b.length);i++) if(a[i]!==b[i]) return a[i]-b[i];
    return a.length-b.length;
  }
  return a<b?-1:a>b?1:0;
}
function equal(a,b) {
  if(Object.is(a,b)) return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object') return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}
class ByteBuffer {
  constructor(capacity=0n) {
    this.data=new Uint8Array(Number(capacity>0n?capacity:0n));
    this.length=0; this.locks=0;
  }
  grow(count) {
    const old=this.length, end=old+count;
    if (!Number.isSafeInteger(end) || count<0) throw RangeError("invalid byte growth");
    if (end>this.data.length) {
      const larger=new Uint8Array(Math.max(16,this.data.length*2,end));
      larger.set(this.data.subarray(0,old)); this.data=larger;
    }
    this.length=end; return old;
  }
  slot(offset,width) {
    if(offset<0n||offset>BigInt(this.length-width)) throw RangeError("invalid byte range");
    return Number(offset);
  }
  read(method,offset,width,little) {
    const start=this.slot(offset,width);
    return new DataView(this.data.buffer)[method](start,little);
  }
  write(method,offset,value,width,little) {
    const start=offset===null?this.grow(width):this.slot(offset,width);
    new DataView(this.data.buffer)[method](start,value,little);
  }
  snapshot(take) {
    const copy=this.data.slice(0,this.length);
    if(take)this.length=0;
    return copy;
  }
  lock(from,to) {
    this.slot(from,0); this.slot(to,0);
    if(to<from) throw RangeError("invalid byte slice");
    this.locks++;
    return this.data.slice(Number(from),Number(to));
  }
  unlock() {
    if(!this.locks)throw Error("unbalanced unlock");
    this.locks--;
  }
  append(value) {
    const start=this.grow(value.length);
    this.data.set(value,start);
  }
  overwrite(offset,value) {
    this.data.set(value,this.slot(offset,value.length));
  }
  truncate(n) { this.length=Math.min(this.length,Math.max(0,Number(n))); }
  consume(n) {
    const count=Math.min(this.length,Math.max(0,Number(n)));
    this.data.copyWithin(0,count,this.length);
    this.length-=count;
  }
  zeros(n) {
    if(n>0n){const start=this.grow(Number(n));this.data.fill(0,start,this.length)}
  }
  repeat(distance,length) {
    if(length===0n)return;
    if(length<0n||distance<=0n||distance>BigInt(this.length))throw RangeError("invalid repeat");
    const start=this.grow(Number(length)), delta=Number(distance);
    for(let i=start;i<this.length;i++)this.data[i]=this.data[i-delta];
  }
  xor(bytes,mask) {
    const start=this.grow(bytes.length), key=Number(mask&0xffffffffn);
    for(let i=0;i<bytes.length;i++)this.data[start+i]=bytes[i]^(key>>>((i&3)*8));
  }
  hex(bytes) {
    function digit(n){if(n>=48&&n<=57)return n-48;n|=32;if(n>=97&&n<=102)return n-87;throw RangeError("invalid hexadecimal byte")}
    if(bytes.length%2)throw RangeError("odd hexadecimal input");
    const start=this.grow(bytes.length/2);
    for(let i=0;i<bytes.length;i+=2)this.data[start+i/2]=digit(bytes[i])*16+digit(bytes[i+1]);
  }
}
function f14(v232){
const v241=f17(v232,((children)=>{const self=[f25,f26,f27];return self})([]));
let v247=(0n);
let v253=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v253,v241)){
{
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](f21(v232,v253,((children)=>{const self=[f25,f26,f27];return self})([])),(48n))){
(v247=checked(v247+(1n)),undefined);
}else{
undefined;
}
(v253=checked(v253+(1n)),undefined);
}
}
return v247;
}
function f15(v297,v300,v303){
const v312=f17(v300,((children)=>{const self=[f25,f26,f27];return self})([]));
let v318=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v318,v312)){
{
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](f21(v300,v318,((children)=>{const self=[f25,f26,f27];return self})([])),v303)){
(v297).write('setUint32',null,Number(BigInt.asUintN(32,v318)),4,true);
}else{
undefined;
}
(v318=checked(v318+(1n)),undefined);
}
}
}
function f16(v358,v361){
const v370=new ByteBuffer();
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v361,(2n))){
undefined;
}else{
f15(v370,v358,(48n));
}
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v361,(1n))){
undefined;
}else{
f15(v370,v358,(49n));
}
return (v370).snapshot(true);
}
function f94(v11222){
const v11231=new ByteBuffer();
const v11236=f17(v11222,((children)=>{const self=[f25,f26,f27];return self})([]));
let v11242=false;
let v11248=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v11248,v11236)){
{
const v11262=f21(v11222,v11248,((children)=>{const self=[f25,f26,f27];return self})([]));
if(f96(v11262)){
(v11242=(((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](BigInt((v11231).length),(0n)),undefined);
}else{
{
if(v11242){
(v11231).write('setUint8',null,Number((v=>{if(v<0n||v>255n)throw Error('Int does not fit Byte');return v})((32n))),1,true);
}else{
undefined;
}
(v11242=false,undefined);
(v11231).write('setUint8',null,Number(v11262),1,true);
}
}
(v11248=checked(v11248+(1n)),undefined);
}
}
if((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](BigInt((v11231).length),(120n))){
{
let v11322=(120n);
while(((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](v11322,(0n))?f95(BigInt((v11231).read('getUint8',v11322,1,true))):false)){
(v11322=checked(v11322-(1n)),undefined);
}
if(((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](v11322,(0n))?(((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](BigInt((v11231).read('getUint8',checked(v11322-(1n)),1,true)),(32n)):false)){
(v11322=checked(v11322-(1n)),undefined);
}else{
undefined;
}
(v11231).truncate(v11322);
}
}else{
undefined;
}
return (v11231).snapshot(true);
}
function f95(v11392){
return ((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[2](v11392,(128n))?(((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v11392,(192n)):false);
}
function f96(v11413){
return ((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11413,(32n))?true:((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11413,(9n))?true:((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11413,(10n))?true:(((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11413,(13n)))));
}
function f17(v410,d0){
return (d0)[1](v410);
}
function f25(v1290,v1293){
return BigInt(at(v1290,v1293));
}
function f26(v1311){
return BigInt((v1311).length);
}
function f27(v1328){
return v1328;
}
function f21(v639,v642,d0){
return (d0)[0](v639,v642);
}
export { f14 as "Todo.left" };
export { f15 as "Todo.push_matching" };
export { f16 as "Todo.view" };
export { f17 as "Std.Bytes.len" };
export { f21 as "Std.Bytes.at" };
export { f25 as "Std.Bytes.$1.at" };
export { f26 as "Std.Bytes.$1.len" };
export { f27 as "Std.Bytes.$1.slice" };
export { f94 as "Todo.clean" };
export { f95 as "Todo.is_continuation" };
export { f96 as "Todo.is_space" };

