export default {
  id: "openrouter",
  label: "OpenRouter",
  experimental: true,
  prefixes: ["sk-or-"],
  defaults: ["openai/gpt-4o-mini", "google/gemini-2.5-flash"],
  modelsUrl: "https://openrouter.ai/api/v1/models",

  getHeaders: (key) => ({
    Authorization: `Bearer ${key}`
  }),

  // OpenRouter returns architecture/modality metadata for every model
  extractModels: (data) =>
    (data.data || [])
      .filter((m) => !m.architecture?.output_modalities || m.architecture.output_modalities.includes("text"))
      .map((m) => m.id),

  filterSupportedModels: (models) =>
    models.filter((id) => !/embedding|moderation|whisper|tts|image/i.test(id)),

  quotaTest: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    body: {
      model: "openai/gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1
    }
  },

  buildChatRequest: (key, model, prompt) => ({
    url: "https://openrouter.ai/api/v1/chat/completions",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500
    }
  }),

  extractReply: (data) => ({
    text: data?.choices?.[0]?.message?.content || "(Empty response)",
    tokens: data?.usage?.total_tokens ? `${data.usage.total_tokens} tokens` : ""
  })
};