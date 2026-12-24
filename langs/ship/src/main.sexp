(add
  (module Main
    (doc "Reads one request on stdin: C title, V filter flags, L flags, or B workload.")

    (fn read_all () (returns Std.Bytes)
      (effects Std.Console.Stdin.Service)
      (errors (:io String))
      (do
        (let buf (Std.Bytes.Buf.new))
        (let (mut more) true)
        (while more
          (set more (> (Std.Console.Stdin.Service.read_into buf (~max_bytes 65536)) 0)))
        (Std.Bytes.Buf.take buf)))

    (fn rest ((data Std.Bytes) (start Int)) (returns Std.Bytes)
      (do
        (let out (Std.Bytes.Buf.new))
        (let (mut i) start)
        (while (< i (Std.Bytes.len data))
          (do (Std.Bytes.Buf.push_byte out (Std.Bytes.at data i)) (set i (+ i 1))))
        (Std.Bytes.Buf.take out)))

    (fn put ((data Std.Bytes)) (returns Unit) (effects Std.Console.Service)
      (do
        (let out (Std.Bytes.Buf.new))
        (Std.Bytes.Buf.push out data)
        (Std.Bytes.Buf.with_slice out (~f (fn (view) (Std.Console.Service.write_bytes view))))
        (Std.Console.Service.flush)))

    (fn put_count ((n Int)) (returns Unit) (effects Std.Console.Service)
      (do
        (let out (Std.Bytes.Buf.new))
        (Std.Bytes.Buf.push_u32_le out n)
        (put (Std.Bytes.Buf.take out))))

    (fn work ((kind Int) (title Std.Bytes) (flags Std.Bytes)) (returns Int)
      (if (== kind 49)
        (Std.Bytes.len (Todo.clean title))
        (if (== kind 50) (Std.Bytes.len (Todo.view flags 0)) (Todo.left flags))))

    (fn batch ((kind Int) (title Std.Bytes) (flags Std.Bytes) (times Int)) (returns Int)
      (effects Std.Time.Clock.Service)
      (do
        (let start (Std.Time.Clock.Service.monotonic_nanos))
        (let (mut sum) 0)
        (let (mut i) 0)
        (while (< i times)
          (do (set sum (+ sum (work kind title flags))) (set i (+ i 1))))
        (let took (- (Std.Time.Clock.Service.monotonic_nanos) start))
        (if (== sum -1) 0 took)))

    (fn bench ((kind Int) (flags Std.Bytes)) (returns Int)
      (effects Std.Time.Clock.Service)
      (do
        (let title b"  Ship   the \t benchmark  before  the caf\xc3\xa9 \xe2\x98\x95 closes  ")
        (let (mut times) 1)
        (while (< (batch kind title flags times) 15000000) (set times (* times 2)))
        (let runs (Std.Array.Buf.new))
        (let (mut i) 0)
        (while (< i 21)
          (do
            (Std.Array.Buf.push runs (/ (batch kind title flags times) times))
            (set i (+ i 1))))
        (Std.Array.at (Std.Array.sort (Std.Array.Buf.take runs)) 10)))

    (fn (program) main ((_args (Std.Array String))) (returns Std.Exit)
      (effects Std.Console.Service Std.Console.Stdin.Service Std.Time.Clock.Service)
      (errors)
      (do
        (let input (match (read_all) ((error (:io _why)) b"") (data data)))
        (if (< (Std.Bytes.len input) 1)
          (Std.Exit.Failure 2)
          (do
            (let op (Std.Byte.to_int (Std.Bytes.at input 0)))
            (if (== op 67)
              (put (Todo.clean (rest input 1)))
              (if (== op 86)
                (put (Todo.view (rest input 2) (- (Std.Byte.to_int (Std.Bytes.at input 1)) 48)))
                (if (== op 76)
                  (put_count (Todo.left (rest input 1)))
                  (Std.Console.Service.print
                    (Std.Int.to_string (bench (Std.Byte.to_int (Std.Bytes.at input 1)) (rest input 2)))))))
            Std.Exit.Success))))))

(add
  (module Checks
    (test "tidies, sorts and counts"
      (#expect (== (Todo.clean b"  buy   oat\tmilk ") b"buy oat milk"))
      (#expect (== (Todo.left b"0100") 3))
      (#expect (== (Std.Bytes.len (Todo.view b"0100" 1)) 12)))))
