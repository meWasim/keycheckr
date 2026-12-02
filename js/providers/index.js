import openai from "./openai.js";
import gemini from "./gemini.js";
import anthropic from "./anthropic.js";
import groq from "./groq.js";
import openrouter from "./openrouter.js";

// Add or remove LLM modules here — the dropdown & auto-detector update automatically
const providerList = [
  openai,      // Standard (Production)
  gemini,      // Experimental
  anthropic,   // Experimental
  groq,        // Experimental
  openrouter   // Experimental
];

export const PROVIDERS = Object.fromEntries(
  providerList.map((provider) => [provider.id, provider])
);

export const PROVIDER_LIST = providerList;