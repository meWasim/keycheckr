export default {
  id: "openai",
  label: "OpenAI (GPT)",
  experimental: false,
  prefixes: ["sk-proj-", "sk-svcacct-", "sk-"],
  // Updated to current active GPT-6, GPT-5.6, and GPT-5.4 models
  defaults: [
    "gpt-6-luna",
    "gpt-6.1-terra",
    "gpt-6.2-sol",
    "gpt-6.2-astra",
    "gpt-5.6-luna",
    "gpt-5.4-mini",
    "gpt-4o-mini"
  ],
  modelsUrl: "https://api.openai.com/v1/models",

  getHeaders: (key) => ({
    Authorization: `Bearer ${key}`
  }),

  extractModels: (data) => (data.data || []).map((m) => m.id),

  // Filter strictly to active text-generation models supported on the key
  filterSupportedModels: (models) =>
    models.filter((id) => {
      const isTextFamily = /^(gpt-|o1|o3|o4|chatgpt-|codex)/i.test(id);
      const isNonChat = /audio|realtime|live|transcribe|tts|whisper|dall-e|image|embedding|moderation|sora|search|instruct/i.test(id);
      return isTextFamily && !isNonChat;
    }),

  quotaTest: {
    url: "https://api.openai.com/v1/chat/completions",
    body: {
      model: "gpt-6-luna",
      messages: [{ role: "user", content: "hi" }],
      max_completion_tokens: 1
    }
  },

  buildChatRequest: (key, model, prompt) => {
    const headers = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    };

    // Pro, Astra, Cyber, & Codex models require /v1/responses
    const usesResponsesApi = /-pro\b|astra|cyber|codex/i.test(model);

    if (usesResponsesApi) {
      return {
        url: "https://api.openai.com/v1/responses",
        headers,
        body: {
          model,
          input: prompt,
          max_output_tokens: 1000
        }
      };
    }

    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers,
      body: {
        model,
        messages: [{ role: "user", content: prompt }],
        max_completion_tokens: 500
      }
    };
  },

  extractReply: (data) => {
    // Handle /v1/responses format
    if (data?.object === "response" || Array.isArray(data?.output)) {
      const outputText =
        data.output_text ||
        data.output
          ?.flatMap((item) => item.content || [])
          ?.filter((c) => c.type === "output_text" || c.type === "text")
          ?.map((c) => c.text)
          ?.join("") ||
        "(Empty response — reasoning models may need a higher token limit)";

      const tokens = data?.usage?.total_tokens ? `${data.usage.total_tokens} tokens` : "";
      return { text: outputText, tokens };
    }

    // Handle /v1/chat/completions format
    return {
      text: data?.choices?.[0]?.message?.content || "(Empty response — reasoning models may require more tokens)",
      tokens: data?.usage?.total_tokens ? `${data.usage.total_tokens} tokens` : ""
    };
  }
};