import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { InteractiveVideo } from './InteractiveVideo.tsx';
import { parseExperience } from './engine/config.ts';
import './style.css';
import { hasUtmParameter } from './engine/access.mjs';

// The player bundle is requested only for campaign URLs; also guard direct loads.
if (hasUtmParameter(location.search)) {
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  const params = new URLSearchParams(location.search);
  const slug = params.get('experience') || 'beach-escape';
  const showError = (error: Error) => root.render(<div className="boot-error"><h1>Your escape is taking a moment.</h1><p>{error.message}</p><button onClick={() => location.reload()}>Try again</button></div>);
  const renderExperience = (raw: unknown) => {
    const config = parseExperience(raw);
    document.title = config.title[config.defaultLocale];
    // Preserve a tap made on the HTML play button while the module was downloading.
    const requested = container.dataset.playRequested === 'true';
    delete container.dataset.playRequested;
    flushSync(() => root.render(<InteractiveVideo config={config} initialLocale={params.get('lang') || undefined} />));
    if (requested) container.querySelector<HTMLButtonElement>('.landing-play')?.click();
  };
  if (!/^[a-z0-9_-]+$/i.test(slug)) {
    root.render(<div className="boot-error"><h1>Invalid experience</h1><p>Use a valid experience name.</p></div>);
  } else {
    const embedded = slug === 'beach-escape' ? document.getElementById('beaches-experience') : null;
    if (embedded) {
      // The publisher's JSON is embedded at build time, avoiding a request waterfall.
      try { renderExperience(JSON.parse(embedded.textContent || '')); }
      catch (error) { showError(error as Error); }
    } else {
      // Other experiences still publish through configuration, without application changes.
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      fetch(`${'/assets/beaches-video/'}experiences/${slug}.json`, { signal: controller.signal, cache: 'no-cache' })
        .then(response => { if (!response.ok) throw Error(`Experience could not load (${response.status})`); return response.json(); })
        .then(renderExperience).catch(showError).finally(() => clearTimeout(timeout));
    }
  }
}
