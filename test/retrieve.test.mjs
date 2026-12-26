import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerQuestion } from "../js/retrieve.js";
import { chatEndpoint } from "../js/chat.js";

const profile = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));

const cases = [
  ["Where does he study?", ["kent state", "phd", "tao shen", "4.00", "aug 2024"]],
  ["What does he teach?", ["mechatronics", "signal and electronics", "circuits labs"]],
  ["What does he do at Kent State?", ["quantum sensors", "medical robotics", "mechatronics", "signal and electronics", "circuits labs"]],
  ["Which countries did he work in?", ["bangladesh", "india", "nepal", "sri lanka"]],
  ["What is his GPA?", ["4.00/4.00", "3.18/4.00"]],
  ["Who advised his master's at BRAC?", ["md golam rabiul alam", "highest distinction"]],
  ["What did he work on at Medtronic?", ["field technical service specialist", "hugo", "2021", "aug 2024"]],
  ["What projects has he built?", ["multi-agent-system", "orca-draw", "passport-photo-studio", "northstar-reader"]],
  ["How can I contact him?", ["nazmul87@gmail.com", "github.com/nazmulislam-lab", "https://www.linkedin.com/in/nazmul87/", "https://calendly.com/nazmul87/30min"]],
  ["Can I book a 30-min chat?", ["https://calendly.com/nazmul87/30min"]],
  ["What is his WhatsApp?", ["nazmul87@gmail.com"]],
  ["What's his X?", ["https://x.com/nzml087", "nzml087"]],
  ["What is his Twitter?", ["https://x.com/nzml087", "@nzml087"]],
  ["What did he do at Philips?", ["field service engineer", "ct and pet", "2013", "2021"]],
  ["Tell me about Siemens", ["siemens bangladesh", "mri", "2012", "2013"]],
  ["What is his research on quantum sensors?", ["quantum sensors"]],
  ["What has he published?", ["scientific reports", "healthcare", "asme", "iccit", "scholar.google.com/citations?user=l6bz7joaaaaj"]],
  ["Tell me about the kidney CT paper", ["kidney cyst", "scientific reports", "doi.org/10.1038/s41598-022-15634-4"]],
  ["What is the diaphragmatic breathing paper?", ["diaphragmatic breathing", "doi.org/10.1115/dmd2025-1081"]],
  ["What languages does he use?", ["python", "matlab"]],
  ["Where is he based?", ["kent, ohio"]],
  ["Tell me about the chess project", ["online chess"]],
  ["Tell me about Chess ORCA", ["stockfish", "threat lens", "https://github.com/nazmulislam-lab/chess_orca"]],
  ["What certifications does he have?", ["o-arm imaging", "hugo ras", "workera", "deeplearning.ai"]],
  ["Tell me about NSF I-Corps", ["nsf i-corps", "quantum world congress", "college park", "customer discovery", "sept 23"]],
  ["What is his favorite color?", ["isn\u2019t in nazmul", "public profile"]]
];

let failed = 0;
for (const [question, needles] of cases) {
  const result = answerQuestion(profile, question);
  const hay = result.text.toLowerCase();
  if (/\btodo\b/i.test(result.text)) {
    failed += 1;
    console.error("\nFAIL:", question, "contains TODO");
    console.error(result.text);
  }
  const missing = needles.filter((needle) => !hay.includes(needle.toLowerCase()));
  if (missing.length) {
    failed += 1;
    console.error("\nFAIL:", question);
    console.error("missing:", missing.join(", "));
    console.error(result.text);
  } else {
    console.log("ok:", question);
  }
}

const projectList = answerQuestion(profile, "What projects has he built?").text;
assert.match(projectList, /Web and desktop apps:/);
assert.doesNotMatch(projectList, /Side projects/);
assert.match(answerQuestion(profile, "What are his explorations?").text, /Web and desktop apps:|Multi Agent System/);

assert.equal(profile.chat.llm.endpoint, "https://exindel.com/llm-api/profile/message");
assert.equal(chatEndpoint(profile), "https://exindel.com/llm-api/profile/message");
assert.equal(chatEndpoint({ chat: { llm: { endpoint: "https://exindel.com/api/ask" } } }), "https://exindel.com/api/ask");
assert.equal(chatEndpoint({ chat: { llm: { endpoint: "http://insecure.example/ask" } } }), "");
assert.deepEqual(profile.chat.suggestions, ["What does Nazmul research?", "What is his experience with surgical robots?", "What has he published?"]);
assert.doesNotMatch(JSON.stringify(profile), /api[_-]?key"\s*:\s*"[^"]+"/i);
assert.equal(profile.contact.whatsapp, undefined);
assert.equal(profile.contact.whatsappLabel, undefined);
for (const question of ["How can I contact him?", "What is his WhatsApp?", "What is his phone number?"]) {
  const text = answerQuestion(profile, question).text;
  assert.doesNotMatch(text, /wa\.me|\b1?\d{3}[-. ]?\d{3}[-. ]?\d{4}\b|WhatsApp/i, question);
}
assert.equal(failed, 0);
console.log(`\n${cases.length} questions passed`);
