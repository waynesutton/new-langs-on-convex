import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.cron("empty every demo list", "0 * * * *", internal.cleanup.reset, {});
export default crons;
