import { pathToFileURL } from "node:url";

// Deliberately only accept the dedicated Neon demo database's direct URL.
export function assertCloudDatabase(value) {
  const url = new URL(value ?? "");
  if (!["postgresql:", "postgres:"].includes(url.protocol) ||
      !url.hostname.endsWith(".neon.tech") || url.hostname.split(".")[0].includes("-pooler") ||
      url.pathname !== "/fieldops" || url.searchParams.get("sslmode") !== "require") {
    throw new Error("Use the direct TLS connection to the Neon fieldops database.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { assertCloudDatabase(process.env.DIRECT_URL); }
  catch { console.error("Invalid cloud database configuration."); process.exitCode = 1; }
}
