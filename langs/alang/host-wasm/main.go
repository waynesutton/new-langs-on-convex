//go:build js && wasm

// Command host-wasm exposes the Alang todo core to JavaScript. It only moves
// values between JS and the interpreter; the logic is in ../src/todo.al.
package main

import (
	"context"
	_ "embed"
	"encoding/binary"
	"syscall/js"

	"github.com/agentlanguage/alang/lang"
)

// build.sh copies ../src/todo.al here, since go:embed cannot reach a parent folder.
//
//go:embed todo.al
var source string

func main() {
	ctx := context.Background()
	in := lang.New(nil) // no model provider: nothing here calls a model
	if _, err := in.Eval(ctx, source); err != nil {
		panic(err)
	}
	fns := map[string]lang.Callable{}
	for _, name := range []string{"clean", "view", "left"} {
		v, _ := in.Globals.Get(name)
		fns[name] = v.(lang.Callable)
	}
	u8 := js.Global().Get("Uint8Array")

	// alangCall(fn, input, filter) returns a Uint8Array, or the error message
	// as a string.
	js.Global().Set("alangCall", js.FuncOf(func(_ js.Value, a []js.Value) any {
		name := a[0].String()
		input := make([]byte, a[1].Get("length").Int())
		js.CopyBytesToGo(input, a[1])
		args := []lang.Value{string(input)}
		if name == "view" {
			args = append(args, int64(a[2].Int()))
		}
		fn, ok := fns[name]
		if !ok {
			return "unknown function " + name
		}
		v, err := fn.Call(ctx, args, nil)
		if err != nil {
			return err.Error()
		}
		var out []byte
		switch v := v.(type) {
		case string:
			out = []byte(v)
		case int64:
			out = binary.LittleEndian.AppendUint32(out, uint32(v))
		case *lang.List:
			out = make([]byte, 0, 4*len(v.Elems))
			for _, e := range v.Elems {
				out = binary.LittleEndian.AppendUint32(out, uint32(e.(int64)))
			}
		}
		res := u8.New(len(out))
		js.CopyBytesToJS(res, out)
		return res
	}))
	select {}
}
