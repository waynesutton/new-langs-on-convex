// Command host-native speaks the native ABI in spec/SPEC.md. It only moves
// bytes between stdin, the Alang interpreter and stdout; logic is in ../src/todo.al.
package main

import (
	"context"
	_ "embed"
	"encoding/binary"
	"fmt"
	"io"
	"os"
	"sort"
	"time"

	"github.com/agentlanguage/alang/lang"
)

//go:embed todo.al
var source string

const title = "  Ship   the \t benchmark  before  the café ☕ closes  "

func main() {
	in, err := io.ReadAll(os.Stdin)
	if err != nil || len(in) == 0 {
		os.Exit(2)
	}
	ctx := context.Background()
	al := lang.New(nil) // no model provider: nothing here calls a model
	if _, err := al.Eval(ctx, source); err != nil {
		panic(err)
	}
	call := func(name string, args ...lang.Value) lang.Value {
		v, _ := al.Globals.Get(name)
		r, err := v.(lang.Callable).Call(ctx, args, nil)
		if err != nil {
			panic(err)
		}
		return r
	}
	body := in[1:]
	switch in[0] {
	case 'C':
		os.Stdout.WriteString(call("clean", string(body)).(string))
	case 'V':
		var out []byte
		for _, e := range call("view", string(body[1:]), int64(body[0]-'0')).(*lang.List).Elems {
			out = binary.LittleEndian.AppendUint32(out, uint32(e.(int64)))
		}
		os.Stdout.Write(out)
	case 'L':
		os.Stdout.Write(binary.LittleEndian.AppendUint32(nil, uint32(call("left", string(body)).(int64))))
	case 'B':
		flags := string(body[1:])
		fn := map[byte]func(){
			'1': func() { call("clean", title) },
			'2': func() { call("view", flags, int64(0)) },
			'3': func() { call("left", flags) },
		}[body[0]]
		fmt.Print(median(fn))
	}
}

// Median of 21 batches, each long enough to swamp the clock.
func median(fn func()) int64 {
	per := 1
	for {
		t := time.Now()
		for i := 0; i < per; i++ {
			fn()
		}
		if time.Since(t) >= 15*time.Millisecond {
			break
		}
		per *= 2
	}
	s := make([]int64, 21)
	for i := range s {
		t := time.Now()
		for j := 0; j < per; j++ {
			fn()
		}
		s[i] = time.Since(t).Nanoseconds() / int64(per)
	}
	sort.Slice(s, func(a, b int) bool { return s[a] < s[b] })
	return s[10]
}
