const Package = pkg.Package(
    name: "todocore",
    mk: "0.15",
    bins: [
        pkg.Bin(name: "todocore", root: "src/native", subsystem: "console")],
    unsafe_modules: ["src/native"],
)
