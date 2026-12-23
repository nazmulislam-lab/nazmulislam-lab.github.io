import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sendChat, recentMessages, UNAVAILABLE, MAX_QUESTION } from "../js/chat.js";

const endpoint = "https://exindel.com/llm-api/profile/message";

function streamResponse(parts, status = 200) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    }
  });
  return new Response(body, { status, headers: { "Content-Type": "text/plain" } });
}

// A 200 reply streams in, and each piece is shown as it arrives.
{
  let request;
  const seen = [];
  const result = await sendChat(endpoint, [{ role: "user", content: "What does Nazmul research?" }], (text) => seen.push(text), async (url, init) => {
    request = { url, init };
    return streamResponse(["Quantum ", "sensors and ", "medical robotics."]);
  });
  assert.deepEqual(result, { ok: true, text: "Quantum sensors and medical robotics." });
  assert.equal(seen[0], "Quantum ");
  assert.equal(request.url, endpoint);
  assert.equal(request.init.method, "POST");
  assert.deepEqual(Object.keys(request.init.headers), ["Content-Type"]);
  assert.equal(request.init.headers["Content-Type"], "application/json");
  const sent = JSON.parse(request.init.body);
  assert.deepEqual(Object.keys(sent), ["messages"]);
  assert.ok(!sent.messages.some((m) => m.role === "system"));
}

// Other statuses show error.message from the JSON body.
{
  const result = await sendChat(endpoint, [{ role: "user", content: "hi" }], () => {}, async () =>
    new Response(JSON.stringify({ error: { message: "Too many questions. Try again in a minute." } }), { status: 429, headers: { "Content-Type": "application/json" } }));
  assert.deepEqual(result, { ok: false, message: "Too many questions. Try again in a minute." });
}

// A failed fetch shows the fixed line.
{
  const result = await sendChat(endpoint, [{ role: "user", content: "hi" }], () => {}, async () => { throw new TypeError("Failed to fetch"); });
  assert.deepEqual(result, { ok: false, message: UNAVAILABLE });
  assert.equal(UNAVAILABLE, "The chat is not available right now.");
}

// Follow-ups send the last 6 messages, oldest first, ending with the question.
{
  const history = [];
  for (let i = 1; i <= 5; i += 1) {
    history.push({ role: "user", content: `q${i}` }, { role: "assistant", content: `a${i}` });
  }
  history.push({ role: "user", content: "q6" });
  const recent = recentMessages(history);
  assert.equal(recent.length, 6);
  assert.equal(recent[recent.length - 1].role, "user");
  assert.equal(recent[recent.length - 1].content, "q6");
  assert.equal(recent[0].content, "a3");
}

assert.equal(MAX_QUESTION, 500);

// The page shows the note under the box, and the chat never uses innerHTML.
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(home, /AI answers can be wrong\. They run on Exindel's server and aren't stored\./);
const chatSource = readFileSync(new URL("../js/chat.js", import.meta.url), "utf8");
assert.doesNotMatch(chatSource, /innerHTML/);
assert.doesNotMatch(chatSource, /api[_-]?key|Authorization/i);
for (const page of ["index.html", "work.html", "community.html", "blog/index.html", "blog/post.html"]) {
  const html = readFileSync(new URL(`../${page}`, import.meta.url), "utf8");
  assert.equal((html.match(/data-ask>/g) || []).length, 1, `${page} has the chat box`);
  assert.match(html, /AI answers can be wrong\. They run on Exindel's server and aren't stored\./);
}
// The chat button shows as soon as the page loads.
const css = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const launchRule = css.match(/\.ask-launch \{[^}]*\}/)[0];
assert.doesNotMatch(launchRule, /opacity:\s*0|pointer-events:\s*none/);
assert.doesNotMatch(chatSource, /IntersectionObserver/);

// profile.txt feeds the chat server: plain text, 200 to 3,500 bytes, no HTML.
const profileText = readFileSync(new URL("../profile.txt", import.meta.url));
assert.ok(profileText.length >= 200 && profileText.length <= 3500, `profile.txt is ${profileText.length} bytes`);
assert.doesNotMatch(profileText.toString("utf8"), /<[a-z!/][^>]*>/i);
assert.doesNotMatch(profileText.toString("utf8"), /\+?\d[\d\s-]{8,}\d/);
// The chat name comes from profile.json (chat.label), with the HTML as fallback.
const { chatLabel, DEFAULT_LABEL } = await import("../js/chat.js");
assert.equal(DEFAULT_LABEL, "Ask about Nazmul");
assert.equal(chatLabel({ chat: { label: "  Ask me  " } }), "Ask me");
assert.equal(chatLabel({ chat: {} }), DEFAULT_LABEL);
assert.equal(chatLabel(null), DEFAULT_LABEL);
const profileJson = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));
assert.equal(chatLabel(profileJson), "Ask about Nazmul");
for (const page of ["index.html", "work.html", "community.html", "blog/index.html", "blog/post.html"]) {
  const html = readFileSync(new URL(`../${page}`, import.meta.url), "utf8");
  assert.match(html, /<span class="ask-launch-label">Ask about Nazmul<\/span>/, page);
}

// Classes listed on Community must also be in profile.txt, so the chat knows them.
{
  const community = readFileSync(new URL("../community.html", import.meta.url), "utf8");
  const block = community.split('class="community-classes"')[1] || "";
  const classes = [...block.split("</ul>")[0].matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
  const text = profileText.toString("utf8");
  for (const name of classes) assert.ok(text.includes(name), `profile.txt mentions ${name}`);
}

assert.match(profileText.toString("utf8"), /AI generalist classes he can give on request but has not taught yet/);

console.log("chat tests passed");
