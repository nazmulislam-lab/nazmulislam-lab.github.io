import { answerQuestion } from "./retrieve.js";

const LLM_TIMEOUT_MS = 20000;
const HISTORY_TURNS = 6;

// The chat's one setting is chat.llm.endpoint in data/profile.json: the https
// address of the Exindel endpoint. Leave it empty and the chat answers from the
// site only. Never put an API key in the site. See docs/ask-endpoint.md.
export function chatEndpoint(profile) {
  const llm = (profile && profile.chat && profile.chat.llm) || {};
  const endpoint = String(llm.endpoint || "").trim();
  return /^https:\/\/[^\s]+$/i.test(endpoint) ? endpoint : "";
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
  const closeBtn = root.querySelector(".ask-close");
  const launcher = root.querySelector(".ask-launch");

  let lastFocus = null;
  const endpoint = chatEndpoint(profile);
  const history = [];
  const note = root.querySelector("[data-ask-note]");
  if (note) {
    note.textContent = endpoint
      ? "Answers come from Nazmul’s site and an AI assistant on Exindel, and they can be wrong. Your question is sent to Exindel to answer it."
      : "Answers come from Nazmul’s site and run in your browser. They can be wrong.";
  }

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

  function addMessage(role, text) {
    const item = document.createElement("div");
    item.className = `ask-msg ask-msg-${role}`;
    const label = document.createElement("span");
    label.className = "ask-msg-label";
    label.textContent = role === "user" ? "You" : "About Nazmul";
    const body = document.createElement("div");
    body.className = "ask-msg-body";
    appendRichText(body, text);
    item.append(label, body);
    log.append(item);
    log.scrollTop = log.scrollHeight;
    return item;
  }

  function ask(raw) {
    const question = String(raw || "").trim();
    if (!question) return;
    addMessage("user", question);
    input.value = "";

    const local = answerQuestion(profile, question);
    const priorTurns = history.slice(-HISTORY_TURNS * 2);
    history.push({ role: "user", text: question });

    if (!endpoint) {
      const text = local.confident ? local.text : `${local.text} ${profile.chat.comingSoon || ""}`.trim();
      addMessage("assistant", text);
      history.push({ role: "assistant", text });
      return;
    }

    const first = local.confident ? local.text : (profile.chat.thinking || "Thinking…");
    const message = addMessage("assistant", first);
    const setBody = (text) => {
      const body = message.querySelector(".ask-msg-body");
      body.replaceChildren();
      appendRichText(body, text);
      log.scrollTop = log.scrollHeight;
    };
    askLlm(endpoint, question, priorTurns, local.text, profile)
      .then((remote) => {
        setBody(remote);
        history.push({ role: "assistant", text: remote });
      })
      .catch(() => {
        const text = local.confident ? local.text : `${local.text} ${profile.chat.unavailable || ""}`.trim();
        setBody(text);
        history.push({ role: "assistant", text });
      });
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

  const hero = document.querySelector(".hero");
  if (hero && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      root.classList.toggle("is-ready", !entry.isIntersecting);
    }, { threshold: 0.2 });
    observer.observe(hero);
  } else {
    root.classList.add("is-ready");
  }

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

async function askLlm(endpoint, question, history, context, profile) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        question,
        history,
        context,
        profile
      })
    });
    if (!response.ok) throw new Error("llm");
    const data = await response.json();
    if (!data || typeof data.answer !== "string" || !data.answer.trim()) {
      throw new Error("empty");
    }
    return data.answer.trim();
  } finally {
    clearTimeout(timer);
  }
}

function appendRichText(container, text) {
  const parts = String(text).split(/(https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,})/gi);
  for (const part of parts) {
    if (!part) continue;
    if (/^https?:\/\//i.test(part)) {
      const link = document.createElement("a");
      link.href = part;
      link.textContent = part;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      container.append(link);
    } else if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(part)) {
      const link = document.createElement("a");
      link.href = `mailto:${part}`;
      link.textContent = part;
      container.append(link);
    } else {
      container.append(document.createTextNode(part));
    }
  }
}
