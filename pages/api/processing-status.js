// frontend/pages/api/processing-status.js
let statuses = {}; // in-memory { tileId: { pct: number, state: 'uploading'|'analyzing'|'idle' } }

export default function handler(req, res) {
  if (req.method === "POST") {
    try {
      const body = req.body;
      const { tileId, pct, state } = body;
      if (!tileId) return res.status(400).json({ error: "tileId required" });
      statuses[tileId] = { pct: typeof pct === "number" ? pct : 0, state: state || "uploading" };
      return res.status(200).json({ status: "ok" });
    } catch (e) {
      return res.status(500).json({ error: "Invalid body" });
    }
  } else if (req.method === "GET") {
    return res.status(200).json(statuses);
  } else if (req.method === "DELETE") {
    // reset all statuses
    statuses = {};
    return res.status(200).json({ status: "cleared" });
  } else {
    return res.status(405).json({ error: "Method not allowed" });
  }
}
