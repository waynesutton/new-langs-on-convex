# Security

This is a public demo with no sign-in and no secrets.

## Public by design
- `todos:list`, `todos:add`, `todos:toggle`, `todos:remove` and `native:act`. A list is reachable only with a random 128-bit key made in the visitor's browser. The key is never returned.
- `bench:latest`. Benchmark numbers only.

## What must hold
- Every read or write of a todo checks the caller's key against the row. Missing and not yours give the same error.
- Writes are limited per IP address and across the whole app. Lists hold 30 todos and are cleared every hour.
- `native:act` runs only the programs shipped with the deployment. Visitors choose the input, never the program, its flags or its environment.
- Benchmarks, saves and cleanup are internal functions.

## Accepted risk
The Mk, Truss, Alang and Ship programs come from young compilers and read visitor text inside a Convex Node action. They get an empty environment, at most 2,000 bytes of input and a 5 second limit. Don't add secrets to this deployment.
