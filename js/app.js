import { PROVIDERS, PROVIDER_LIST } from "./providers/index.js";

const dom = {
  cardContainer: document.getElementById("cardContainer"),
  providerSelect: document.getElementById("provider"),
  expBadge: document.getElementById("expBadge"),
  autoBadge: document.getElementById("autoBadge"),
  apiKeyInput: document.getElementById("apiKey"),
  toggleVisBtn: document.getElementById("toggleVis"),
  testQuotaCheckbox: document.getElementById("testQuota"),
  checkerForm: document.getElementById("checkerForm"),
  checkBtn: document.getElementById("checkBtn"),
  btnContent: document.getElementById("btnContent"),
  clearBtn: document.getElementById("clearBtn"),
  progressTrack: document.getElementById("progressTrack"),
  resultBox: document.getElementById("resultBox"),
  playgroundSection: document.getElementById("playgroundSection"),
  modelSelect: document.getElementById("modelSelect"),
  promptInput: document.getElementById("promptInput"),
  sendPromptBtn: document.getElementById("sendPromptBtn"),
  sendPromptContent: document.getElementById("sendPromptContent"),
  aiOutputBox: document.getElementById("aiOutputBox"),
  currentYear: document.getElementById("currentYear")
};

let verifiedState = { provider: null, key: null, models: [] };

// ==========================================
// 1. Dynamic Dropdown & Auto-Detection Setup
// ==========================================
function renderProviderDropdown() {
  dom.providerSelect.innerHTML = "";

  const standardProviders = PROVIDER_LIST.filter((p) => !p.experimental);
  const experimentalProviders = PROVIDER_LIST.filter((p) => p.experimental);

  if (standardProviders.length > 0) {
    const stdGroup = document.createElement("optgroup");
    stdGroup.label = "Standard (Production)";
    standardProviders.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      stdGroup.appendChild(opt);
    });
    dom.providerSelect.appendChild(stdGroup);
  }

  if (experimentalProviders.length > 0) {
    const expGroup = document.createElement("optgroup");
    expGroup.label = "Experimental LLMs";
    experimentalProviders.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.label} (Experimental)`;
      expGroup.appendChild(opt);
    });
    dom.providerSelect.appendChild(expGroup);
  }
}

function detectProviderFromKey(key) {
  const candidates = PROVIDER_LIST.flatMap((p) =>
    (p.prefixes || []).map((prefix) => ({ id: p.id, prefix }))
  ).sort((a, b) => b.prefix.length - a.prefix.length);

  const match = candidates.find((c) => key.startsWith(c.prefix));
  return match ? match.id : null;
}

// ==========================================
// 2. UI & Network Helpers
// ==========================================
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function fetchWithTimeout(url, options, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function updateExperimentalBadge() {
  const cfg = PROVIDERS[dom.providerSelect.value];
  dom.expBadge.style.display = cfg?.experimental ? "inline-block" : "none";
}

function setLoadingState(isLoading, buttonLabel = "Verifying...") {
  dom.checkBtn.disabled = isLoading;
  dom.clearBtn.disabled = isLoading;
  dom.providerSelect.disabled = isLoading;
  dom.apiKeyInput.disabled = isLoading;
  dom.testQuotaCheckbox.disabled = isLoading;

  if (isLoading) {
    dom.cardContainer.classList.add("is-loading");
    dom.progressTrack.classList.add("active");
    dom.btnContent.innerHTML = `<span class="spinner"></span><span>${buttonLabel}</span>`;
  } else {
    dom.cardContainer.classList.remove("is-loading");
    dom.progressTrack.classList.remove("active");
    dom.btnContent.textContent = "Verify API Key";
  }
}

function hideResult() {
  dom.resultBox.className = "result hidden";
  dom.resultBox.innerHTML = "";
}

function hidePlayground() {
  verifiedState = { provider: null, key: null, models: [] };
  dom.cardContainer.classList.remove("has-playground");
  dom.playgroundSection.classList.add("hidden");
  dom.aiOutputBox.className = "ai-output-box hidden";
  dom.aiOutputBox.innerHTML = "";
}

function getFilteredSupportedModels(providerId, rawModels) {
  const cfg = PROVIDERS[providerId];
  const filtered = typeof cfg.filterSupportedModels === "function"
    ? cfg.filterSupportedModels(rawModels)
    : rawModels;

  const listToUse = filtered.length > 0 ? filtered : rawModels;

  const sorted = [...listToUse].sort((a, b) => {
    const idxA = cfg.defaults.findIndex((d) => a.includes(d));
    const idxB = cfg.defaults.findIndex((d) => b.includes(d));
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });

  return sorted.length > 0 ? sorted : cfg.defaults;
}

function showResult(type, title, details = "", models = [], latencyMs = null, showSpinner = false) {
  const cfg = PROVIDERS[dom.providerSelect.value];
  dom.resultBox.className = `result ${type}`;

  let html = `<div class="status-header">`;
  if (showSpinner) html += `<span class="spinner info-spinner"></span>`;
  html += `<strong>${title}</strong></div>`;

  if (details) html += `<div style="margin-top:4px;">${details}</div>`;
  if (latencyMs !== null && cfg) {
    const modeTag = cfg.experimental ? "Experimental" : "Standard";
    html += `<div class="meta-bar"><span>⏱ Latency: ${latencyMs} ms</span><span>🔌 ${cfg.label} (${modeTag})</span></div>`;
  }
  if (models.length > 0) {
    html += `<div class="models-list"><strong>Supported Models for Your Key (${models.length}):</strong><br>${models.slice(0, 20).join(", ")}${models.length > 20 ? ` ... (+${models.length - 20} more)` : ""}</div>`;
  }
  dom.resultBox.innerHTML = html;
}

function unlockPlayground(providerId, key, supportedModels) {
  verifiedState = { provider: providerId, key, models: supportedModels };
  dom.modelSelect.innerHTML = "";

  supportedModels.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    dom.modelSelect.appendChild(opt);
  });

  dom.cardContainer.classList.add("has-playground");
  dom.playgroundSection.classList.remove("hidden");
  dom.aiOutputBox.className = "ai-output-box hidden";
}

// ==========================================
// 3. Verification & Playground Execution
// ==========================================
async function verifyApiKey(providerId, apiKey, verifyQuota) {
  const startTime = performance.now();
  const cfg = PROVIDERS[providerId];
  const headers = cfg.getHeaders(apiKey);

  const res = await fetchWithTimeout(cfg.modelsUrl, { method: "GET", headers });
  const latency = Math.round(performance.now() - startTime);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errMsg = data?.error?.message || data?.message || `HTTP ${res.status} (${res.statusText || "Request Rejected"})`;
    if (res.status === 401 || res.status === 403) {
      showResult("error", "❌ Invalid or Unauthorized API Key", errMsg, [], latency);
    } else if (res.status === 429) {
      showResult("warn", "⚠️ Key Valid, But Rate-Limited / Out of Quota", errMsg, [], latency);
    } else {
      showResult("error", `❌ API Error (HTTP ${res.status})`, errMsg, [], latency);
    }
    return;
  }

  const rawModels = cfg.extractModels(data);
  const supportedModels = getFilteredSupportedModels(providerId, rawModels);

  if (verifyQuota) {
    setLoadingState(true, "Testing Quota...");
    showResult(
      "info",
      "Key valid — testing 1-token generation...",
      "Checking if account has active billing credits.",
      [],
      null,
      true
    );

    const qRes = await fetchWithTimeout(cfg.quotaTest.url, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(cfg.quotaTest.body)
    });
    const totalLatency = Math.round(performance.now() - startTime);
    const qData = await qRes.json().catch(() => ({}));

    if (!qRes.ok) {
      const qErr = qData?.error?.message || `HTTP ${qRes.status}`;
      showResult(
        "warn",
        "⚠️ Key Authenticated, But Generation Failed",
        `Your key is valid, but the 1-token test failed (usually $0 credit balance or strict rate limit): ${qErr}`,
        supportedModels,
        totalLatency
      );
      unlockPlayground(providerId, apiKey, supportedModels);
      return;
    }

    showResult(
      "success",
      "✅ Working & Funded!",
      "Authentication and 1-token generation both succeeded.",
      supportedModels,
      totalLatency
    );
    unlockPlayground(providerId, apiKey, supportedModels);
  } else {
    showResult(
      "success",
      "✅ Valid API Key",
      `Fetched ${supportedModels.length} supported chat models for your key (0 tokens used). Test any model in the playground!`,
      supportedModels,
      latency
    );
    unlockPlayground(providerId, apiKey, supportedModels);
  }
}

async function handleTestPrompt() {
  const { provider, key } = verifiedState;
  const model = dom.modelSelect.value;
  const prompt = dom.promptInput.value.trim();

  if (!provider || !key) return;
  if (!prompt) {
    dom.aiOutputBox.className = "ai-output-box error-border";
    dom.aiOutputBox.textContent = "Please enter a prompt first.";
    return;
  }

  dom.sendPromptBtn.disabled = true;
  dom.modelSelect.disabled = true;
  dom.promptInput.disabled = true;
  dom.cardContainer.classList.add("is-loading");
  dom.progressTrack.classList.add("active");
  dom.sendPromptContent.innerHTML = `<span class="spinner dark-spinner"></span><span>Generating...</span>`;

  dom.aiOutputBox.className = "ai-output-box";
  dom.aiOutputBox.innerHTML = `<div class="status-header" style="color: var(--info-ink);"><span class="spinner info-spinner"></span><span>Waiting for ${escapeHtml(model)}...</span></div>`;

  const startTime = performance.now();
  const cfg = PROVIDERS[provider];

  try {
    const req = cfg.buildChatRequest(key, model, prompt);
    const res = await fetchWithTimeout(req.url, {
      method: "POST",
      headers: req.headers,
      body: JSON.stringify(req.body)
    });
    const latency = Math.round(performance.now() - startTime);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg = data?.error?.message || data?.message || `HTTP ${res.status}`;
      dom.aiOutputBox.className = "ai-output-box error-border";
      dom.aiOutputBox.innerHTML = `<strong>❌ Generation Failed (HTTP ${res.status})</strong><div style="margin-top:4px;">${escapeHtml(errMsg)}</div>`;
      return;
    }

    const { text, tokens } = cfg.extractReply(data);
    dom.aiOutputBox.className = "ai-output-box";
    dom.aiOutputBox.innerHTML = `<div>${escapeHtml(text)}</div><div class="meta-bar" style="margin-top:0.75rem; padding-top:0.5rem; border-top:2px dashed var(--ink); color: var(--ink-muted);"><span>⚡ ${latency} ms</span><span>🤖 ${escapeHtml(model)}</span>${tokens ? `<span>📊 ${tokens}</span>` : ""}</div>`;
  } catch (err) {
    dom.aiOutputBox.className = "ai-output-box error-border";
    dom.aiOutputBox.textContent =
      err.name === "AbortError" ? "❌ Request timed out after 20 seconds." : `❌ Network error: ${err.message}`;
  } finally {
    dom.sendPromptBtn.disabled = false;
    dom.modelSelect.disabled = false;
    dom.promptInput.disabled = false;
    dom.cardContainer.classList.remove("is-loading");
    dom.progressTrack.classList.remove("active");
    dom.sendPromptContent.textContent = "Send Test Prompt";
  }
}

// ==========================================
// 4. Event Listeners & Init
// ==========================================
dom.currentYear.textContent = new Date().getFullYear();
renderProviderDropdown();
updateExperimentalBadge();

dom.apiKeyInput.addEventListener("input", () => {
  const val = dom.apiKeyInput.value.trim();
  const detectedId = detectProviderFromKey(val);

  if (detectedId) {
    dom.providerSelect.value = detectedId;
    dom.autoBadge.style.display = "inline-block";
  } else {
    dom.autoBadge.style.display = "none";
  }

  updateExperimentalBadge();
  hidePlayground();
});

dom.providerSelect.addEventListener("change", () => {
  dom.autoBadge.style.display = "none";
  updateExperimentalBadge();
  hideResult();
  hidePlayground();
});

dom.toggleVisBtn.addEventListener("click", () => {
  const isPassword = dom.apiKeyInput.type === "password";
  dom.apiKeyInput.type = isPassword ? "text" : "password";
  dom.toggleVisBtn.textContent = isPassword ? "Hide" : "Show";
});

dom.clearBtn.addEventListener("click", () => {
  dom.apiKeyInput.value = "";
  dom.autoBadge.style.display = "none";
  hideResult();
  hidePlayground();
  dom.apiKeyInput.focus();
});

dom.checkerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const providerId = dom.providerSelect.value;
  const key = dom.apiKeyInput.value.trim();

  if (!key) {
    showResult("error", "❌ Missing API Key", "Please paste an API key before verifying.");
    return;
  }

  hidePlayground();
  setLoadingState(true, "Fetching Models...");
  showResult("info", "Connecting & fetching supported models...", "Checking key permissions directly from your browser.", [], null, true);

  try {
    await verifyApiKey(providerId, key, dom.testQuotaCheckbox.checked);
  } catch (err) {
    if (err.name === "AbortError") {
      showResult(
        "error",
        "❌ Request Timed Out (20s)",
        "The provider did not respond in time. Check your internet connection, VPN, or firewall."
      );
    } else {
      showResult(
        "error",
        "❌ Browser Network / CORS Error",
        `The browser blocked or failed the request (${err.message}). Check ad-blockers, offline status, or ensure the site is served over http(s)://.`
      );
    }
  } finally {
    setLoadingState(false);
  }
});

dom.sendPromptBtn.addEventListener("click", handleTestPrompt);