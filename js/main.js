import { canonicalCategory, homeFeed, homeFeedHtml, isUpdate, newsHref, newsPosts } from "./blog.js";
import { initChat } from "./chat.js";
import { initChrome } from "./chrome.js";
import { iconSvg, paintIcons, renderFooterSocial } from "./icons.js";

initChrome();

const status = document.querySelector("[data-status]");
const isWorkPage = document.body.dataset.page === "work";
const isCommunityPage = document.body.dataset.page === "community";

if (isCommunityPage) {
  initVideoClicks("[data-video-grid]");
  initCopyEmail();
} else if (!isWorkPage) {
  redirectWorkHashes();
  loadHomeNews();
  initFeedVideo();
}

loadProfile()
  .then((profile) => {
    if (isWorkPage) renderWorkPage(profile);
    else if (isCommunityPage) renderCommunityPage(profile);
    else {
      renderProfile(profile);
      initChat(profile);
    }
    if (status) status.hidden = true;
  })
  .catch(() => {
    if (status) {
      status.hidden = false;
      status.textContent = "This page could not load data/profile.json. From the site folder, run a local server such as: python3 -m http.server";
    }
  });

function redirectWorkHashes() {
  const hash = location.hash;
  if (hash === "#projects" || hash === "#side-projects" || hash === "#skills") {
    location.replace(`work.html${hash}`);
  }
}

function loadHomeNews() {
  fetch("blog/posts.json", { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error("posts");
      return response.json();
    })
    .then(async (data) => {
      const entries = data.posts || [];
      renderTicker(newsPosts(entries));
      const markdownBySlug = {};
      await Promise.all(entries.map(async (entry) => {
        if (!entry || isUpdate(entry) || !entry.slug || !entry.file) return;
        if (canonicalCategory(entry.category) !== "News") return;
        const response = await fetch(`blog/${entry.file}`, { cache: "no-cache" });
        if (response.ok) markdownBySlug[entry.slug] = await response.text();
      }));
      renderHomeFeed(homeFeed(entries, markdownBySlug));
    })
    .catch(() => {});
}

function renderHomeFeed(items) {
  const section = document.querySelector("[data-home-feed]");
  const root = document.querySelector("[data-home-feed-list]");
  if (!section || !root) return;
  if (!items.length) {
    section.hidden = true;
    root.replaceChildren();
    return;
  }
  section.hidden = false;
  root.innerHTML = homeFeedHtml(items);
}

function initCopyEmail() {
  const button = document.querySelector("[data-copy-email]");
  const source = document.querySelector("[data-copy-source]");
  if (!button || !source) return;
  const label = button.textContent;
  const done = (text) => {
    button.textContent = text;
    setTimeout(() => { button.textContent = label; }, 2000);
  };
  button.addEventListener("click", () => {
    const value = source.textContent.trim();
    const selectIt = () => {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      done("Selected, press Ctrl+C");
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(() => done("Copied"), selectIt);
    } else {
      selectIt();
    }
  });
}

function initFeedVideo() {
  initVideoClicks("[data-home-feed]");
}

function initVideoClicks(selector) {
  const section = document.querySelector(selector);
  if (!section) return;
  section.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[data-video-id]");
    if (!link || !section.contains(link)) return;
    const id = link.dataset.videoId || "";
    if (!/^[\w-]{6,}$/.test(id)) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.className = "feed-embed";
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    frame.title = link.dataset.videoTitle || "YouTube video";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    link.replaceWith(frame);
  });
}

let tickerItems = [];

function renderTicker(items) {
  const ticker = document.querySelector("[data-news]");
  if (!ticker) return;
  tickerItems = items;
  const viewport = ticker.querySelector(".news-viewport");
  const lists = [...ticker.querySelectorAll(".news-list")];
  const primary = lists[0];
  if (!viewport || !primary || !items.length) {
    ticker.hidden = true;
    return;
  }
  ticker.hidden = false;
  primary.replaceChildren();
  for (const item of items) primary.append(newsLink(item, false));
  const overflows = primary.scrollWidth > viewport.clientWidth + 1;
  ticker.classList.toggle("is-static", !overflows);
  for (const list of lists.slice(1)) {
    list.replaceChildren();
    list.setAttribute("aria-hidden", "true");
    if (!overflows) continue;
    for (const node of primary.children) {
      const clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      const link = clone.querySelector("a");
      if (link) link.tabIndex = -1;
      list.append(clone);
    }
  }
}

window.addEventListener("resize", () => {
  if (tickerItems.length) renderTicker(tickerItems);
});

function newsLink(item, hidden) {
  const li = document.createElement("li");
  const link = document.createElement("a");
  const href = newsHref(item);
  link.href = href;
  link.textContent = item.news || item.title;
  if (/^https?:\/\//i.test(href)) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (hidden) {
    li.setAttribute("aria-hidden", "true");
    link.tabIndex = -1;
  }
  li.append(link);
  return li;
}

async function loadProfile() {
  const response = await fetch("data/profile.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("profile");
  return response.json();
}

function renderProfile(profile) {
  const person = profile.person;
  const pageTitle = person.pageTitle || `${person.name} · Portfolio`;
  document.title = pageTitle;
  const description = person.description || "";
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    const node = document.querySelector(selector);
    if (node && description) node.setAttribute("content", description);
  }
  for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
    const node = document.querySelector(selector);
    if (node) node.setAttribute("content", pageTitle);
  }

  setText("[data-name]", person.name);
  setText("[data-given]", person.givenName);
  setText("[data-tagline]", person.tagline || "");
  setText("[data-value]", person.valueStatement || "");
  setText("[data-year]", String(new Date().getFullYear()));
  const eyebrow = document.querySelector("[data-eyebrow]");
  if (eyebrow) {
    const quantum = (profile.research || []).some((item) => /quantum sensors/i.test(item.title));
    eyebrow.textContent = [person.title, person.affiliation, quantum ? "Quantum sensors" : "", person.location].filter(Boolean).join(" · ");
  }

  const emailLink = document.querySelector("[data-email-link]");
  if (emailLink && !isPlaceholder(profile.contact.email)) emailLink.href = `mailto:${profile.contact.email}`;
  const githubLink = document.querySelector("[data-github-link]");
  if (githubLink && !isPlaceholder(profile.contact.github)) githubLink.href = profile.contact.github;
  const linkedinLink = document.querySelector("[data-linkedin-link]");
  if (linkedinLink && !isPlaceholder(profile.contact.linkedin)) linkedinLink.href = profile.contact.linkedin;
  const xLink = document.querySelector("[data-x-link]");
  if (xLink) {
    if (isPlaceholder(profile.contact.x)) xLink.hidden = true;
    else xLink.href = profile.contact.x;
  }
  const scholarLink = document.querySelector("[data-scholar-link]");
  if (scholarLink) {
    if (isPlaceholder(profile.contact.scholar)) scholarLink.hidden = true;
    else scholarLink.href = profile.contact.scholar;
  }
  wireCvRequest(profile.contact.email);
  wireCalendly(profile.contact.calendly);
  renderHeroSocial(profile);

  const portrait = document.querySelector("[data-portrait]");
  if (portrait) {
    portrait.src = person.portrait;
    portrait.alt = person.portraitAlt || person.name;
  }
  const about = document.querySelector("[data-about]");
  if (about) {
    about.replaceChildren();
    for (const paragraph of profile.about.paragraphs) {
      const p = document.createElement("p");
      p.textContent = paragraph;
      about.append(p);
    }
  }

  renderSkills(profile.skills);
  renderInterests(profile.about && profile.about.interests);
  renderEducation(profile.education);
  renderPublications(profile);
  renderPress(profile);
  renderExperience(profile.experience);
  renderCertifications(profile.certifications);
  syncWorkNav(profile);
  renderBeyond(profile.beyond);
  renderCollaborate(profile);
  renderContact(profile);
  renderStructuredData(profile);
  renderFooterSocial(document.querySelector("[data-footer-social]"), profile, { rssHref: "feed.xml" });
  paintIcons(document);
  initReveal();
}

function renderWorkPage(profile) {
  const person = profile.person || {};
  setText("[data-given]", person.givenName);
  setText("[data-year]", String(new Date().getFullYear()));
  renderProjectGroup("[data-projects-section]", "[data-projects]", "[data-nav-projects]", profile.projects);
  renderProjectGroup("[data-side-projects-section]", "[data-side-projects]", "[data-nav-side-projects]", profile.sideProjects);
  renderAgentSkills(profile.agentSkills);
  syncWorkNav(profile);
  renderFooterSocial(document.querySelector("[data-footer-social]"), profile, { rssHref: "feed.xml" });
  paintIcons(document);
  initReveal();
}

function renderCommunityPage(profile) {
  const person = profile.person || {};
  setText("[data-given]", person.givenName);
  setText("[data-year]", String(new Date().getFullYear()));
  renderFooterSocial(document.querySelector("[data-footer-social]"), profile, { rssHref: "feed.xml" });
  paintIcons(document);
  initReveal();
}

function renderSkills(groups) {
  const root = document.querySelector("[data-skills]");
  if (!root) return;
  root.replaceChildren();
  for (const group of groups || []) {
    const wrap = document.createElement("div");
    const name = document.createElement("dt");
    name.textContent = group.group;
    const values = document.createElement("dd");
    values.textContent = group.items.join(", ");
    wrap.append(name, values);
    root.append(wrap);
  }
}

function renderAgentSkills(skills) {
  const items = (skills || []).filter((item) => item && !isPlaceholder(item.name) && !isPlaceholder(item.summary) && !isPlaceholder(item.url));
  const section = document.querySelector("[data-agent-skills-section]");
  const nav = document.querySelector("[data-nav-skills]");
  const root = document.querySelector("[data-agent-skills]");
  if (section) section.hidden = items.length === 0;
  if (nav) nav.hidden = items.length === 0;
  if (!root) return;
  root.replaceChildren();
  for (const skill of items) root.append(agentSkillCard(skill));
}

function agentSkillCard(skill) {
  const card = document.createElement("article");
  card.className = "project-card";
  const body = document.createElement("div");
  body.className = "project-body";
  const title = document.createElement("h3");
  title.textContent = skill.name;
  const summary = document.createElement("p");
  summary.textContent = skill.summary;
  const links = document.createElement("div");
  links.className = "project-links";
  const custom = (skill.links || []).filter((link) => link && !isPlaceholder(link.href) && !isPlaceholder(link.label));
  const items = custom.length ? custom : [{ label: "Open skill", href: skill.url }];
  for (const link of items) links.append(textLink(link.href, link.label, "button button-ghost"));
  body.append(title, summary, links);
  card.append(body);
  return card;
}

function renderInterests(items) {
  const root = document.querySelector("[data-interests]");
  if (!root) return;
  root.replaceChildren();
  for (const item of items || []) {
    if (isPlaceholder(item)) continue;
    const li = document.createElement("li");
    li.textContent = item;
    root.append(li);
  }
}

function renderEducation(items) {
  const root = document.querySelector("[data-education]");
  if (!root) return;
  root.replaceChildren();
  const rows = (items || []).filter((item) => !isPlaceholder(item.degree) || !isPlaceholder(item.school));
  for (const item of rows) {
    const card = document.createElement("article");
    card.className = "job";
    if (!isPlaceholder(item.dates)) {
      const dates = document.createElement("p");
      dates.className = "job-dates";
      dates.textContent = item.dates;
      card.append(dates);
    }
    const body = document.createElement("div");
    body.className = "job-body";
    const mark = document.createElement("span");
    mark.className = "job-mark";
    mark.setAttribute("aria-hidden", "true");
    const degree = document.createElement("h3");
    degree.textContent = item.degree;
    const school = document.createElement("p");
    school.className = "job-org";
    school.textContent = [item.school, item.location].filter((part) => !isPlaceholder(part)).join(" · ");
    body.append(mark, degree, school);
    const facts = [
      !isPlaceholder(item.gpa) ? `CGPA ${item.gpa}` : "",
      !isPlaceholder(item.standing) ? item.standing : "",
      !isPlaceholder(item.advisor) ? `Advisor: ${item.advisor}` : "",
      !isPlaceholder(item.thesis) ? `Thesis: ${item.thesis}` : ""
    ].filter(Boolean);
    if (facts.length) {
      const list = document.createElement("ul");
      list.className = "duties";
      for (const fact of facts) {
        const li = document.createElement("li");
        li.textContent = fact;
        list.append(li);
      }
      body.append(list);
    }
    card.append(body);
    root.append(card);
  }
}

function renderCertifications(items) {
  const professional = document.querySelector("[data-certs-professional]");
  const online = document.querySelector("[data-certs-online]");
  const more = document.querySelector("[data-certs-more]");
  const certs = sortCerts(items || []);
  const pro = certs.filter((item) => item.kind === "professional");
  const web = certs.filter((item) => item.kind !== "professional");
  fillCertList(professional, pro);
  fillCertList(online, web);
  if (more) more.hidden = web.length === 0;
}

function fillCertList(root, items) {
  if (!root) return;
  root.replaceChildren();
  for (const item of items) root.append(certItem(item));
}

function certItem(item) {
  const li = document.createElement("li");
  const line = document.createElement("span");
  line.className = "cert-line";
  line.textContent = certLabel(item);
  li.append(line);
  if (!isPlaceholder(item.date)) {
    const date = document.createElement("span");
    date.className = "cert-date";
    date.textContent = item.date;
    li.append(date);
  }
  return li;
}

function certLabel(item) {
  const issuer = isPlaceholder(item.issuer) ? "" : String(item.issuer).trim();
  const place = isPlaceholder(item.place) ? "" : String(item.place).trim();
  let tail = "";
  if (issuer && place) tail = `${issuer} (${place})`;
  else if (issuer) tail = issuer;
  else if (place) return `${item.title} (${place})`;
  return tail ? `${item.title}, ${tail}` : item.title;
}

const CERT_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

function certStamp(item) {
  const date = String(item.date || "");
  const year = date.match(/\b(19|20)\d{2}\b/);
  if (!year) return 0;
  const month = date.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
  const dayMatch = date.match(/\b(\d{1,2})\b/);
  const day = dayMatch && Number(dayMatch[1]) <= 31 ? Number(dayMatch[1]) : 1;
  return Number(year[0]) * 10000 + (month ? CERT_MONTHS[month[1].toLowerCase()] : 1) * 100 + day;
}

function sortCerts(items) {
  return items
    .filter((item) => item && !isPlaceholder(item.title))
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const kind = (a.item.kind === "professional" ? 0 : 1) - (b.item.kind === "professional" ? 0 : 1);
      if (kind) return kind;
      const stamp = certStamp(b.item) - certStamp(a.item);
      if (stamp) return stamp;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

function renderKeywords(keywords) {
  const root = document.querySelector("[data-keywords]");
  if (!root) return;
  root.replaceChildren();
  for (const word of keywords.filter((item) => !isPlaceholder(item))) {
    const li = document.createElement("li");
    li.textContent = word;
    root.append(li);
  }
  root.hidden = root.childElementCount === 0;
}

function renderPrevious(jobs) {
  const node = document.querySelector("[data-previous]");
  if (!node) return;
  const names = jobs.filter((job) => !job.current && !isPlaceholder(job.org)).map((job) => job.org);
  node.textContent = names.length ? `I previously worked at ${joinNames(names)}.` : "";
  node.hidden = !node.textContent;
}

function joinNames(names) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function renderPublications(profile) {
  const section = document.querySelector("[data-publications-section]");
  const papers = (profile.publications || []).filter((item) => !isPlaceholder(item.title));
  const talks = (profile.talks || []).filter((item) => !isPlaceholder(item.title));
  const paperList = document.querySelector("[data-publications]");
  const talkList = document.querySelector("[data-talks]");
  const talkBlock = document.querySelector("[data-talks-block]");
  const paperBlock = document.querySelector("[data-papers-block]");
  const nav = document.querySelector("[data-nav-publications]");
  if (paperList) {
    paperList.replaceChildren();
    const groups = [
      ["Journal", papers.filter((paper) => paper.type === "journal")],
      ["Conference", papers.filter((paper) => paper.type === "conference")],
      ["Other", papers.filter((paper) => paper.type !== "journal" && paper.type !== "conference")]
    ].filter(([, items]) => items.length);
    const named = profile.person && profile.person.name;
    for (const [label, items] of groups) {
      const block = document.createElement("div");
      block.className = "paper-group";
      if (groups.length > 1) {
        const heading = document.createElement("h3");
        heading.className = "subhead";
        heading.textContent = label;
        block.append(heading);
      }
      const list = document.createElement("ol");
      list.className = "papers";
      for (const paper of items) list.append(entryItem(paper, named));
      block.append(list);
      paperList.append(block);
    }
  }
  if (talkList) {
    talkList.replaceChildren();
    for (const talk of talks) talkList.append(entryItem(talk, profile.person && profile.person.name));
  }
  if (paperBlock) paperBlock.hidden = papers.length === 0;
  if (talkBlock) talkBlock.hidden = talks.length === 0;
  const title = document.querySelector("[data-publications-title]");
  const kicker = document.querySelector("[data-publications-kicker]");
  if (papers.length && talks.length) {
    if (kicker) kicker.textContent = "Publications and talks";
    if (title) title.textContent = "Papers and talks from my public profile.";
  } else if (talks.length) {
    if (kicker) kicker.textContent = "Talks";
    if (title) title.textContent = "Talks from my public profile.";
  }
  const visible = papers.length + talks.length > 0;
  if (section) section.hidden = !visible;
  if (nav) nav.hidden = !visible;
}

function renderPress(profile) {
  const items = (profile.press || []).filter((item) => !isPlaceholder(item.url) && (!isPlaceholder(item.title) || !isPlaceholder(item.headline)));
  const section = document.querySelector("[data-press-section]");
  const root = document.querySelector("[data-press]");
  if (section) section.hidden = items.length === 0;
  if (!root) return;
  root.replaceChildren();
  for (const item of items) root.append(pressCard(item));
}

function pressCard(item) {
  const article = document.createElement("article");
  article.className = "press-card";
  if (!isPlaceholder(item.image)) {
    const media = document.createElement("div");
    media.className = "press-media";
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.imageAlt || item.title || item.headline;
    img.width = item.imageWidth || 1200;
    img.height = item.imageHeight || 800;
    img.loading = "lazy";
    img.decoding = "async";
    media.append(img);
    article.append(media);
  }
  const body = document.createElement("div");
  body.className = "press-body";
  const heading = document.createElement("h3");
  heading.textContent = !isPlaceholder(item.title) ? item.title : item.headline;
  body.append(heading);
  if (!isPlaceholder(item.title) && !isPlaceholder(item.headline)) {
    const original = document.createElement("p");
    original.className = "press-headline";
    original.textContent = item.headline;
    body.append(original);
  }
  const meta = document.createElement("p");
  meta.className = "press-meta";
  meta.textContent = [item.outlet, item.date].filter((part) => !isPlaceholder(part)).join(" · ");
  body.append(meta);
  if (!isPlaceholder(item.quote)) {
    const quote = document.createElement("blockquote");
    quote.className = "press-quote";
    quote.textContent = `“${item.quote}”`;
    body.append(quote);
  }
  if (!isPlaceholder(item.note)) {
    const note = document.createElement("p");
    note.className = "press-note";
    note.textContent = item.note;
    body.append(note);
  }
  const actions = document.createElement("div");
  actions.className = "press-actions";
  const link = document.createElement("a");
  link.className = "button button-ghost";
  link.href = item.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Read article";
  actions.append(link);
  body.append(actions);
  article.append(body);
  return article;
}

function venueMarkup(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\b(DMD\d{4}-\d+|V\d+T\d+A\d+|10\.\d{4,}\/[^\s<]+)/g, '<span class="paper-id">$1</span>');
}

function entryItem(entry, selfName) {
  const item = document.createElement("li");
  const label = entry.title;
  if (!isPlaceholder(entry.url)) {
    const title = document.createElement("a");
    title.href = entry.url;
    title.target = "_blank";
    title.rel = "noopener noreferrer";
    title.textContent = label;
    item.append(title);
  } else {
    const title = document.createElement("span");
    title.textContent = label;
    item.append(title);
  }
  const authors = (entry.authors || []).filter((name) => !isPlaceholder(name));
  if (authors.length) item.append(authorLine(authors, selfName));
  const meta = [entry.venue, entry.event, entry.date || entry.year].filter((part) => !isPlaceholder(part)).join(" · ");
  if (meta) {
    const venue = document.createElement("span");
    venue.className = "venue";
    venue.innerHTML = venueMarkup(meta);
    item.append(venue);
  }
  return item;
}

function authorLine(authors, selfName) {
  const line = document.createElement("p");
  line.className = "authors";
  authors.forEach((name, index) => {
    if (index) line.append(document.createTextNode(", "));
    if (selfName && name.trim() === selfName.trim()) {
      const mark = document.createElement("strong");
      mark.className = "self";
      mark.textContent = name;
      line.append(mark);
    } else {
      line.append(document.createTextNode(name));
    }
  });
  return line;
}

function renderExperience(jobs) {
  const root = document.querySelector("[data-experience]");
  if (!root) return;
  root.replaceChildren();
  for (const job of jobs) {
    const item = document.createElement("article");
    item.className = "job";
    if (!isPlaceholder(job.dates)) {
      const dates = document.createElement("p");
      dates.className = "job-dates";
      dates.textContent = job.dates;
      item.append(dates);
    }
    const body = document.createElement("div");
    body.className = "job-body";
    const mark = document.createElement("span");
    mark.className = "job-mark";
    mark.setAttribute("aria-hidden", "true");
    const role = document.createElement("h3");
    role.textContent = job.role;
    const org = document.createElement("p");
    org.className = "job-org";
    org.textContent = [job.org, job.location].filter((part) => !isPlaceholder(part)).join(" · ");
    body.append(mark, role, org);
    const duties = (job.duties || []).filter((duty) => !isPlaceholder(duty));
    if (duties.length) {
      const list = document.createElement("ul");
      list.className = "duties";
      for (const duty of duties) {
        const li = document.createElement("li");
        li.textContent = duty;
        list.append(li);
      }
      body.append(list);
    }
    item.append(body);
    root.append(item);
  }
}

function renderProjectGroup(sectionSelector, gridSelector, navSelector, projects) {
  const items = (projects || []).filter((item) => item.available && !isPlaceholder(item.summary));
  const section = document.querySelector(sectionSelector);
  const nav = document.querySelector(navSelector);
  const grid = document.querySelector(gridSelector);
  if (section) section.hidden = items.length === 0;
  if (nav) nav.hidden = items.length === 0;
  if (!grid) return;
  grid.replaceChildren();
  for (const project of items) grid.append(projectCard(project));
}

function syncWorkNav(profile) {
  const link = document.querySelector("[data-nav-work]");
  if (!link) return;
  const projects = (profile.projects || []).filter((item) => item.available && !isPlaceholder(item.summary));
  const sideProjects = (profile.sideProjects || []).filter((item) => item.available && !isPlaceholder(item.summary));
  const skills = (profile.agentSkills || []).filter((item) => item && !isPlaceholder(item.name) && !isPlaceholder(item.summary) && !isPlaceholder(item.url));
  link.hidden = projects.length + sideProjects.length + skills.length === 0;
}

function projectCard(project) {
  const card = document.createElement("article");
  card.className = "project-card";
  if (!isPlaceholder(project.image)) {
    const media = document.createElement("div");
    media.className = "project-media";
    const img = document.createElement("img");
    img.src = project.image;
    if (project.imageSrcset) {
      img.srcset = project.imageSrcset;
      img.sizes = "(max-width: 860px) 100vw, 520px";
    }
    img.alt = project.imageAlt || prettyName(project.name);
    img.width = project.imageWidth || 1200;
    img.height = project.imageHeight || 750;
    img.loading = "lazy";
    img.decoding = "async";
    media.append(img);
    card.append(media);
  }
  const body = document.createElement("div");
  body.className = "project-body";
  const top = document.createElement("div");
  top.className = "project-top";
  if (!isPlaceholder(project.language)) {
    const lang = document.createElement("span");
    lang.className = "pill";
    lang.textContent = project.language;
    top.append(lang);
  }
  const title = document.createElement("h3");
  title.textContent = prettyName(project.name);
  const summary = document.createElement("p");
  summary.textContent = project.summary;
  const links = document.createElement("div");
  links.className = "project-links";
  const custom = (project.links || []).filter((link) => link && !isPlaceholder(link.href) && !isPlaceholder(link.label));
  if (custom.length) {
    for (const link of custom) links.append(textLink(link.href, link.label, "button button-ghost"));
  } else {
    if (!isPlaceholder(project.demo)) links.append(textLink(project.demo, "Live demo", "button button-primary"));
    if (!isPlaceholder(project.url)) links.append(textLink(project.url, "Code", "button button-ghost"));
  }
  body.append(top, title, summary, links);
  card.append(body);
  return card;
}

function renderBeyond(beyond) {
  const section = document.querySelector("[data-beyond-section]");
  const nav = document.querySelector("[data-nav-beyond]");
  const data = beyond || {};
  const intro = String(data.intro || "").trim();
  const hometown = String(data.hometown || "").trim();
  const hobbies = (data.hobbies || []).filter((item) => !isPlaceholder(item));
  const gallery = (data.gallery || []).filter((item) => item && !isPlaceholder(item.src));
  const visible = Boolean(intro || hometown || hobbies.length || gallery.length);
  if (section) section.hidden = !visible;
  if (nav) nav.hidden = !visible;
  if (!visible) return;
  const copy = document.querySelector("[data-beyond-copy]");
  if (copy) {
    copy.replaceChildren();
    if (intro) {
      const p = document.createElement("p");
      p.textContent = intro;
      copy.append(p);
    }
    if (hometown) {
      const p = document.createElement("p");
      p.textContent = hometown;
      copy.append(p);
    }
  }
  const hobbyList = document.querySelector("[data-hobbies]");
  if (hobbyList) {
    hobbyList.replaceChildren();
    for (const hobby of hobbies) {
      const li = document.createElement("li");
      li.textContent = hobby;
      hobbyList.append(li);
    }
    hobbyList.hidden = hobbies.length === 0;
  }
  const grid = document.querySelector("[data-gallery]");
  if (grid) {
    grid.replaceChildren();
    for (const photo of gallery) {
      const figure = document.createElement("figure");
      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.alt || "";
      img.loading = "lazy";
      img.decoding = "async";
      figure.append(img);
      grid.append(figure);
    }
  }
}

function renderCollaborate(profile) {
  const copy = document.querySelector("[data-collab-copy]");
  const title = document.querySelector("[data-collab-title]");
  const block = profile.collaborate || {};
  if (title && !isPlaceholder(block.title)) title.textContent = block.title;
  if (copy) {
    copy.replaceChildren();
    for (const paragraph of block.paragraphs || []) {
      if (isPlaceholder(paragraph)) continue;
      const p = document.createElement("p");
      p.textContent = paragraph;
      copy.append(p);
    }
  }
}

function renderContact(profile) {
  const root = document.querySelector("[data-contact]");
  if (!root) return;
  const c = profile.contact;
  root.replaceChildren();

  if (!isPlaceholder(c.email)) root.append(contactLink("Email", c.email, `mailto:${c.email}`, "email"));
  if (!isPlaceholder(c.linkedin)) root.append(contactLink("LinkedIn", c.linkedinLabel || c.linkedin, c.linkedin, "linkedin"));
  if (!isPlaceholder(c.github)) root.append(contactLink("GitHub", c.githubLabel || c.github, c.github, "github"));
  if (!isPlaceholder(c.x)) root.append(contactLink("X", c.xLabel || c.x, c.x, "x"));
  if (!isPlaceholder(c.scholar)) root.append(contactLink("Google Scholar", c.scholarLabel || "Google Scholar profile", c.scholar, "scholar"));
}

function wireCalendly(url) {
  const links = document.querySelectorAll("[data-calendly]");
  if (isPlaceholder(url)) {
    links.forEach((link) => { link.hidden = true; });
    return;
  }
  links.forEach((link) => {
    link.hidden = false;
    link.href = url;
  });
}

function wireCvRequest(email) {
  const links = document.querySelectorAll("[data-cv-request]");
  if (isPlaceholder(email)) {
    links.forEach((link) => {
      const note = link.closest(".cv-request");
      if (note) note.hidden = true;
    });
    return;
  }
  const href = `mailto:${email}?subject=${encodeURIComponent("CV request")}`;
  links.forEach((link) => {
    const note = link.closest(".cv-request");
    if (note) note.hidden = false;
    link.href = href;
  });
}

function renderStructuredData(profile) {
  const node = document.querySelector("#person-ld");
  if (!node) return;
  const person = profile.person;
  const sameAs = [profile.contact.github, profile.contact.linkedin, profile.contact.x, profile.contact.scholar].filter((url) => !isPlaceholder(url));
  const alumniOf = (profile.education || [])
    .filter((item) => /brac|cuet/i.test(item.school || ""))
    .map((item) => ({
      "@type": "CollegeOrUniversity",
      name: String(item.school).replace(/\s*\([^)]*\)\s*$/, "")
    }));
  node.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.title,
    description: person.description,
    affiliation: { "@type": "Organization", name: person.affiliation },
    alumniOf,
    knowsAbout: (profile.research || []).map((item) => item.title).filter((title) => !isPlaceholder(title)),
    address: { "@type": "Place", name: person.location },
    email: profile.contact.email ? `mailto:${profile.contact.email}` : undefined,
    url: "https://nazmulislam-lab.github.io/",
    image: person.portrait ? `https://nazmulislam-lab.github.io/${person.portrait}` : undefined,
    sameAs
  });
}

function renderHeroSocial(profile) {
  const root = document.querySelector("[data-hero-social]");
  if (!root) return;
  const c = profile.contact || {};
  const handle = c.xLabel || "@nzml087";
  const items = [
    ["linkedin", "LinkedIn", c.linkedin],
    ["scholar", "Google Scholar", c.scholar],
    ["github", "GitHub", c.github],
    ["x", `X (${handle})`, c.x]
  ];
  root.replaceChildren();
  for (const [icon, label, href] of items) {
    if (isPlaceholder(href)) continue;
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = label;
    link.setAttribute("aria-label", label);
    const glyph = iconSvg(icon);
    if (glyph) link.append(glyph);
    root.append(link);
  }
}

function prettyName(name) {
  return String(name || "")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function initReveal() {
  const nodes = [...document.querySelectorAll(".reveal")].filter((node) => !node.hidden);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach((node) => node.classList.add("is-in"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  nodes.forEach((node) => observer.observe(node));
}

function isPlaceholder(value) {
  const text = String(value || "").trim();
  return !text || /\bTODO\b/i.test(text);
}

function contactLink(label, value, href, iconName) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = href;
  if (!href.startsWith("mailto:") && !href.startsWith("assets/")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (href.startsWith("assets/")) link.setAttribute("download", "");
  const glyph = iconSvg(iconName);
  if (glyph) link.append(glyph);
  const labelText = document.createElement("span");
  labelText.className = "contact-label";
  labelText.textContent = label;
  const text = document.createElement("span");
  text.className = "contact-value";
  text.textContent = value;
  link.append(labelText, text);
  item.append(link);
  return item;
}

function textLink(href, label, className, iconName) {
  const link = document.createElement("a");
  link.href = href;
  if (className) link.className = className;
  if (!href.startsWith("mailto:") && !href.startsWith("#") && !href.startsWith("assets/")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (className && className.includes("button") && href.startsWith("assets/")) link.setAttribute("download", "");
  if (iconName === "x") {
    link.title = "X (@nzml087)";
    link.setAttribute("aria-label", "X (@nzml087)");
  }
  const glyph = iconSvg(iconName);
  if (glyph) link.append(glyph);
  const span = document.createElement("span");
  span.textContent = label;
  link.append(span);
  return link;
}

function setText(selector, value) {
  const node = document.querySelector(selector);
  if (node && value != null) node.textContent = value;
}

