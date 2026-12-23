# How I built the Ask about Nazmul chat

Anyone reading this site, from a recruiter to a student, may want one quick answer: what I research, what I did at Medtronic, or what I've published. The answers were all here, but spread across five pages. I wanted people to be able to ask and get the answer in a few seconds.

## What I built

Every page now has a floating **Ask about Nazmul** button in the corner. It opens a small chat with three starter questions, such as "What has he published?". You can also type your own question.

The answers come from my own [Exindel LLM API](https://exindel.com/llm-api/), the free API I run as part of Exindel, my lab for AI and Physical AI. The site sends the question to a chat endpoint on Exindel, and the reply streams back word by word.

A few choices kept it simple and safe:

- **No key in the site.** The site is static, so anything in it is public. The endpoint needs no API key, and limits on Exindel's side keep it fair: 6 questions a minute and 100 a day for each visitor, and 1,000 a day in total.
- **One file of facts.** The server reads `profile.txt` from this site about once an hour. It's a plain-text summary of my jobs, papers, education and skills. When I add a paper to the site, I update that file in the same change, so the chat learns it within the hour.
- **Nothing stored.** The chat keeps the conversation in the page only. A note under the box says that AI answers can be wrong and that they run on Exindel's server and aren't stored.
- **Works for everyone.** It works on phones and by keyboard. Escape closes it, and replies are shown as plain text.

## How I built it with AI

I built it with Claude. I described what I wanted: the endpoint, the rules (no keys, a fake reply when I test on my own computer, and a limit of 500 characters a question) and how it should look. Claude wrote the chat code and the tests, opened the pull requests and checked each change on the live site. I tried it myself and asked for changes along the way, like showing the button on every page, making it float and keeping the name "Ask about Nazmul".

## The result

The chat is live on every page of this site. Try it with the button in the corner.
