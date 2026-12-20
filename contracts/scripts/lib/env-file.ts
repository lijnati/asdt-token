import { readFile, writeFile } from "node:fs/promises";

/** Insert or replace KEY=value lines in a dotenv file (public values only). */
export async function upsertEnv(file: string, values: Record<string, string>) {
  let text = "";
  try {
    text = await readFile(file, "utf8");
  } catch {
    // file does not exist yet
  }
  const lines = text.split("\n").filter((l) => l.length > 0);
  for (const [key, value] of Object.entries(values)) {
    const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (idx >= 0) lines[idx] = `${key}=${value}`;
    else lines.push(`${key}=${value}`);
  }
  await writeFile(file, lines.join("\n") + "\n");
}
