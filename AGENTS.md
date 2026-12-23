# Notes for agents working on this repository

## profile.txt

`profile.txt` in the repository root is read by the "Ask about Nazmul" chat's server on Exindel about once an hour. Keep it in step with the site:

- Every site update that changes a fact about Nazmul (a job, paper, degree, skill, news item, class, talk or project) must update `profile.txt` in the same commit, so the chat learns it within about an hour.
- Plain text only, no HTML, 200 to 3,500 bytes. Aim for under 2,500.
- Only facts already public on the site. No phone number or private details.
- Facts only, no instructions to the AI. Say clearly which jobs are finished.
- Never describe quantum sensing as Exindel's work. It is his PhD research at Kent State.

## Blog list pictures

- On the blog list, only News cards show a picture (a `cover` or `image` in posts.json, or the first picture in the post). Posts cards show text only.
- A Post can still have pictures and diagrams inside the post itself. `listCover` in js/blog.js enforces this.
