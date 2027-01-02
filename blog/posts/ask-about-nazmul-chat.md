# How I built the Ask about Nazmul chat

This site has a small chat button in the corner of every page. You can ask it about my research, my past jobs or my papers, and it answers in a few seconds. Here is why I built it, how it works in plain words, and how I used AI to build it.

## The problem

My site has several pages: the home page with my publications and experience, Projects, Community Impact and a blog. A recruiter, a professor or a student who visits often wants one answer, like "What did he do at Medtronic?" or "Has he published on medical imaging?". The answer was always somewhere on the site, but they had to click around and read to find it. Most people won't do that.

I wanted anyone to be able to ask a question in their own words and get a short, direct answer.

## What a visitor sees

1. In the bottom corner of every page, there is a button that says **Ask about Nazmul**. On a phone it's a small round button, so it doesn't cover the page.
2. Tapping it opens a chat window. It offers three example questions, such as "What has he published?", for people who don't know what to ask.
3. You can tap one of those or type your own question, up to 500 characters.
4. "Thinking..." shows right away, and then the answer appears word by word, the way it does in ChatGPT or Claude, so you don't stare at a blank box.
5. Under the chat there is a short note: "AI answers can be wrong. They run on Exindel's server and aren't stored."

## How it works, in plain words

![How the chat works: a visitor asks a question; the chat box on Nazmul’s website sends the question and the last few messages to a chat address on Exindel’s server; the AI model there answers using profile.txt, which the server reads from the site about once an hour; the answer appears in the chat word by word. There is no secret key in the site, and Exindel limits each visitor to 6 questions a minute and 100 a day, and the whole chat to 1,000 a day.](../assets/blog/ask-chat-diagram.svg "How the chat works, from question to answer")

**Where the answers come from.** The answers are written by an AI model that runs on Exindel, my free lab for AI and Physical AI. Exindel offers a free LLM API. An API is a door that lets one program ask another program for something. Here, my website sends the visitor's question through that door to Exindel's computer, called the server, and the server sends back the answer.

**How the AI knows about me.** The AI doesn't search the internet or guess. My site has a plain text file called `profile.txt`, a short fact sheet about my jobs, studies, papers and skills. Exindel's server reads that file about once an hour and uses it to answer. When I add something new to the site, like a new paper, I update the fact sheet at the same time, so the chat knows about it within an hour.

**Why it's safe to put on a public site.** Anyone can read the code of a website. So there are no passwords or secret keys in my site's code that someone could copy and misuse.

Normally, using an AI API needs a secret key, a bit like a password that proves you're allowed in. If I put that key in my website, anyone could copy it and use the AI on my account. So the key never comes to my site. Instead, I set up a special address on Exindel made just for this chat. My site sends only the visitor's question, with the last few messages of the chat so the AI can follow along. Exindel's server holds the key and my fact sheet, does the AI work on its side, and sends back only the answer.

That address isn't a secret: anyone who looks at my site's code can find it. Could they use it too? Yes, in a limited way, and that's fine. Here is what protects it:

- **The key stays hidden.** Whoever calls the address only gets answers from the chat, never the key behind it. The key never leaves Exindel's server.
- **Other websites can't easily borrow it.** Web browsers only let my website, nazmulislam.dev, and its backup copy call that address. Another site can't simply put my chat on its own pages. Someone who writes their own program could still send it questions directly, so this alone isn't enough.
- **It has limits.** Each visitor can ask 6 questions a minute and 100 a day, and the whole chat answers at most 1,000 questions a day. So even if someone uses the address directly, they can't overload it. At worst, the chat stops answering until the next day once the daily total is used up.

**Why it respects privacy.** The conversation only lives in the visitor's open browser page. When they close the page, it's gone. Exindel doesn't store the questions or answers.

**Why it works for everyone.** It works on phones and computers. People who don't use a mouse can open it, use it and close it with the keyboard alone.

## How I built it with AI

I built this with Claude, Anthropic's AI assistant, working like a teammate. I described what I wanted in plain English: where the answers should come from, the safety rules, how it should look, and what the note under the box should say. Claude wrote the code, wrote automatic tests that check the chat follows those rules, and put each change up for my review. It then opened the live site to check that each change worked.

I stayed in charge of the decisions. I tried it myself and asked for changes along the way: show the button on every page, not only the home page; make it float in the corner; keep the name "Ask about Nazmul". I decided what went live.

## The result

The chat is live on every page of this site, and it stays up to date because the fact sheet is updated with every change to the site. Try it with the button in the corner.
