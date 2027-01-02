# Ask about Nazmul: the Exindel endpoint

The chat box on the home page sends questions to one endpoint on Exindel. The server holds Nazmul's profile and the model key. The site never sends an API key or a system message.

## Setting

`chat.llm.endpoint` in `data/profile.json`:

```json
"chat": { "llm": { "endpoint": "https://exindel.com/llm-api/profile/message" } }
```

It must start with `https://`. `chat.suggestions` holds the starter questions.

## Request

`POST` with only the header `Content-Type: application/json`:

```json
{ "messages": [ { "role": "user", "content": "What does Nazmul research?" } ] }
```

Follow-ups send the last 6 messages, oldest first, with `role` set to `user` for questions and `assistant` for replies. The last one is always `user`. Questions are capped at 500 characters.

## Reply

- `200`: plain text, streamed. The chat reads it with `response.body.getReader()` and shows it as it arrives.
- Any other status: JSON. The chat shows `error.message`.
- If the request itself fails, or no message comes back, the chat shows "The chat is not available right now."

## How the chat behaves

- It shows "Thinking..." right away and turns off Send and the starter questions until the reply finishes.
- It shows every question and reply with `textContent`, never as HTML.
- It keeps the conversation in memory only, so a reload clears it.
- On `localhost`, `127.0.0.1` or a file preview, the browser blocks the endpoint, so the chat streams a fake reply instead.
- Under the box: "AI answers can be wrong. They run on Exindel's server and aren't stored."

## Limits on the server

6 questions a minute and 100 a day per visitor, 1,000 a day in total. The endpoint only answers requests from `https://nazmulislam.dev` and its backup, `https://nazmulislam-lab.github.io`. Don't run automated tests against it.
