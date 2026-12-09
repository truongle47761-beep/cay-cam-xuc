import { db, json, methodNotAllowed } from "../lib/supabase.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const rows = await db("ornaments?select=id,message,symbol,color,x,y,created_at&order=created_at.asc&limit=300");
      return json(res, 200, { ornaments: rows || [] });
    }
    if (req.method === "POST") {
      const body = req.body || {};
      const message = String(body.message || "").trim();
      if (!message || message.length > 120) return json(res, 400, { error: "Lời nhắn cần từ 1 đến 120 ký tự." });
      const symbols = ["✦", "●", "✧"];
      const colors = ["#f4d58e", "#d98c83", "#e9b96c"];
      const row = {
        message,
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        x: Math.round(15 + Math.random() * 70),
        y: Math.round(25 + Math.random() * 60)
      };
      const rows = await db("ornaments?select=id,message,symbol,color,x,y,created_at", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: JSON.stringify([row])
      });
      return json(res, 201, { ornament: rows[0] });
    }
    return methodNotAllowed(res, ["GET", "POST"]);
  } catch (error) {
    return json(res, 500, { error: error.message || "Có lỗi máy chủ." });
  }
}
