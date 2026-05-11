#!/usr/bin/env -S deno run -A --watch=static/,routes/
import dev from "$fresh/dev.ts";
import config from "./fresh.config.ts";
import "./utils/cron.ts";
await dev(import.meta.url, "./main.ts", config);
