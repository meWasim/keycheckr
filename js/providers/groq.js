export default {
  id: "groq",
  label: "Groq",
  experimental: true,
  prefixes: ["gsk_"],
  defaults: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"],
  modelsUrl: "https://api.groq.com/openai/v1/models",

  getHeaders: (key) => ({
    Authorization: `Bearer ${key}`
  }),

  extractModels: (data) => (data.data || []).map((m) => m.id),

  quotaTest: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    body: {
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1
    }
  },

  buildChatRequest: (key, model, prompt) => ({
    url: "https://api.groq.com/openai/v1/chat/completions",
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