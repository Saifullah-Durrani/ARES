// frontend/pages/api/detect-video.js
export const config = {
  api: { bodyParser: false },
};

export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  try {
    const backendURL = "http://localhost:8000/predict/video";

    const response = await fetch(backendURL, {
      method: "POST",
      body: req,
      headers: { "Content-Type": req.headers["content-type"] },
      duplex: "half",
    });

    const text = await response.text();
    try {
      const json = JSON.parse(text);
      return res.status(200).json(json);
    } catch {
      return res.status(500).json({ error: "Invalid backend JSON", raw: text });
    }
  } catch (err) {
    console.error("DETECT-VIDEO ERROR:", err);
    return res.status(500).json({ error: "Backend unreachable" });
  }
}
