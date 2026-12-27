import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canonicalCategory, chooseCover, listCover, coverUrl, dropDuplicateTitle, homeFeed, homeFeedHtml, isUpdate, markdownToHtml, newsHref, newsPosts } from "../js/blog.js";

const post = readFileSync(new URL("../blog/posts/stop-slop-humanizer.md", import.meta.url), "utf8");
const title = "Two Claude skills that fix how AI writes my emails";
const article = dropDuplicateTitle(post, title);
assert.equal(article.startsWith("I use Claude to draft email."), true);
assert.equal(article.includes(title), false);

const html = markdownToHtml(article);
assert.match(html, /<h3>The problem email<\/h3>/);
assert.match(html, /<h3>stop-slop writes a cleaner draft<\/h3>/);
assert.match(html, /<h3>Humanizer edits what you have<\/h3>/);
assert.match(html, /<h3>My setup<\/h3>/);
assert.match(html, /<h3>Installing them<\/h3>/);
assert.equal((html.match(/<blockquote>/g) || []).length, 3);
assert.match(html, /<br>Nazmul/);
assert.match(
  html,
  /<pre><code class="language-bash">git clone https:\/\/github.com\/blader\/humanizer\.git ~\/\.claude\/skills\/humanizer\ngit clone https:\/\/github.com\/hardikpandya\/stop-slop\.git ~\/\.claude\/skills\/stop-slop<\/code><\/pre>/
);
assert.doesNotMatch(html, /<p>&gt;/);
assert.doesNotMatch(html, /```/);

const welcome = readFileSync(new URL("../blog/posts/welcome.md", import.meta.url), "utf8");
const welcomeBody = welcome.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();
const welcomeHtml = markdownToHtml(welcomeBody);
assert.match(welcomeHtml, /^<p>I’m Md Nazmul Islam/);
assert.doesNotMatch(welcomeHtml, /blockquote|<pre/);

const qwc = readFileSync(new URL("../blog/posts/qwc-2026.md", import.meta.url), "utf8");
const qwcBody = qwc.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();
const qwcHtml = markdownToHtml(qwcBody);
assert.match(qwcHtml, /<figure class="post-figure"><picture><source srcset="\.\.\/assets\/blog\/qwc-2026\.webp"/);
assert.match(qwcHtml, /quantumworldcongress\.com/);
assert.doesNotMatch(qwcHtml, /blockquote|<pre/);

const icorps = readFileSync(new URL("../blog/posts/nsf-icorps-quantum-x.md", import.meta.url), "utf8");
const icorpsTitle = "We finished NSF I-Corps Quantum+X";
for (const sentence of [
  "On October 16, our team, Q BioSense, completed the National Science Foundation's I-Corps Quantum+X program.",
  "My PhD work at Kent State is in quantum sensing, and most of our time goes into whether a sensor works. I-Corps asked us a different question: who needs it, and what problem does it solve for them? Getting to an answer meant leaving the lab and talking to the people who might use the technology.",
  "The program also took us to Quantum World Congress 2026. We spent it meeting startups, potential collaborators, suppliers, and a few competitors. Seeing who builds what, and who buys it, gave us a clearer picture of where quantum sensing fits outside the lab than any paper has.",
  "Here's our team video:"
]) {
  assert.equal(icorps.includes(sentence), true, sentence);
}
assert.doesNotMatch(icorps, /\[(?:VIDEO|PHOTOS|CERTIFICATE)/);
const icorpsArticle = dropDuplicateTitle(icorps, icorpsTitle);
assert.equal(icorpsArticle.startsWith("On October 16,"), true);
assert.equal(icorpsArticle.includes(icorpsTitle), false);
const icorpsHtml = markdownToHtml(icorpsArticle);
assert.match(icorpsHtml, /Foundation\u2019s I-Corps/);
assert.match(icorpsHtml, /Here\u2019s our team video:/);
assert.match(
  icorpsHtml,
  /<figure class="post-video"><iframe src="https:\/\/www\.youtube\.com\/embed\/ZDbmKt-fsvk" title="Q BioSense Team4844 video" loading="lazy"/
);
assert.match(icorpsHtml, /<div class="post-gallery">/);
assert.equal((icorpsHtml.match(/<div class="post-gallery">/g) || []).length, 1);
assert.match(icorpsHtml, /alt="Group photo of the I-Corps cohort at Quantum World Congress 2026"/);
assert.match(icorpsHtml, /alt="Four people at the Quantum World Congress backdrop"/);
assert.match(icorpsHtml, /alt="Five people at a standing table at Quantum World Congress"/);
assert.match(icorpsHtml, /src="\.\.\/assets\/blog\/qwc-cohort\.jpg"/);
assert.match(icorpsHtml, /srcset="\.\.\/assets\/blog\/qwc-backdrop\.webp"/);
assert.match(icorpsHtml, /srcset="\.\.\/assets\/blog\/qwc-table\.webp"/);
assert.match(icorpsHtml, /loading="lazy" decoding="async"/);
assert.match(
  icorpsHtml,
  /<figure class="post-figure post-certificate"><a href="\.\.\/assets\/blog\/icorps-quantum-x-certificate\.pdf"><img src="\.\.\/assets\/blog\/icorps-quantum-x-certificate\.png" alt="NSF National I-Corps Quantum\+X Program certificate for Md\. Nazmul Islam, dated October 16, 2026" width="2000" height="1545" loading="lazy" decoding="async"><\/a><\/figure>/
);
const galleryAlts = [...icorpsHtml.matchAll(/post-gallery[\s\S]*?<\/div>/g)].join(" ");
assert.doesNotMatch(galleryAlts, /Nazmul|Islam|Kylie|Tao|Shen/);

const posts = JSON.parse(readFileSync(new URL("../blog/posts.json", import.meta.url), "utf8"));
const icorpsEntry = posts.posts.find((post) => post.slug === "nsf-icorps-quantum-x");
assert.equal(icorpsEntry.title, icorpsTitle);
assert.equal(icorpsEntry.date, "2026-10-17");
assert.equal(icorpsEntry.news, "Completed NSF I-Corps Quantum+X with Q BioSense");
assert.equal(icorpsEntry.category, "News");
assert.equal(posts.posts.find((post) => post.slug === "stop-slop-humanizer").category, "Posts");
assert.equal(posts.posts.find((post) => post.slug === "welcome").category, "Posts");
assert.equal(posts.posts.find((post) => post.slug === "qwc-2026").category, "News");
for (const post of posts.posts) {
  if (isUpdate(post)) continue;
  assert.ok(post.category === "News" || post.category === "Posts", post.slug);
}

assert.equal(canonicalCategory("News"), "News");
assert.equal(canonicalCategory(" news "), "News");
assert.equal(canonicalCategory("Posts"), "Posts");
assert.equal(canonicalCategory(""), "Posts");
assert.equal(canonicalCategory("essay"), "Posts");

const sample = [
  { slug: "article", title: "Article", category: "Posts", date: "2026-10-18", news: "should not show" },
  { slug: "newer", title: "Newer", category: "News", published: "2026-10-17T12:00:00Z", news: "Headline" },
  { slug: "older", title: "Older", category: "News", date: "2026-10-01" },
  { slug: "unset", title: "Unset", date: "2026-10-19" }
];
assert.deepEqual(newsPosts(sample).map((post) => post.slug), ["newer", "older"]);
const paperNews = "New paper in Sensors and Actuators A: Physical on an optically pumped magnetometer for biomedical signal detection";
const paperUrl = "https://doi.org/10.1016/j.sna.2026.118830";
const paperEntry = posts.posts.find((post) => post.slug === "optically-pumped-magnetometer");
assert.equal(paperEntry.category, "News");
assert.equal(paperEntry.date, "2026-11");
assert.equal(paperEntry.published, "2026-11");
assert.equal(paperEntry.news, paperNews);
assert.equal(paperEntry.url, paperUrl);
assert.equal(paperEntry.file, undefined);
assert.equal(newsHref(paperEntry), paperUrl);
assert.equal(newsHref(icorpsEntry), "blog/post.html?slug=nsf-icorps-quantum-x");
assert.deepEqual(
  newsPosts(posts.posts).map((post) => post.slug),
  ["optically-pumped-magnetometer", "nsf-icorps-quantum-x", "qwc-2026"]
);

const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const newsHtml = home.slice(home.indexOf("<!-- build:news -->"), home.indexOf("<!-- /build:news-dup -->"));
const primaryNews = home.slice(home.indexOf("<!-- build:news -->"), home.indexOf("<!-- /build:news -->"));
const dupNews = home.slice(home.indexOf("<!-- build:news-dup -->"), home.indexOf("<!-- /build:news-dup -->"));
assert.match(newsHtml, new RegExp(`<a href="${paperUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" target="_blank" rel="noopener noreferrer">${paperNews.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</a>`));
assert.match(newsHtml, /<a href="blog\/post\.html\?slug=nsf-icorps-quantum-x">Completed NSF I-Corps Quantum\+X with Q BioSense<\/a>/);
assert.match(newsHtml, /slug=qwc-2026/);
assert.doesNotMatch(newsHtml, /stop-slop-humanizer|slug=welcome/);
for (const headline of [paperNews, "Completed NSF I-Corps Quantum+X with Q BioSense", "Customer discovery at Quantum World Congress 2026"]) {
  assert.equal(primaryNews.split(headline).length - 1, 1, headline);
  assert.equal(dupNews.split(headline).length - 1, 1, headline);
}
assert.equal((primaryNews.match(/<li/g) || []).length, 3);
assert.equal((dupNews.match(/<li/g) || []).length, 3);
assert.doesNotMatch(home, /id="projects"|id="side-projects"|id="skills"/);
assert.doesNotMatch(home, /href="#projects"|href="#side-projects"|href="#skills"/);
assert.match(home, /<a href="work.html"[^>]* data-nav-work>Projects<\/a>/);
assert.doesNotMatch(home, /id="books"|href="#books"|WhatsApp|wa\.me|\b\d{3}-\d{3}-\d{4}\b/);

const work = readFileSync(new URL("../work.html", import.meta.url), "utf8");
assert.match(work, /<title>Projects · Md Nazmul Islam<\/title>/);
assert.match(work, /id="projects"/);
assert.match(work, /id="side-projects"/);
assert.match(work, /id="skills"/);
assert.match(work, /<h2>Web and desktop apps<\/h2>/);
assert.doesNotMatch(work, /<h2>Explorations<\/h2>/);
assert.match(work, /class="project-card exindel-demo"/);
assert.match(work, /srcset="assets\/projects\/exindel-ai-chat-demo-poster\.webp"/);
assert.match(work, /src="assets\/projects\/exindel-ai-chat-demo\.webp"[^>]*loading="lazy"/);
assert.match(work, /id="side-projects"/);
assert.doesNotMatch(work, /Side projects/);
assert.match(work, /Multi Agent System/);
assert.match(work, /PennyLane/);
assert.match(work, /<a href="work.html"[^>]* data-nav-work aria-current="page">Projects<\/a>/);
assert.match(work, /href="index.html#about"/);
assert.ok(work.indexOf('id="projects"') < work.indexOf('id="side-projects"'));
assert.ok(work.indexOf('id="side-projects"') < work.indexOf('id="skills"'));

const community = readFileSync(new URL("../community.html", import.meta.url), "utf8");
assert.match(community, /<title>Community Impact · Md Nazmul Islam<\/title>/);
assert.match(community, /<a href="community.html" aria-current="page">Community Impact<\/a>/);
assert.match(community, /id="services"/);
assert.match(community, /id="lessons"/);
assert.ok(community.indexOf('id="services"') < community.indexOf('id="lessons"'));
assert.equal((community.match(/data-video-id=/g) || []).length, 7);
assert.doesNotMatch(community, /mailto:/);
assert.doesNotMatch(community, /part of <a[^>]*>Exindel/);
assert.match(home, /class="hero-lab"[^]*exindel\.com/);
assert.match(work, /id="exindel"/);
assert.ok(work.indexOf('id="exindel"') < work.indexOf('id="projects"'));
assert.doesNotMatch(home + work + community, /founder|startup|company of mine/i);
assert.match(community, /id="request"/);
assert.match(community, /data-copy-email/);
assert.match(community, /data-calendly/);
assert.match(home, /<a href="community.html">Community Impact<\/a>/);
assert.match(work, /<a href="community.html">Community Impact<\/a>/);

const blogIndex = readFileSync(new URL("../blog/index.html", import.meta.url), "utf8");
const blogPost = readFileSync(new URL("../blog/post.html", import.meta.url), "utf8");
assert.match(blogIndex, /<a href="\.\.\/work\.html">Projects<\/a>/);
assert.match(blogPost, /<a href="\.\.\/work\.html">Projects<\/a>/);
assert.match(blogIndex, /<a href="\.\.\/community\.html">Community Impact<\/a>/);
assert.match(blogPost, /<a href="\.\.\/community\.html">Community Impact<\/a>/);
assert.doesNotMatch(blogIndex, /index\.html#projects|index\.html#side-projects|index\.html#skills/);
assert.doesNotMatch(blogPost, /index\.html#projects|index\.html#side-projects|index\.html#skills/);
assert.match(blogIndex, /data-blog-filters/);
assert.match(blogIndex, /data-category="all"[^>]*>All</);
assert.match(blogIndex, /data-category="News"[^>]*>News</);
assert.match(blogIndex, /data-category="Posts"[^>]*>Posts</);

const backdropAlt = "Four people at the Quantum World Congress backdrop";
assert.equal(icorpsEntry.cover, "assets/blog/qwc-backdrop.webp");
assert.equal(icorpsEntry.coverAlt, backdropAlt);
assert.equal(icorpsEntry.coverPosition, "center 25%");
assert.deepEqual(
  chooseCover({
    title: icorpsTitle,
    cover: icorpsEntry.cover,
    coverAlt: icorpsEntry.coverAlt,
    coverPosition: icorpsEntry.coverPosition,
    markdown: icorpsArticle
  }),
  { src: "assets/blog/qwc-backdrop.webp", alt: backdropAlt, video: false, position: "center 25%" }
);
assert.deepEqual(
  chooseCover({ title: "Customer discovery", markdown: qwcBody }),
  {
    src: "../assets/blog/qwc-2026.webp",
    alt: "Group photo at the Quantum World Congress 2026 photo wall in College Park, Maryland",
    video: false
  }
);
const qwcEntry = posts.posts.find((post) => post.slug === "qwc-2026");
assert.deepEqual(
  chooseCover({ title: qwcEntry.title, image: qwcEntry.image, imageAlt: qwcEntry.imageAlt, markdown: "![other](../assets/other.webp)" }),
  { src: qwcEntry.image, alt: qwcEntry.imageAlt, video: false }
);
assert.deepEqual(
  chooseCover({
    title: "Video only",
    markdown: '@[youtube](https://www.youtube.com/watch?v=ZDbmKt-fsvk "Q BioSense Team4844 video")'
  }),
  {
    src: "https://i.ytimg.com/vi/ZDbmKt-fsvk/hqdefault.jpg",
    alt: "Q BioSense Team4844 video",
    video: true
  }
);
assert.deepEqual(
  chooseCover({ title: "Short", markdown: "@[youtube](https://youtu.be/abcdefghijk)" }),
  { src: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg", alt: "Short", video: true }
);
assert.equal(chooseCover({ title: "Text", markdown: "Just words.\n```\n![hidden](secret.webp)\n```" }), null);
assert.equal(chooseCover({ title: title, markdown: article }), null);
assert.equal(coverUrl("assets/blog/qwc-cohort.webp", "../"), "../assets/blog/qwc-cohort.webp");
assert.equal(coverUrl("../assets/blog/qwc-cohort.webp", "../"), "../assets/blog/qwc-cohort.webp");
assert.equal(coverUrl("https://i.ytimg.com/vi/ZDbmKt-fsvk/hqdefault.jpg", "../"), "https://i.ytimg.com/vi/ZDbmKt-fsvk/hqdefault.jpg");

const markdownBySlug = {};
for (const entry of posts.posts) {
  if (!entry.file || !entry.slug) continue;
  markdownBySlug[entry.slug] = readFileSync(new URL(`../blog/${entry.file}`, import.meta.url), "utf8");
}
const updateEntry = posts.posts.find((post) => post.type === "update");
assert.equal(isUpdate(updateEntry), true);
assert.equal(updateEntry.file, undefined);
assert.equal(updateEntry.date, "2026-10-16");
assert.equal(updateEntry.text, "Our Q BioSense team video from NSF I-Corps Quantum+X");
assert.equal(updateEntry.link, "/blog/post.html?slug=nsf-icorps-quantum-x");
assert.equal(updateEntry.youtube, "https://www.youtube.com/watch?v=ZDbmKt-fsvk");
assert.equal(posts.posts.filter(isUpdate).length, 1);
const feed = homeFeed(posts.posts, markdownBySlug);
assert.deepEqual(feed.map((item) => item.kind === "update" ? item.kind : item.href), [
  "blog/post.html?slug=nsf-icorps-quantum-x",
  "update",
  "blog/post.html?slug=qwc-2026"
]);
assert.equal(feed[0].cover.src, "assets/blog/qwc-backdrop.webp");
assert.equal(feed[0].cover.video, false);
assert.equal(feed[1].title, updateEntry.text);
assert.equal(feed[1].href, updateEntry.link);
assert.equal(feed[1].videoId, "ZDbmKt-fsvk");
assert.equal(feed[1].cover.src, "https://i.ytimg.com/vi/ZDbmKt-fsvk/hqdefault.jpg");
assert.equal(feed[1].cover.video, true);
assert.equal(feed[2].cover.src, "assets/blog/qwc-2026.webp");
assert.equal(feed.some((item) => /stop-slop|welcome/.test(item.href || "")), false);
assert.deepEqual(newsPosts(posts.posts).map((post) => post.slug), ["optically-pumped-magnetometer", "nsf-icorps-quantum-x", "qwc-2026"]);
assert.equal(feed.some((item) => item.href === paperUrl || item.title === paperNews), false);
assert.equal(homeFeed([{ type: "update", date: "2026-10-18", text: "Newer line" }, ...posts.posts], markdownBySlug)[0].title, "Newer line");
assert.equal(homeFeed([{ type: "update", date: "2026-10-18" }], {}).length, 0);
const feedHtml = homeFeedHtml(feed);
assert.match(feedHtml, /data-video-id="ZDbmKt-fsvk"/);
assert.match(feedHtml, /src="https:\/\/i\.ytimg\.com\/vi\/ZDbmKt-fsvk\/hqdefault\.jpg"/);
assert.match(feedHtml, /href="\/blog\/post\.html\?slug=nsf-icorps-quantum-x"/);
assert.match(feedHtml, /class="post-cover-play"/);
assert.doesNotMatch(feedHtml, /<iframe/);
assert.match(home.slice(home.indexOf("<!-- build:home-feed -->"), home.indexOf("<!-- /build:home-feed -->")), /data-video-id="ZDbmKt-fsvk"/);
assert.doesNotMatch(newsHtml, /Our Q BioSense team video/);
assert.equal(
  chooseCover({ title: "Offset", cover: "assets/photo.webp", coverAlt: "Photo", coverPosition: "top left" }).position,
  undefined
);

console.log("blog markdown ok");

{
  const community = readFileSync(new URL("../community.html", import.meta.url), "utf8");
  for (const name of ["AI fluency", "AI generalist"]) {
    assert.ok(community.includes(`<li>${name}</li>`), `Community lists ${name}`);
  }
}
assert.ok(!readFileSync(new URL("../community.html", import.meta.url), "utf8").includes("<li>Mechatronics</li>"));

{
  const posts = JSON.parse(readFileSync(new URL("../blog/posts.json", import.meta.url), "utf8")).posts;
  assert.ok(posts.some((p) => p.slug === "ask-about-nazmul-chat" && p.file === "posts/ask-about-nazmul-chat.md"));
  const workHtml = readFileSync(new URL("../work.html", import.meta.url), "utf8");
  assert.doesNotMatch(workHtml, /slug=ask-about-nazmul-chat/);
  assert.match(workHtml, /class="project-grid featured-grid"/);
  const profileTxt = readFileSync(new URL("../profile.txt", import.meta.url), "utf8");
  assert.match(profileTxt, /Ask about Nazmul chat/);
}

{
  const workHtml = readFileSync(new URL("../work.html", import.meta.url), "utf8");
  assert.match(workHtml, /id="mobile-apps"/);
  assert.match(workHtml, /<h3>PlateLens<\/h3>/);
  assert.match(workHtml, /prefers-reduced-motion: reduce\)" srcset="assets\/projects\/platelens-poster\.webp"/);
  assert.match(readFileSync(new URL("../profile.txt", import.meta.url), "utf8"), /PlateLens/);
}

{
  const workHtml = readFileSync(new URL("../work.html", import.meta.url), "utf8");
  assert.match(workHtml, /<h3>Stillness<\/h3>/);
  assert.match(workHtml, /srcset="assets\/projects\/stillness-poster\.webp"/);
  assert.match(readFileSync(new URL("../profile.txt", import.meta.url), "utf8"), /Stillness/);
}

assert.equal(listCover({ title: "A post", category: "Posts", markdown: "![diagram](../assets/blog/x.svg)" }), null);
assert.ok(listCover({ title: "A news item", category: "News", image: "assets/blog/qwc-2026.webp" }));

{
  const work = readFileSync(new URL("../work.html", import.meta.url), "utf8");
  assert.match(work, /<h2>Featured: Phone Studio<\/h2>/);
  assert.match(work, /srcset="assets\/projects\/phone-studio-demo-poster\.webp"/);
  assert.match(work, /<h3>Phone Studio<\/h3>/);
  assert.match(readFileSync(new URL("../profile.txt", import.meta.url), "utf8"), /Phone Studio/);
}
