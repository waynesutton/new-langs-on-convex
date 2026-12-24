(add
  (module Todo
    (doc "Todo core: tidy a title, put todos in order, count what is left.")

    (fn is_space (doc "Space, tab, line feed or carriage return.") ((b Int)) (returns Bool)
      (|| (== b 32) (== b 9) (== b 10) (== b 13)))

    (fn is_continuation (doc "A byte from the middle of a UTF-8 character.") ((b Int)) (returns Bool)
      (&& (>= b 128) (< b 192)))

    (fn clean
      (doc "Trim the title, collapse its spaces, and cut it at 120 bytes without splitting a character.")
      ((title Std.Bytes)) (returns Std.Bytes)
      (do
        (let out (Std.Bytes.Buf.new))
        (let n (Std.Bytes.len title))
        (let (mut gap) false)
        (let (mut i) 0)
        (while (< i n)
          (let b (Std.Bytes.at title i))
          (if (is_space (Std.Byte.to_int b))
            (set gap (> (Std.Bytes.Buf.len out) 0))
            (do
              (if gap (Std.Bytes.Buf.push_byte out (Std.Byte.from_int 32)))
              (set gap false)
              (Std.Bytes.Buf.push_byte out b)))
          (set i (+ i 1)))
        (if (> (Std.Bytes.Buf.len out) 120)
          (do
            (let (mut cut) 120)
            (while (&& (> cut 0) (is_continuation (Std.Byte.to_int (Std.Bytes.Buf.at out cut))))
              (set cut (- cut 1)))
            (if (&& (> cut 0) (== (Std.Byte.to_int (Std.Bytes.Buf.at out (- cut 1))) 32))
              (set cut (- cut 1)))
            (Std.Bytes.Buf.truncate out cut)))
        (Std.Bytes.Buf.take out)))

    (fn push_matching (doc "Add the index of every todo whose flag is the one we want.")
      ((out Std.Bytes.Buf) (flags Std.Bytes) (want Int)) (returns Unit)
      (do
        (let n (Std.Bytes.len flags))
        (let (mut i) 0)
        (while (< i n)
          (if (== (Std.Byte.to_int (Std.Bytes.at flags i)) want) (Std.Bytes.Buf.push_u32_le out i))
          (set i (+ i 1)))))

    (fn view (doc "Open todos first, then done ones. A filter of 1 shows only open, 2 only done.")
      ((flags Std.Bytes) (filter Int)) (returns Std.Bytes)
      (do
        (let out (Std.Bytes.Buf.new))
        (if (!= filter 2) (push_matching out flags 48))
        (if (!= filter 1) (push_matching out flags 49))
        (Std.Bytes.Buf.take out)))

    (fn left (doc "Count the open todos. An open one is the byte '0', which is 48.")
      ((flags Std.Bytes)) (returns Int)
      (do
        (let n (Std.Bytes.len flags))
        (let (mut count) 0)
        (let (mut i) 0)
        (while (< i n)
          (if (== (Std.Byte.to_int (Std.Bytes.at flags i)) 48) (set count (+ count 1)))
          (set i (+ i 1)))
        count))))
