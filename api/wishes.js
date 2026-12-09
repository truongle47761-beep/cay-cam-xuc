import { db, json, methodNotAllowed } from "../lib/supabase.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const rows = await db("wishes?select=id,body,display_name,created_at,wish_reactions(reaction)&order=created_at.desc&limit=100");
      const wishes = (rows || []).map(w => ({
        id: w.id, text: w.body, name: w.display_name, createdAt: w.created_at,
        heart: w.wish_reactions.filter(r => r.reaction === "heart").length,
        laugh: w.wish_reactions.filter(r => r.reaction === "laugh").length,
        cry: w.wish_reactions.filter(r => r.reaction === "cry").length
      }));
      return json(res, 200, { wishes });
    }
    if (req.method === "POST") {
      const body = req.body || {};
      const text = String(body.text || "").trim();
      const name = String(body.name || "Một người bạn").trim().slice(0, 30);
      if (!text || text.length > 240) return json(res, 400, { error: "Điều ước cần từ 1 đến 240 ký tự." });
      const rows = await db("wishes?select=id,body,display_name,created_at", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: JSON.stringify([{ body: text, display_name: name || "Một người bạn" }])
      });
      const w = rows[0];
      return json(res, 201, { wish: { id: w.id, text: w.body, name: w.display_name, createdAt: w.created_at, heart: 0, laugh: 0, cry: 0 } });
    }
    if (req.method === "PATCH") {
      const { wishId, reaction, visitorId } = req.body || {};
      if (!wishId || !["heart","laugh","cry"].includes(reaction) || !visitorId || String(visitorId).length > 100)
        return json(res, 400, { error: "Thông tin cảm xúc không hợp lệ." });
      const result = await db("wish_reactions?on_conflict=wish_id,reaction,visitor_id", {
        method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify([{ wish_id: wishId, reaction, visitor_id: String(visitorId) }])
      });
      return json(res, 200, { ok: true });
    }
    return methodNotAllowed(res, ["GET", "POST", "PATCH"]);
  } catch (error) {
    return json(res, 500, { error: error.message || "Có lỗi máy chủ." });
  }
}
