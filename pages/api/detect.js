// frontend/pages/api/detect.js
export const config = {
  api: { bodyParser: false }, // we forward the raw multipart body
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const backendURL = "http://localhost:8000/predict/both";

    // Read raw incoming bytes (multipart) and forward them
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBuffer = Buffer.concat(chunks);

    const response = await fetch(backendURL, {
      method: "POST",
      headers: {
        "Content-Type": req.headers["content-type"],
      },
      body: rawBuffer,
    });

    const text = await response.text();
    try {
      const json = JSON.parse(text);
      return res.status(200).json(json);
    } catch (err) {
      console.error("Backend returned non-JSON (image):", text);
      return res.status(500).json({ error: "Backend returned invalid JSON" });
    }
  } catch (err) {
    console.error("DETECT IMAGE ERROR:", err);
    return res.status(500).json({ error: "Backend failed" });
  }
}
