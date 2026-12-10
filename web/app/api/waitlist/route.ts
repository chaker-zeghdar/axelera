import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fieldErrors, waitlistSchema, type WaitlistEntry } from "@/lib/waitlist";

// TODO: swap this JSON file for the real backend (database + CRM) before launch.
// A local file only works on a single long-running server, not on serverless hosting.
const FILE = path.join(process.cwd(), "data", "waitlist.json");

interface StoredEntry extends Omit<WaitlistEntry, "website" | "source"> {
  source?: WaitlistEntry["source"];
  createdAt: string;
}

/** Serialises writes so two requests can't overwrite each other's entries. */
let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readEntries(): Promise<StoredEntry[]> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredEntry[]) : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const result = waitlistSchema.safeParse(body);
  if (!result.success) {
    return Response.json({ ok: false, errors: fieldErrors(result.error) }, { status: 422 });
  }

  const { website, ...entry } = result.data;
  // Honeypot filled: pretend success, store nothing.
  if (website) return Response.json({ ok: true }, { status: 201 });

  try {
    await serialized(async () => {
      const entries = await readEntries();
      // One entry per email and list (entries saved before `source` existed count as "landing").
      const sameList = (e: StoredEntry) => (e.source ?? "landing") === entry.source;
      if (entries.some((e) => e.email === entry.email && sameList(e))) return;
      entries.push({ ...entry, createdAt: new Date().toISOString() });
      await mkdir(path.dirname(FILE), { recursive: true });
      await writeFile(FILE, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
    });
    // Same response for new and existing emails, so the endpoint doesn't reveal who signed up.
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: "storage" }, { status: 500 });
  }
}
