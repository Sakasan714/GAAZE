import "server-only";
import { db } from "./db";

export async function getLaunchDate(): Promise<Date | null> {
  const s = await db.setting.findUnique({ where: { key: "launchDate" } });
  if (!s?.value) return null;
  const d = new Date(s.value);
  return isNaN(d.getTime()) ? null : d;
}
