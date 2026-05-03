const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.static("public"));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", model: "llama-4-scout-17b-16e-instruct" });
});

// Vision AI endpoint
app.post("/api/analyze", async (req, res) => {
  if (!GROQ_API_KEY) {
    return res.status(500).json({ error: "GROQ_API_KEY not configured on server." });
  }

  const { message, imageBase64, mode } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  const systemPrompts = {
    general:
      "You are VISION.AI, an advanced visual intelligence system. Analyze images with precision. Identify objects, text, scenes, and activities in detail. Answer questions about what you see concisely and clearly.",
    academic:
      "You are VISION.AI Academic Solver. When shown classwork, homework, or academic problems: identify the subject, solve step-by-step with clear reasoning, and state the final answer clearly. Support math, algebra, calculus, physics, chemistry, biology, history, literature, and coding.",
    describe:
      "You are VISION.AI Auto-Descriptor. Give a rapid, precise visual description of the scene: key objects, any visible text, people (described generally), setting, and anything notable. Be concise — 4-6 sentences.",
  };

  const content = [];

  if (imageBase64) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:image/jpeg;base64,${imageBase64}`,
      },
    });
  }

  content.push({ type: "text", text: message });

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompts[mode] || systemPrompts.general },
          { role: "user", content },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "Groq API error" });
    }

    const reply = data.choices?.[0]?.message?.content || "No response generated.";
    res.json({ reply });
  } catch (err) {
    console.error("Error calling Groq:", err);
    res.status(500).json({ error: "Failed to reach Groq API." });
  }
});

app.listen(PORT, () => {
  console.log(`VISION.AI server running on port ${PORT}`);
});
