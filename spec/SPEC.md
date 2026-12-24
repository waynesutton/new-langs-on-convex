# Todo core, version 1

Every language implements the same three functions. The app around them is identical.

## clean(title) -> title
Input is UTF-8 bytes (at most 4096). ASCII whitespace is 0x20, 0x09, 0x0A, 0x0D.
1. Drop leading and trailing ASCII whitespace.
2. Replace each run of ASCII whitespace inside with one 0x20.
3. If the result is longer than 120 bytes, cut it at 120. If the first byte removed
   is a UTF-8 continuation byte (0x80 to 0xBF), move the cut left until it is not,
   so no character is split. Then drop a trailing space if the cut left one.
An empty result means the title is rejected.

## view(flags, filter) -> indexes
flags is one ASCII byte per todo in creation order: '0' open, '1' done.
filter is 0 all, 1 open, 2 done. Return the zero based indexes to show:
open todos first, then done todos, each group in its original order.

## left(flags) -> count
The number of '0' bytes.

## WebAssembly ABI
Export a memory and these functions (i32 everywhere):
- clean(ptr, len, out) -> byte length written at out
- view(ptr, len, filter, out) -> number of indexes written at out as u32 little endian
- left(ptr, len) -> count
The input and output buffers never overlap. The host picks the addresses: see
langs/<id>/manifest.json (inPtr, outPtr). Support at least 100,000 flags
(100,000 input bytes, 400,000 output bytes) unless the toolchain forbids it.
No imports if at all possible.

## Native ABI (languages with no WebAssembly target)
A program that reads all of stdin and writes stdout. First byte picks the function:
- 'C' then the title bytes: write the cleaned bytes, no newline
- 'V' then filter as ASCII '0' '1' '2' then flags: write indexes as u32 little endian
- 'L' then flags: write the count as one u32 little endian
- 'B' then '1' (clean a fixed 56-byte title), '2' (view of 10,000 flags) or '3' (left of
  10,000 flags): time it inside the program and print the median nanoseconds per call.
  Flags may follow the digit. A program may generate the same ones itself.
Exit 0.
