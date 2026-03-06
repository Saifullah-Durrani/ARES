// frontend/pages/api/alert.js

let alerts = []; // in-memory store

export default function handler(req, res) {
  if (req.method === "POST") {
    const alert = {
      ...req.body,
      timestamp: new Date().toISOString(),
    };

    alerts.push(alert);

    console.log("🚨 NEW ALERT STORED:", alert);

    return res.status(200).json({ status: "stored" });
  }

  if (req.method === "GET") {
    return res.status(200).json(alerts);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
