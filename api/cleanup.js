import { db, json } from "../lib/supabase.js";

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || "";
  if (!secret || auth !== "Bearer " + secret) return json(res, 401, { error: "Unauthorized" });
  if (req.method !== "GET" && req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  try {
    await db("rpc/delete_expired_community_content", { method: "POST", body: "{}" });
    return json(res, 200, { ok: true, retentionDays: 30 });
  } catch (error) {
    return json(res, 500, { error: error.message || "Cleanup failed" });
  }
}
