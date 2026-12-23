// "Ask about Nazmul" chat. Questions go to the Exindel endpoint set in
// data/profile.json (chat.llm.endpoint). The server already holds the profile
// and the model key; the site never sends a key or a system message.
// See docs/ask-endpoint.md for the request and reply.

export const MAX_QUESTION = 500;
export const HISTORY_MESSAGES = 6;
export const UNAVAILABLE = "The chat is not available right now.";
const THINKING = "Thinking...";
const REQUEST_TIMEOUT_MS = 90000;

export const DEFAULT_LABEL = "Ask about Nazmul";

export function chatLabel(profile) {
  const label = profile && profile.chat && profile.chat.label;
  return typeof label === "string" && label.trim() ? label.trim().slice(0, 40) : DEFAULT_LABEL;
}

export function chatEndpoint(profile) {
  const llm = (profile && profile.chat && profile.chat.llm) || {};
  const endpoint = String(llm.endpoint || "").trim();
  return /^https:\/\/[^\s]+$/i.test(endpoint) ? endpoint : "";
}

// The last few messages, oldest first, ending with the visitor's question.
export function recentMessages(history) {
  return history.slice(-HISTORY_MESSAGES).map((m) => ({ role: m.role, content: m.content }));
}

// Sends the messages and streams the reply into onText(fullTextSoFar).
// Resolves to { ok: true, text } or { ok: false, message }.
export async function sendChat(endpoint, messages, onText, fetchImpl = fetch) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
  try {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal: controller ? controller.signal : undefined
      });
    } catch {
      return { ok: false, message: UNAVAILABLE };
    }
    if (response.status !== 200) {
      let message = "";
      try {
        const data = await response.json();
        message = data && data.error && typeof data.error.message === "string" ? data.error.message.trim() : "";
      } catch {
        message = "";
      }
      return { ok: false, message: message || UNAVAILABLE };
    }
    let text = "";
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        onText(text);
      }
      text += decoder.decode();
    } else {
      text = await response.text();
    }
    text = text.trim();
    if (!text) return { ok: false, message: UNAVAILABLE };
    onText(text);
    return { ok: true, text };
  } catch {
    return { ok: false, message: UNAVAILABLE };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// On a local preview the browser blocks the real endpoint, so stream a fake reply.
function fakeFetch() {
  const words = "This is a sample reply for local preview. On the live site the answer comes from Exindel.".split(" ");
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      for (const word of words) {
        await new Promise((resolve) => setTimeout(resolve, 60));
        controller.enqueue(encoder.encode(`${word} `));
      }
      controller.close();
    }
  });
  return Promise.resolve(new Response(stream, { status: 200, headers: { "Content-Type": "text/plain" } }));
}

function isLocalPreview() {
  const host = typeof location === "undefined" ? "" : location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || (typeof location !== "undefined" && location.protocol === "file:");
}

export function initChat(profile) {
  const root = document.querySelector("[data-ask]");
  if (!root) return;

  const launchers = document.querySelectorAll("[data-ask-open]");
  const panel = root.querySelector(".ask-panel");
  const log = root.querySelector(".ask-log");
  const chips = root.querySelector(".ask-chips");
  const form = root.querySelector(".ask-form");
  const input = root.querySelector(".ask-input");
  const send = form.querySelector('button[type="submit"]');
  const closeBtn = root.querySelector(".ask-close");
  const launcher = root.querySelector(".ask-launch");

  const endpoint = chatEndpoint(profile);
  const local = isLocalPreview();
  const history = [];
  let busy = false;
  let lastFocus = null;

  input.maxLength = MAX_QUESTION;

  // The button and panel title come from profile.json (chat.label), so the
  // name can be changed in one place. The HTML keeps the same words as a
  // fallback for when the script hasn't run yet.
  const name = chatLabel(profile);
  const launchLabel = root.querySelector(".ask-launch-label");
  const title = root.querySelector("#ask-title");
  if (launchLabel) launchLabel.textContent = name;
  if (title) title.textContent = name;
  launcher.setAttribute("aria-label", name);

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      lastFocus = document.activeElement;
      input.focus();
    } else if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  function setBusy(value) {
    busy = value;
    send.disabled = value;
    for (const chip of chips.querySelectorAll("button")) chip.disabled = value;
    log.setAttribute("aria-busy", value ? "true" : "false");
  }

  function addMessage(role, text) {
    const item = document.createElement("div");
    item.className = `ask-msg ask-msg-${role}`;
    const label = document.createElement("span");
    label.className = "ask-msg-label";
    label.textContent = role === "user" ? "You" : "About Nazmul";
    const body = document.createElement("div");
    body.className = "ask-msg-body";
    body.textContent = text;
    item.append(label, body);
    log.append(item);
    log.scrollTop = log.scrollHeight;
    return body;
  }

  async function ask(raw) {
    const question = String(raw || "").trim().slice(0, MAX_QUESTION);
    if (!question || busy) return;
    addMessage("user", question);
    input.value = "";
    history.push({ role: "user", content: question });

    const body = addMessage("assistant", THINKING);
    if (!endpoint && !local) {
      body.textContent = UNAVAILABLE;
      history.pop();
      return;
    }

    setBusy(true);
    const result = await sendChat(endpoint, recentMessages(history), (text) => {
      body.textContent = text;
      log.scrollTop = log.scrollHeight;
    }, local ? fakeFetch : fetch);
    if (result.ok) {
      history.push({ role: "assistant", content: result.text });
    } else {
      body.textContent = result.message;
      history.pop();
    }
    setBusy(false);
    input.focus();
  }

  addMessage("assistant", profile.chat.greeting);

  for (const suggestion of profile.chat.suggestions || []) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "ask-chip";
    chip.textContent = suggestion;
    chip.addEventListener("click", () => {
      setOpen(true);
      ask(suggestion);
    });
    chips.append(chip);
  }

  launcher.addEventListener("click", () => setOpen(panel.hidden));
  for (const extra of launchers) {
    extra.addEventListener("click", () => setOpen(true));
  }
  closeBtn.addEventListener("click", () => setOpen(false));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });

  root.classList.add("is-ready");

  document.addEventListener("keydown", (event) => {
    if (panel.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...panel.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])")]
      .filter((el) => !el.closest("[hidden]"));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}
