# Ask about Nazmul: the Exindel endpoint

The chat box on the home page ("Ask about Nazmul") answers from `data/profile.json` in the browser. To also answer general questions, it can call one endpoint on Exindel. That endpoint holds the model's API key. The site never does.

## Turn it on

Set one value in `data/profile.json`:

```json
"chat": {
  "llm": {
    "endpoint": "https://exindel.com/your-chat-endpoint"
  }
}
```

The address must start with `https://`. Leave it empty to answer from the site only. Then run `node scripts/build.mjs`, commit and push. No API key goes in this repository.

While the endpoint is empty, questions the site can't answer get a short "coming soon" line. If the endpoint errors or takes longer than 20 seconds, the chat shows the site's own answer and says the assistant didn't answer.

## Request

`POST` to the endpoint with `Content-Type: application/json`:

```json
{
  "question": "What did he work on at Medtronic?",
  "history": [
    { "role": "user", "text": "Where does he study?" },
    { "role": "assistant", "text": "He is a PhD candidate at Kent State University..." }
  ],
  "context": "The answer the site found on its own, or the fallback line if it found none.",
  "profile": { "...": "the whole data/profile.json object" }
}
```

- `question`: the visitor's question, at most 500 characters.
- `history`: up to the last 6 questions and answers in this chat, oldest first. `role` is `user` or `assistant`.
- `context`: the site's own answer, useful as grounding.
- `profile`: the full profile, so the endpoint needs no copy of its own. The endpoint can ignore it and use a stored copy instead.

## Response

`200` with JSON:

```json
{ "answer": "Plain text. Links and email addresses in it become clickable." }
```

Any other status, or a missing or empty `answer`, counts as a failure and the site falls back to its own answer.

## What the endpoint should do

- Keep the API key on the server.
- Allow CORS from `https://nazmulislam-lab.github.io` only (and `http://localhost` / `http://127.0.0.1` for local preview). Answer the `OPTIONS` preflight.
- Rate-limit by visitor (for example 10 questions a minute per IP) and cap the answer length.
- Answer questions about Nazmul only from the profile and say so when something isn't in it. Keep general questions short. Never invent jobs, papers or dates.
- Describe Exindel as Nazmul's free lab for AI and Physical AI, not a business. His free community lessons came before Exindel existed, so don't present them as part of it.
