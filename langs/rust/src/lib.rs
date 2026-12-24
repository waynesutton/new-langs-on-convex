// The todo core in everyday Rust, compiled to WebAssembly.
use std::slice::{from_raw_parts, from_raw_parts_mut};

const LIMIT: usize = 120;

fn is_space(b: u8) -> bool {
    matches!(b, b' ' | b'\t' | b'\n' | b'\r')
}

fn clean_title(title: &[u8], out: &mut [u8]) -> usize {
    let mut n = 0;
    let mut gap = false;
    for &b in title {
        if is_space(b) {
            gap = n > 0;
            continue;
        }
        if gap {
            out[n] = b' ';
            n += 1;
            gap = false;
        }
        out[n] = b;
        n += 1;
    }
    if n <= LIMIT {
        return n;
    }
    let mut cut = LIMIT;
    while cut > 0 && out[cut] & 0xC0 == 0x80 {
        cut -= 1;
    }
    if cut > 0 && out[cut - 1] == b' ' {
        cut -= 1;
    }
    cut
}

fn view_order(flags: &[u8], filter: u32, out: &mut [u32]) -> usize {
    let mut n = 0;
    for (flag, hidden_by) in [(b'0', 2), (b'1', 1)] {
        if filter == hidden_by {
            continue;
        }
        for (i, &f) in flags.iter().enumerate() {
            if f == flag {
                out[n] = i as u32;
                n += 1;
            }
        }
    }
    n
}

fn count_left(flags: &[u8]) -> usize {
    flags.iter().filter(|&&f| f == b'0').count()
}

// The WebAssembly edge. Convex passes addresses and lengths, and these turn them into slices.
// Safety: the host gives each call a separate input and output buffer with room for `len` items.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn clean(ptr: *const u8, len: usize, out: *mut u8) -> usize {
    unsafe { clean_title(from_raw_parts(ptr, len), from_raw_parts_mut(out, len)) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn view(ptr: *const u8, len: usize, filter: u32, out: *mut u32) -> usize {
    unsafe { view_order(from_raw_parts(ptr, len), filter, from_raw_parts_mut(out, len)) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn left(ptr: *const u8, len: usize) -> usize {
    unsafe { count_left(from_raw_parts(ptr, len)) }
}
