const LOG_FILE = "./app.log";
const LOG_DIR = "./logs";
try {
  await Deno.mkdir(LOG_DIR, { recursive: true });
} catch {
}
export function logInfo(message: string, data?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const logEntry = `[INFO] ${timestamp} ${message}${data ? " " + JSON.stringify(data) : ""}\n`;
  console.log(logEntry);
  Deno.writeTextFile(`${LOG_DIR}/app.log`, logEntry, { append: true }).catch(() => {});
}
export function logError(message: string, error?: Error | unknown, data?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const errorMsg = error instanceof Error ? error.stack : String(error);
  const logEntry = `[ERROR] ${timestamp} ${message}${error ? " " + errorMsg : ""}${data ? " " + JSON.stringify(data) : ""}\n`;
  console.error(logEntry);
  Deno.writeTextFile(`${LOG_DIR}/error.log`, logEntry, { append: true }).catch(() => {});
}
export function logWarn(message: string, data?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const logEntry = `[WARN] ${timestamp} ${message}${data ? " " + JSON.stringify(data) : ""}\n`;
  console.warn(logEntry);
  Deno.writeTextFile(`${LOG_DIR}/app.log`, logEntry, { append: true }).catch(() => {});
}
