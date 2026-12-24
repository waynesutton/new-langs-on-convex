// The todo core. Pure functions over byte slices: no allocation, no I/O.

const Limit: int = 120

IsSpace(b: u8): bool {
    return b == 0x20 || b == 0x09 || b == 0x0A || b == 0x0D
}

// Clean writes the cleaned title into out and returns its length.
// out needs room for 121 bytes: the 121st tells where the cut falls.
export Clean(title: []u8, out: mut []u8): int {
    var n := 0
    var gap := false
    for b in title {
        if IsSpace(b) {
            gap = n > 0
            continue
        }
        if gap {
            out[n] = 0x20
            n += 1
            gap = false
            if n > Limit {
                break
            }
        }
        out[n] = b
        n += 1
        if n > Limit {
            break
        }
    }
    if n <= Limit {
        return n
    }
    var cut := Limit
    for cut > 0 && out[cut] & 0xC0 == 0x80 {
        cut -= 1
    }
    if cut > 0 && out[cut - 1] == 0x20 {
        cut -= 1
    }
    return cut
}

PutU32(out: mut []u8, at: int, x: u32) {
    out[at] = Trunc[u8](x)
    out[at + 1] = Trunc[u8](x >> 8)
    out[at + 2] = Trunc[u8](x >> 16)
    out[at + 3] = Trunc[u8](x >> 24)
}

// View writes the indexes to show as little endian u32 and returns how many.
// filter is 0 all, 1 open, 2 done. out needs 4 bytes per flag.
export View(flags: []u8, filter: int, out: mut []u8): int {
    var n := 0
    if filter != 2 {
        for i, f in flags {
            if f == b'0' {
                PutU32(mut out, n * 4, Trunc[u32](i))
                n += 1
            }
        }
    }
    if filter != 1 {
        for i, f in flags {
            if f == b'1' {
                PutU32(mut out, n * 4, Trunc[u32](i))
                n += 1
            }
        }
    }
    return n
}

// Left counts the open flags.
export Left(flags: []u8): int {
    var n := 0
    for f in flags {
        if f == b'0' {
            n += 1
        }
    }
    return n
}
