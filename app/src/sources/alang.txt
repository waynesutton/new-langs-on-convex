# Todo core in Alang. Strings are Unicode; there is no ord() or byte length,
# but strings compare in UTF-8 byte order, which is code point order. So the
# UTF-8 size of one character follows from three comparisons with the last
# code point of each size class: U+007F, U+07FF and U+FFFF (written literally,
# because Alang has no \u escape).

def width(c):
    if c <= "":
        return 1
    if c <= "߿":
        return 2
    return 3 if c <= "￿" else 4

def fit(s, limit):
    """The longest prefix of whole characters that is at most limit bytes."""
    out = ""
    used = 0
    for c in s[:limit]:
        used = used + width(c)
        if used <= limit:
            out = out + c
    return out

def clean(title):
    # not split() or strip(): those also treat Unicode spaces as whitespace
    spaced = title.replace("\t", " ").replace("\n", " ").replace("\r", " ")
    text = " ".join([word for word in spaced.split(" ") if word != ""])
    cut = fit(text, 120)
    if cut != text and cut.endswith(" "):
        return cut[:-1]
    return cut

def view(flags, filter):
    pairs = enumerate(flags)
    open = [i for i, f in pairs if f == "0" and filter != 2]
    done = [i for i, f in pairs if f == "1" and filter != 1]
    return open + done

def left(flags):
    return flags.count("0")
