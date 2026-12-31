import { Geniffy } from "geniffy";

/**
 * Geniffy is contextual memory, not the medical record database.
 * MongoDB remains the source of truth. Each patient gets an isolated space.
 */
let client: Geniffy | null = null;
function getClient() {
  if (!process.env.GENIFFY_API_KEY) return null;
  if (!client) client = new Geniffy();
  return client;
}
export function patientSpace(userId: string) {
  const c = getClient();
  return c ? c.space(`patient_${userId}`) : null;
}
export async function addVisitMemory(userId: string, text: string) {
  const mem = patientSpace(userId);
  if (!mem) return { skipped: true };
  return await mem.memories.add(text);
}
export async function getVisitBriefing(userId: string, cue: string) {
  const mem = patientSpace(userId);
  if (!mem) return "No Geniffy memory is connected. Use the structured visit history shown below.";
  return await mem.briefing({ cue });
}
export async function forgetPatientMemory(userId: string) {
  const c = getClient();
  if (!c) return;
  await c.forgetSpace(`patient_${userId}`);
}
export async function correctPatientMemory(userId: string, memoryId: number, correction: string) {
  const mem = patientSpace(userId);
  if (!mem) throw new Error("Geniffy is not configured.");
  return await mem.memories.correct(memoryId, correction);
}


//this is changes for test branch 1
