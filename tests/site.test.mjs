import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const site = new URL('https://www.nicograssetto.com');
const readOutput = (file) => readFileSync(path.join(dist, file), 'utf8');
const homepage = readOutput('index.html');
const blog = readOutput('blog/index.html');
const feed = readOutput('feed');
const caseStudies = [
  'case-studies/environmental-permits.html',
  'case-studies/port-digital-colleague.html',
  'case-studies/speech-translation.html',
];
const legacyArticleURLs = [
  'https://www.nicograssetto.com/blog/agi-as-a-multi-dimensional-spectrum',
  'https://www.nicograssetto.com/blog/ptu-deep-dive',
];

function rssField(item, field) {
  const match = item.match(new RegExp(`<${field}>(.*?)</${field}>`, 's'));
  assert.ok(match, `RSS item is missing ${field}`);
  return match[1];
}

const rssItems = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => ({
  link: rssField(item, 'link'),
  guid: rssField(item, 'guid'),
  date: Date.parse(rssField(item, 'pubDate')),
}));

test('the homepage immediately redirects to the blog without publishing the archived landing page', () => {
  assert.match(homepage, /http-equiv="refresh" content="0;url=\/blog\/"/);
  assert.match(homepage, /href="\/blog\/"/);
  assert.doesNotMatch(homepage, /Pragmatic Artificial Intelligence|systems-canvas|\/assets\/(?:styles\.css|three\.js|site\.js)/);
  assert.ok(!existsSync(path.join(dist, 'archive')), 'Archived source must not be published');
  assert.ok(!existsSync(path.join(dist, 'landing')), 'Landing page must not have a public route');
});

test('the blog index uses Nico Grassetto as its browser tab title', () => {
  assert.match(blog, /<title>Nico Grassetto<\/title>/);
});

test('removed drafts and browser fixtures are not published or retained as posts', () => {
  const content = fileURLToPath(new URL('../src/content/blog/', import.meta.url));
  const posts = readdirSync(content);
  for (const slug of [
    'understanding-json-web-tokens-jwt',
    'understanding-openid-connect',
    'service-to-service-calls-with-grpc',
    'agentic-ai',
    'application-modernisation',
    'post-training-llms-at-scale-on-azure',
  ]) {
    assert.ok(!posts.some((file) => file === `${slug}.md` || file === `${slug}.mdx`));
    assert.ok(!existsSync(path.join(dist, 'blog', slug)));
    assert.ok(!blog.includes(`/blog/${slug}`));
    assert.ok(!feed.includes(`/blog/${slug}`));
  }
  assert.ok(!existsSync(path.join(dist, '__tests')));
});

test('existing article URLs and RSS identifiers remain unchanged', () => {
  for (const url of legacyArticleURLs) {
    assert.ok(rssItems.some((item) => item.link === url && item.guid === url), `Missing legacy RSS item: ${url}`);
    assert.ok(existsSync(path.join(dist, new URL(url).pathname, 'index.html')), `Missing legacy article: ${url}`);
  }
  assert.ok(feed.includes('<link>https://www.nicograssetto.com/blog/</link>'));
  assert.match(feed, /<atom:link href="https:\/\/www\.nicograssetto\.com\/feed"/);
});

test('reference URLs render as clickable links', () => {
  const article = readOutput('blog/agi-as-a-multi-dimensional-spectrum/index.html');
  const reference = article.match(/id="ref-radford2018"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(reference, 'Missing reference entry');
  assert.match(reference[1], /<a href="https:\/\/cdn\.openai\.com\/research-covers\/language-unsupervised\/language_understanding_paper\.pdf"/);
});

test('blog posts omit descriptions without removing site or RSS channel descriptions', () => {
  for (const { link } of rssItems) {
    const article = readOutput(path.join(new URL(link).pathname, 'index.html'));
    assert.doesNotMatch(article, /class="(?:paper-abstract|abstract-title)"/);
    assert.doesNotMatch(article, /<meta\b[^>]*(?:name|property)="(?:description|og:description|twitter:description)"/);
  }
  for (const [, item] of feed.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    assert.doesNotMatch(item, /<description\b/);
  }
  assert.match(feed, /<description>[^<]+<\/description>/);
  for (const page of [blog, readOutput('about/index.html')]) {
    assert.match(page, /<meta\b[^>]*name="description"[^>]*content="[^"]+"/);
  }
});

test('article headers place dates above titles and provide sharing without author bylines', () => {
  for (const { link } of rssItems) {
    const article = readOutput(path.join(new URL(link).pathname, 'index.html'));
    const header = article.match(/<header class="paper-header"[^>]*>([\s\S]*?)<\/header>/);
    assert.ok(header);
    assert.match(header[1], /<h1 class="paper-title"[^>]*>[^<]+<\/h1>/);
    assert.match(header[1], /<time datetime="[^"]+"[^>]*>[^<]+<\/time>/);
    assert.ok(header[1].indexOf('<time ') < header[1].indexOf('<h1 '));
    assert.match(header[1], /class="post-actions"/);
    assert.match(header[1], /<button\b[^>]*data-share\b/);
    assert.ok(header[1].includes(`data-share-url="${link}"`));
    assert.doesNotMatch(header[1], /class="paper-(?:meta|author|affiliation|contact)"/);
  }
});

test('the blog preserves the original three-column design and sections', () => {
  assert.match(blog, /class="container-full"/);
  assert.match(blog, /class="three-column-grid"/);
  assert.equal([...blog.matchAll(/class="column"/g)].length, 3);
  assert.match(blog, /class="profile-image"/);
  assert.doesNotMatch(blog, /ascii-loader|loader-bar|loader-complete|loader-link|LATEST POST/);
  const sections = [...blog.matchAll(/<h2 class="section-header"[^>]*>([^<]+)<\/h2>/g)].map(([, title]) => title);
  assert.deepEqual(sections, ['BIO', 'LINKS', 'PROJECTS', 'OPEN SOURCE', 'POSTS', 'READING LIST']);
  assert.match(blog, /<dt class="bio-year"[^>]*>1999<\/dt>\s*<dd class="bio-detail"[^>]*>Born in Brussels, Belgium\.<\/dd>/);
  assert.match(blog, /<dt class="bio-year"[^>]*>2022<\/dt>\s*<dd class="bio-detail"[^>]*>Worked as a Data Scientist at Artefact\.<\/dd>/);
  assert.match(blog, /<dt class="bio-year"[^>]*>2023<\/dt>\s*<dd class="bio-detail"[^>]*>Completed a Bachelor(?:'|&#39;)s degree in Data Science and Artificial Intelligence\.<\/dd>/);
  assert.match(blog, /<dt class="bio-year"[^>]*>2024<\/dt>\s*<dd class="bio-detail"[^>]*>Started working at Microsoft\.<\/dd>/);
  assert.match(blog, /class="reading-list"/);
  assert.equal([...blog.matchAll(/class="book-item"/g)].length, 8);
  assert.match(blog, /<span class="book-title"[^>]*>Discourses and Selected Writings<\/span>\s*<span class="book-author"[^>]*>by Epictetus<\/span>/);
  assert.match(blog, /<span class="book-title"[^>]*>Steal Like an Artist<\/span>\s*<span class="book-author"[^>]*>by Austin Kleon<\/span>/);
  assert.match(blog, /<span class="book-title"[^>]*>Thus Spoke Zarathustra<\/span>\s*<span class="book-author"[^>]*>by Friedrich Nietzsche<\/span>/);
  assert.doesNotMatch(blog, /Discopilot|Project Helix|Event Driven Document Processing|Concurrency in Go|The Go Programming Language|100 Go Mistakes|Mining of Massive Datasets|Machine Learning Engineering/);
});

test('the blog places a random-topic word cloud below the reading list', () => {
  const readingIndex = blog.indexOf('>READING LIST</h2>');
  const cloudIndex = blog.indexOf('class="reading-word-cloud"');
  assert.ok(readingIndex !== -1 && cloudIndex > readingIndex);
  assert.match(blog.slice(cloudIndex), /aria-label="Random reading topics"/);
  assert.equal([...blog.matchAll(/class="word word-[1-5]"/g)].length, 16);
  assert.match(blog, /<span class="word word-[1-5]"[^>]*>systems<\/span>/);
  assert.match(blog, /<span class="word word-[1-5]"[^>]*>distributed<\/span>/);
  assert.match(blog, /<span class="word word-[1-5]"[^>]*>change<\/span>/);
});

test('the blog places attributed quotes between posts and the reading list', () => {
  const postsIndex = blog.indexOf('>POSTS</h2>');
  const quotesIndex = blog.indexOf('data-quote-ticker');
  const readingIndex = blog.indexOf('>READING LIST</h2>');
  assert.ok(postsIndex !== -1 && quotesIndex > postsIndex && readingIndex > quotesIndex);
  const section = blog.slice(quotesIndex, readingIndex);
  assert.match(section, /The enemy of art is the absence of limitations\./);
  assert.match(section, /<cite[^>]*>Orson Welles<\/cite>/);
  assert.match(section, /The most beautiful emotions are those which you are not able to explain\./);
  assert.match(section, /<cite[^>]*>Charles Baudelaire<\/cite>/);
  assert.match(section, /Make it work, make it right, make it fast\./);
  assert.match(section, /<cite[^>]*>Kent Beck<\/cite>/);
  assert.match(section, /Don(?:'|&#39;)t be afraid of perfection\. You will never attain it!/);
  assert.match(section, /<cite[^>]*>Salvador Dal(?:í|&#237;)<\/cite>/);
  assert.match(section, /If we don(?:'|&#39;)t change, we don(?:'|&#39;)t grow\. If we don(?:'|&#39;)t grow, we are not really living\./);
  assert.match(section, /<cite[^>]*>Gail Sheehy<\/cite>/);
  assert.match(section, /class="quote-group" aria-hidden="true"/);
  assert.doesNotMatch(section, /<button|>QUOTES<\/h2>/);
  assert.match(blog, /aria-label="Favorite quotes" tabindex="0" data-quote-ticker/);
});

test('the blog lists Venture under projects and both accelerators under open source', () => {
  const projects = blog.match(/<h2 class="section-header"[^>]*>PROJECTS<\/h2>([\s\S]*?)<h2 class="section-header"[^>]*>OPEN SOURCE<\/h2>/);
  assert.ok(projects);
  assert.match(projects[1], /href="https:\/\/github\.com\/NicoGrassetto\/Venture"/);
  assert.match(projects[1], /class="project-title"[^>]*>Venture<\/span>/);
  const section = blog.match(/<h2 class="section-header"[^>]*>OPEN SOURCE<\/h2>([\s\S]*?)<!-- Column 3/);
  assert.ok(section);
  const names = [...section[1].matchAll(/class="repo-name"[^>]*>([^<]+)<\/span>/g)].map(([, name]) => name.replaceAll('&amp;', '&'));
  assert.deepEqual(names, [
    'Content-Based Filtering Recommendation Solution Accelerator',
    'Claim Extraction & Verification Solution Accelerator',
  ]);
  const links = [...section[1].matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(links, [
    'https://github.com/NicoGrassetto/content-based-filtering-recommendation-solution-accelerator',
    'https://github.com/NicoGrassetto/claim-extraction-and-verification-solution-accelerator',
  ]);
  const logos = [...section[1].matchAll(/<img\b[^>]*class="repo-logo"[^>]*>/g)];
  assert.equal(logos.length, 2);
  for (const [logo] of logos) {
    assert.match(logo, /src="[^"]*microsoft/);
    assert.match(logo, /alt="Microsoft"/);
  }
});

test('the blog places the interactive dotted globe at the bottom of column 2 below open source', () => {
  const openSourceIndex = blog.indexOf('>OPEN SOURCE</h2>');
  const globeIndex = blog.indexOf('data-dot-globe');
  const col3Index = blog.indexOf('<!-- Column 3');
  assert.ok(openSourceIndex !== -1, 'Missing OPEN SOURCE heading');
  assert.ok(globeIndex !== -1, 'Missing interactive dotted globe');
  assert.ok(col3Index !== -1, 'Missing Column 3 marker');
  assert.ok(openSourceIndex < globeIndex && globeIndex < col3Index, 'Globe must appear in column 2 below OPEN SOURCE');
  assert.match(blog, /data-globe-canvas/);
  assert.match(blog, /data-globe-recenter/);
  assert.doesNotMatch(blog, /dot-globe-beacon-dot/);
  assert.match(blog, /data-globe-coords/);
  assert.match(blog, /data-pin-count="10"/);
  for (const city of ['Brussels', 'Seattle', 'Venice', 'Padua', 'London', 'Tokyo', 'Osaka', 'Kyoto', 'Paris', 'Cabarete']) {
    assert.ok(blog.includes(city), `Missing globe pin reference for ${city}`);
  }
});

test('the blog displays the GitHub contributions graph above the profile photo', () => {
  const graphIndex = blog.indexOf('data-github-contributions');
  const photoIndex = blog.indexOf('class="profile-image-link"');
  assert.ok(graphIndex !== -1, 'Missing GitHub contributions widget');
  assert.ok(photoIndex !== -1, 'Missing profile photo link');
  assert.ok(graphIndex < photoIndex, 'GitHub contributions widget must appear above the profile photo');
  assert.match(blog, /data-username="NicoGrassetto"/);
  assert.match(blog, /data-endpoint="https:\/\/github-contributions-api\.jogruber\.de\/v4\/NicoGrassetto\?y=last"/);
});

test('the blog displays the profile photo in the top-left column linking to YouTube', () => {
  const link = blog.match(/<a\b[^>]*class="profile-image-link"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(link);
  assert.match(link[0], /href="https:\/\/www\.youtube\.com\/watch\?v=DksSPZTZES0"/);
  assert.match(link[0], /target="_blank"/);
  assert.match(link[0], /rel="noopener noreferrer"/);
  const image = link[1].match(/<img\b[^>]*class="profile-image"[^>]*>/);
  assert.ok(image);
  assert.match(image[0], /src="[^"]*profile-photo/);
  assert.match(image[0], /alt="Nico Grassetto"/);
  assert.doesNotMatch(image[0], /title=/);
});

test('the blog index, article routes, and RSS agree on published posts and order', () => {
  const links = [...blog.matchAll(/href="(\/blog\/[^"#?]+)" class="blog-post-card"/g)].map(([, href]) => href);
  assert.deepEqual(links, rssItems.map((item) => new URL(item.link).pathname));
  const articleDirectories = readdirSync(path.join(dist, 'blog'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(articleDirectories, links.map((href) => href.split('/').at(-1)).sort());
  assert.deepEqual(rssItems.map((item) => item.date), rssItems.map((item) => item.date).sort((a, b) => b - a));
  for (const item of rssItems) {
    const article = readOutput(path.join(new URL(item.link).pathname, 'index.html'));
    assert.match(article, /href="\/blog\/" class="back-link"/);
    assert.doesNotMatch(article, /\/assets\/(?:styles\.css|three\.js|site\.js)/);
  }
  assert.match(blog, /href="\/" aria-label="Nico Grassetto, home"/);
  assert.doesNotMatch(blog, /\/assets\/(?:styles\.css|three\.js|site\.js)/);
});

test('imported pages and the blog resolve all local asset and navigation URLs', () => {
  for (const file of ['index.html', 'blog/index.html', ...caseStudies]) {
    const pageURL = new URL(file, site);
    for (const [, reference] of readOutput(file).matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = new URL(reference, pageURL);
      if (url.origin !== site.origin) continue;
      const target = path.join(dist, decodeURIComponent(url.pathname));
      const candidates = [target, path.join(target, 'index.html')];
      assert.ok(
        candidates.some((candidate) => existsSync(candidate) && statSync(candidate).isFile()),
        `${file} has a broken local reference: ${reference}`,
      );
    }
  }
});

test('legacy auxiliary pages and imported third-party licenses remain available', () => {
  for (const file of [
    'about/index.html',
    'pipe-flow-preview/index.html',
    'pipe-flow-preview.html',
    'assets/geist-pixel-square.woff2',
    'assets/geist-pixel-LICENSE',
    'assets/lucide-LICENSE',
    'assets/three-LICENSE',
  ]) {
    assert.ok(existsSync(path.join(dist, file)), `Missing file: ${file}`);
  }
});
