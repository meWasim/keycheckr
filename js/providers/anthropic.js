export default {
  id: "anthropic",
  label: "Anthropic Claude",
  experimental: true,
  prefixes: ["sk-ant-"],
  defaults: ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest", "claude-3-haiku-20240307"],
  modelsUrl: "https://api.anthropic.com/v1/models",

  getHeaders: (key) => ({
    "x-api-key": key,
    "anthropic-version": "2023-06-01",
    "anthropic-dangerous-direct-browser-access": "true"
  }),

  extractModels: (data) => (data.data || []).map((m) => m.id),

  filterSupportedModels: (models) =>
    models.filter((id) => /^claude-/i.test(id)),

  quotaTest: {
    url: "https://api.anthropic.com/v1/messages",
    body: {
      model: "claude-3-haiku-20240307",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1
    }
  },

  buildChatRequest: (key, model, prompt) => ({
    url: "https://api.anthropic.com/v1/messages",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
      "Content-Type": "application/json"
    },
    body: {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500
    }
  }),

  extractReply: (data) => ({
    text: data?.content?.map((c) => c.text).join("") || "(Empty response)",
    tokens: data?.usage ? `${(data.usage.input_tokens || 0) + (data.usage.output_tokens || 0)} tokens` : ""
  })
};