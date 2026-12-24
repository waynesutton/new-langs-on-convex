// Manifest of the unofficial wasm build. build-wasm.sh adds ../src/core beside src.
const Package = pkg.Package(
    name: "todowasm",
    mk: "0.15",
    bins: [pkg.Bin(name: "todowasm", root: "src", subsystem: "console")],
    unsafe_modules: ["src"],
)
