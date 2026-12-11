import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { hasUtmParameter } from '../src/interactive-video/engine/access.mjs';

/** Publish the standalone beach player over the English beach route after the Next static export. */
export async function buildBeachesVideo(outputDir = 'out') {
  const base = '/assets/beaches-video/';
  const assetDir = path.join(outputDir, 'assets/beaches-video');
  await mkdir(assetDir, { recursive: true });
  const config = JSON.parse(await readFile('public/beaches-video/experience.json', 'utf8'));
  if (config.rewards.mode !== 'google' || config.rewards.integration !== 'managed') throw Error('Published beaches must use live managed GPT rewards');
  if (config.scenes.length !== 1 || config.rewards.maxAds !== null || config.scenes[0].reward?.requiredAds !== 5) throw Error('Beaches must require five completions without limiting attempts');
  const media = await readFile('public/beaches-video/media/beach-opening.mp4');
  const mediaHash = createHash('sha256').update(media).digest('hex').slice(0, 16);
  const mediaName = `beach-opening-${mediaHash}.mp4`;
  await mkdir(path.join(assetDir, 'media'), { recursive: true });
  await copyFile('public/beaches-video/media/beach-opening.mp4', path.join(assetDir, 'media', mediaName));
  config.scenes[0].video.src = `${base}media/${mediaName}`;
  const poster = await readFile('public/beaches-video/media/beach-opening.webp');
  const posterHash = createHash('sha256').update(poster).digest('hex').slice(0, 16);
  const posterName = `beach-opening-${posterHash}.webp`;
  await writeFile(path.join(assetDir, 'media', posterName), poster);
  config.scenes[0].video.poster = `${base}media/${posterName}`;
  await mkdir(path.join(assetDir, 'experiences'), { recursive: true });
  const configJSON = JSON.stringify(config);
  await writeFile(path.join(assetDir, 'experiences/beach-escape.json'), configJSON);
  const result = await build({
    entryPoints: ['src/interactive-video/main.tsx'], outdir: assetDir,
    entryNames: 'player-[hash]', assetNames: '[name]-[hash]',
    bundle: true, minify: true, metafile: true, format: 'esm', platform: 'browser',
    jsx: 'automatic', target: ['safari15', 'chrome96', 'firefox95', 'edge96'],
    define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  });
  const [javascript, meta] = Object.entries(result.metafile.outputs).find(([, value]) => value.entryPoint === 'src/interactive-video/main.tsx');
  const url = file => '/' + path.relative(outputDir, file).split(path.sep).join('/');
  const css = await readFile(meta.cssBundle, 'utf8');
  // Evaluate URL routing before the body paints, with no application download.
  const routingScript = `(()=>{if((${hasUtmParameter.toString()})(location.search)){document.documentElement.setAttribute('data-beaches-player','');for(const attributes of ${JSON.stringify([{rel:'preload',as:'image',href:config.scenes[0].video.poster,fetchpriority:'high'},{rel:'modulepreload',href:url(javascript)}])}){const link=document.createElement('link');for(const [key,value] of Object.entries(attributes))link.setAttribute(key,value);document.head.append(link)}}})();`;
  const release = createHash('sha256').update(await readFile(javascript)).update(css).update(configJSON).update(routingScript).digest('hex').slice(0, 16);
  const locale = config.defaultLocale;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const title = config.title[locale];
  const description = config.seo.description[locale];
  const opening = config.scenes.find(scene => scene.id === config.startScene);
  const posterURL = opening.video.poster;
  const clientConfig = { ...config, seo: undefined }; // The readable guide is already in the HTML.
  const embeddedConfig = JSON.stringify(clientConfig).replace(/</g, '\\u003c');
  const posterStyle = `object-fit:${opening.video.fit || 'cover'};object-position:${opening.video.focalPoint ?? 50}% center;--desktop-fit:${opening.video.desktopFit || opening.video.fit || 'cover'}`;
  // Real HTML paints before React, ad SDKs, or a configuration fetch can finish.
  const landing = `<div class="experience" lang="${escape(locale)}" data-phase="welcome" data-scene="${escape(opening.id)}"><div class="video-stage" aria-hidden="true"><img class="scene-poster" src="${posterURL}" alt="" fetchpriority="high" loading="eager" style="${escape(posterStyle)}"><div class="cinematic-shade welcome-shade"></div></div><div class="interface"><main class="landing-screen"><button id="beaches-entry-play" class="landing-play" aria-label="${escape(config.ui.play[locale])}"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 11 7-11 7z"/></svg></button><p class="entry-ad-notice">${escape(config.ui.entryNotice[locale])}<span class="entry-ad-count">${escape(config.ui.adsRequired[locale].replace('{required}', opening.reward.requiredAds))}</span></p></main></div></div>`;
  const guide = `<article id="beach-guide" class="beach-guide" aria-labelledby="beach-guide-title"><h1 id="beach-guide-title">${escape(title)}</h1><p class="guide-intro">${escape(description)}</p>${config.seo.sections.map(section => `<section><h2>${escape(section.heading[locale])}</h2>${section.paragraphs.map(p => `<p>${escape(p[locale])}</p>`).join('')}</section>`).join('')}</article>`;
  const articleSchema = JSON.stringify({ '@context':'https://schema.org', '@type':'Article', headline:title, description, inLanguage:locale, mainEntityOfPage:'https://therainbowhub.com/beaches', image:'https://therainbowhub.com'+posterURL, author:{'@type':'Organization',name:'The Rainbow Hub'}, publisher:{'@type':'Organization',name:'The Rainbow Hub'} }).replace(/</g, '\\u003c');
  const html = `<!doctype html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#111713"><meta name="beaches-build" content="${release}">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}"><meta property="og:image" content="https://therainbowhub.com${posterURL}">
<meta property="og:url" content="https://therainbowhub.com/beaches">
<link rel="canonical" href="https://therainbowhub.com/beaches">
<script id="beaches-player-routing">${routingScript}</script>
<style>${css}
html:not([data-beaches-player]) #root{display:none}
html[data-beaches-player],html[data-beaches-player] body{height:100%;overflow:hidden;overscroll-behavior:none}
html[data-beaches-player] body{position:fixed;inset:0;width:100%}
html[data-beaches-player] #root{position:fixed;inset:0;overflow:hidden}
html[data-beaches-player] .experience{min-height:0}
html[data-beaches-player] .landing-screen,html[data-beaches-player] .video-stage{touch-action:none}
html[data-beaches-player] .beach-guide{display:none}
</style>
<script id="beach-article-schema" type="application/ld+json">${articleSchema}</script>
</head><body><div id="root"></div><template id="beaches-player-shell">${landing}</template>
<script id="beaches-player-boot">if(document.documentElement.hasAttribute('data-beaches-player')){document.getElementById('root').append(document.getElementById('beaches-player-shell').content.cloneNode(true));document.getElementById('beaches-entry-play').addEventListener('click',function(){document.getElementById('root').dataset.playRequested='true';this.setAttribute('aria-busy','true')},{once:true});}</script>
${guide}<noscript>This interactive video needs JavaScript enabled.</noscript>
<script id="beaches-experience" type="application/json">${embeddedConfig}</script>
<script>if(document.documentElement.hasAttribute('data-beaches-player')){const player=document.createElement('script');player.type='module';player.src=${JSON.stringify(url(javascript))};document.head.append(player)}</script>
<script>window.googletag=window.googletag||{cmd:[]};</script>
<script id="assertive-yield" async fetchpriority="low" src="https://j24iGSTy4hDgBLfJR.ay.delivery/manager/j24iGSTy4hDgBLfJR" referrerpolicy="no-referrer-when-downgrade"></script>
<script id="publisher-gpt" async fetchpriority="low" src="https://securepubads.g.doubleclick.net/tag/js/gpt.js"></script></body></html>`;
  await writeFile(path.join(outputDir, 'beaches.html'), html);
  return { release, html, config, javascript: url(javascript), stylesheet: url(meta.cssBundle), media: config.scenes[0].video.src, poster: posterURL };
}
