// Native ABI: read all of stdin, the first byte picks the function.
import src.core
import std.mmio
import std.raw
import std.runtime

const Title = "  Ship   the \t benchmark  before  the café ☕ closes  "
const Samples: int = 31

struct Job {
    kind: u8
    input: []u8
}

// Call runs the workload once. The pointers, the length and the result go
// through volatile accesses, so the optimizer can neither fold nor drop a call.
Call(job: &Job, out: mut []u8, sink: mut int) {
    var len := job.input.Len()
    var ip: *u8 = raw.Data(job.input)
    var op: *u8 = raw.DataMut(out)
    unsafe "each volatile access is on a live local, and the slices rebuilt are the ones taken above" {
        n := mmio.Load(raw.Of(&len))
        input := raw.Slice(mmio.Load(raw.Of(&ip)), n)
        dst := raw.SliceMut(mmio.Load(raw.Of(&op)), out.Len())
        r := if job.kind == b'1' {
            core.Clean(input, mut dst)
        } else if job.kind == b'2' {
            core.View(input, 0, mut dst)
        } else {
            core.Left(input)
        }
        mmio.Store(raw.OfMut(sink), r)
    }
}

// Batch returns the nanoseconds spent on count calls.
Batch(job: &Job, out: mut []u8, sink: mut int, count: int): u64 {
    start := runtime.MonotonicNanos()
    for _ in 0..count {
        Call(job, out, sink)
    }
    return runtime.MonotonicNanos() - start
}

// Measure returns the median nanoseconds per call over 31 batches, about 300 ms in all.
Measure(job: &Job, out: mut []u8): u64 {
    var sink := 0
    var calls := 0
    start := runtime.MonotonicNanos()
    for runtime.MonotonicNanos() - start < 60_000_000 {
        Call(job, mut out, mut sink)
        calls += 1
    }
    per := if calls / 8 > 0 { calls / 8 } else { 1 }
    var s: [31]u64 = [0; 31]
    for i in 0..Samples {
        s[i] = Batch(job, mut out, mut sink, per)
    }
    (mut s[..]).Sort(fn(a: &u64, b: &u64): bool { return *a < *b })
    n := Trunc[u64](per)
    return (s[Samples / 2] + n / 2) / n
}

export Main(sys: &System): ReadError|WriteError|OutOfMemory!int {
    var r := sys.Stdin()
    input := (try r.ReadBounded(sys.arena, 1 << 26)) else return 1
    if input.Len() == 0 {
        return 1
    }
    rest := input[1..]
    var w := sys.Stdout()
    match input[0] {
        b'C' {
            var out: [128]u8 = [0; 128]
            n := core.Clean(rest, mut out[..])
            try w.Bytes(out[..n])
        }
        b'V' {
            if rest.Len() == 0 {
                return 1
            }
            flags := rest[1..]
            out := try sys.arena.Slice[u8](flags.Len() * 4)
            n := core.View(flags, int(rest[0]) - int(b'0'), mut out)
            try w.Bytes(out[..n * 4])
        }
        b'L' {
            n := Trunc[u32](core.Left(rest))
            le := [Trunc[u8](n), Trunc[u8](n >> 8), Trunc[u8](n >> 16), Trunc[u8](n >> 24)]
            try w.Bytes(&le)
        }
        b'B' {
            if rest.Len() == 0 {
                return 1
            }
            kind := rest[0]
            data: []u8 = if kind == b'1' { Title.AsBytes() } else { rest[1..] }
            size := if data.Len() * 4 > 128 { data.Len() * 4 } else { 128 }
            out := try sys.arena.Slice[u8](size)
            job := Job(kind: kind, input: data)
            ns := Measure(&job, mut out)
            try sys.Print("{ns}", (ns))
        }
        _ {
            return 1
        }
    }
    try w.Flush()
    return 0
}
