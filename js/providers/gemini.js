export default {
  id: "gemini",
  label: "Google Gemini",
  experimental: true,
  prefixes: ["AIza"],
  // Updated to Gemini 4 & Gemini 3 lineup (replaces deprecated 2.5 models)
  defaults: [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-4-hydrogen",
    "gemini-4-argon",
    "gemini-4-neon",
    "gemini-4-carbon"
  ],
  modelsUrl: "https://generativelanguage.googleapis.com/v1beta/models",

  getHeaders: (key) => ({
    "x-goog-api-key": key
  }),

  // Extract only models whose API metadata explicitly supports generateContent
  extractModels: (data) =>
    (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => m.name.replace("models/", "")),

  // Exclude image (Nano Banana), video (Genie/Omni), audio (Live/TTS), and deprecated 2.5 models
  filterSupportedModels: (models) =>
    models.filter(
      (id) => !/embedding|aqa|imagen|image|nano-banana|genie|omni|veo|lyria|tts|live|transcribe|robotics/i.test(id)
    ),

  quotaTest: {
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    body: {
      contents: [{ parts: [{ text: "hi" }] }],
      generationConfig: { maxOutputTokens: 1 }
    }
  },

  buildChatRequest: (key, model, prompt) => ({
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    headers: {
      "x-goog-api-key": key,
      "Content-Type": "application/json"
    },
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 500 }
    }
  }),

  extractReply: (data) => ({
    text: data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "(Empty response)",
    tokens: data?.usageMetadata?.totalTokenCount ? `${data.usageMetadata.totalTokenCount} tokens` : ""
  })
};