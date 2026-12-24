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
function f14(v239){
const v248=f17(v239,((children)=>{const self=[f25,f26,f27];return self})([]));
let v254=(0n);
let v260=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v260,v248)){
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](f21(v239,v260,((children)=>{const self=[f25,f26,f27];return self})([])),(48n))){
(v254=checked(v254+(1n)),undefined);
}
(v260=checked(v260+(1n)),undefined);
}
return v254;
}
function f15(v304,v307,v310){
const v319=f17(v307,((children)=>{const self=[f25,f26,f27];return self})([]));
let v325=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v325,v319)){
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](f21(v307,v325,((children)=>{const self=[f25,f26,f27];return self})([])),v310)){
(v304).write('setUint32',null,Number(BigInt.asUintN(32,v325)),4,true);
}
(v325=checked(v325+(1n)),undefined);
}
}
function f16(v365,v368){
const v377=new ByteBuffer();
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[1](v368,(2n))){
f15(v377,v365,(48n));
}
if((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[1](v368,(1n))){
f15(v377,v365,(49n));
}
return (v377).snapshot(true);
}
function f94(v11230){
const v11239=new ByteBuffer();
const v11244=f17(v11230,((children)=>{const self=[f25,f26,f27];return self})([]));
let v11250=false;
let v11256=(0n);
while((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v11256,v11244)){
const v11268=f21(v11230,v11256,((children)=>{const self=[f25,f26,f27];return self})([]));
if(f96(v11268)){
(v11250=(((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](BigInt((v11239).length),(0n)),undefined);
}else{
{
if(v11250){
(v11239).write('setUint8',null,Number((v=>{if(v<0n||v>255n)throw Error('Int does not fit Byte');return v})((32n))),1,true);
}
(v11250=false,undefined);
(v11239).write('setUint8',null,Number(v11268),1,true);
}
}
(v11256=checked(v11256+(1n)),undefined);
}
if((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](BigInt((v11239).length),(120n))){
{
let v11327=(120n);
while(((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](v11327,(0n))?f95(BigInt((v11239).read('getUint8',v11327,1,true))):false)){
(v11327=checked(v11327-(1n)),undefined);
}
if(((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[1](v11327,(0n))?(((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](BigInt((v11239).read('getUint8',checked(v11327-(1n)),1,true)),(32n)):false)){
(v11327=checked(v11327-(1n)),undefined);
}
(v11239).truncate(v11327);
}
}
return (v11239).snapshot(true);
}
function f95(v11398){
return ((((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[2](v11398,(128n))?(((children)=>{const self=[(a,b)=>{const n=compare(a,b);return {0:n<0?0:n>0?2:1}},(a,b)=>compare(a,b)>0,(a,b)=>compare(a,b)>=0,(a,b)=>compare(a,b)<0,(a,b)=>compare(a,b)<=0];return self})([]))[3](v11398,(192n)):false);
}
function f96(v11422){
return ((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11422,(32n))?true:((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11422,(9n))?true:((((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11422,(10n))?true:(((children)=>{const self=[equal,(a,b)=>(a!==b)];return self})([]))[0](v11422,(13n)))));
}
function f17(v415,d0){
return (d0)[1](v415);
}
function f25(v1295,v1298){
return BigInt(at(v1295,v1298));
}
function f26(v1316){
return BigInt((v1316).length);
}
function f27(v1333){
return v1333;
}
function f21(v644,v647,d0){
return (d0)[0](v644,v647);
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

