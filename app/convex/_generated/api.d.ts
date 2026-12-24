/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as bench from "../bench.js";
import type * as cleanup from "../cleanup.js";
import type * as crons from "../crons.js";
import type * as langs_alang_bin from "../langs/alang_bin.js";
import type * as langs_bins from "../langs/bins.js";
import type * as langs_index from "../langs/index.js";
import type * as langs_mk_bin from "../langs/mk_bin.js";
import type * as langs_ship_bin from "../langs/ship_bin.js";
import type * as langs_truss_bin from "../langs/truss_bin.js";
import type * as lib_cases from "../lib/cases.js";
import type * as lib_core from "../lib/core.js";
import type * as lib_guard from "../lib/guard.js";
import type * as lib_measure from "../lib/measure.js";
import type * as lib_nativeCases from "../lib/nativeCases.js";
import type * as lib_typescript from "../lib/typescript.js";
import type * as native from "../native.js";
import type * as nativeStore from "../nativeStore.js";
import type * as todos from "../todos.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  bench: typeof bench;
  cleanup: typeof cleanup;
  crons: typeof crons;
  "langs/alang_bin": typeof langs_alang_bin;
  "langs/bins": typeof langs_bins;
  "langs/index": typeof langs_index;
  "langs/mk_bin": typeof langs_mk_bin;
  "langs/ship_bin": typeof langs_ship_bin;
  "langs/truss_bin": typeof langs_truss_bin;
  "lib/cases": typeof lib_cases;
  "lib/core": typeof lib_core;
  "lib/guard": typeof lib_guard;
  "lib/measure": typeof lib_measure;
  "lib/nativeCases": typeof lib_nativeCases;
  "lib/typescript": typeof lib_typescript;
  native: typeof native;
  nativeStore: typeof nativeStore;
  todos: typeof todos;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
