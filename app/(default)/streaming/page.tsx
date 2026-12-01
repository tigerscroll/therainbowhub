import { CampaignGuideEntry } from "@/components/article/CampaignGuideEntry";
import { SiteShell } from "@/components/SiteShell";
import { streamingGuide } from "@/lib/campaignGuides";
import { getDefaultLocale, getTranslations } from "@/lib/i18n";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  ...streamingGuide,
  alternates: { canonical: absoluteUrl(streamingGuide.path) },
});

export default function StreamingGuidePage() {
  const locale = getDefaultLocale();

  return (
    <SiteShell availableLocales={[locale]} currentPath={streamingGuide.path} locale={locale} translations={getTranslations(locale)}>
      <CampaignGuideEntry guide={streamingGuide} actionTone="red">
        <section>
          <h2>1. BEEF: A bad day that never ends</h2>
          <p>Start with the first season if you want dark comedy with a mean streak. A road-rage encounter draws two strangers into a feud, and every chance to walk away somehow makes things worse. The fun is watching people who are smart enough to know better talk themselves into the next bad decision.</p>
          <p><a href="https://www.netflix.com/title/81447461">BEEF on Netflix</a>.</p>
        </section>
        <section>
          <h2>2. Severance: Leave work and forget it ever happened</h2>
          <p>At Lumon Industries, employees can split their work memories from the rest of their lives. Outside the office, they don’t know what they did all day. Inside it, work is the only life they remember. Pick this if you like a slow-building mystery and the kind of cliffhanger that makes you want to compare theories afterwards.</p>
          <p><a href="https://www.apple.com/tv-pr/originals/severance/">Severance on Apple TV</a>.</p>
        </section>
        <section>
          <h2>3. Slow Horses: Spy work with the office misfits</h2>
          <p>Instead of following the agents who get the glamour assignments, this British spy series starts with the ones MI5 has sidelined. Gary Oldman plays their abrasive boss, Jackson Lamb. It’s a good choice if you want a thriller that gives its characters time to be funny, petty and occasionally very good at their jobs.</p>
          <p><a href="https://www.apple.com/tv-pr/originals/slow-horses/">Slow Horses on Apple TV</a>.</p>
        </section>
        <section>
          <h2>4. Black Mirror: One strange story at a time</h2>
          <p>This science-fiction anthology is a useful pick when you want one story without committing to a whole season. The premises and tone change from episode to episode, so pick an idea that interests you and check that episode’s content notes if there’s something you’d rather avoid.</p>
          <p><a href="https://www.netflix.com/title/70264888">Black Mirror on Netflix</a>.</p>
        </section>
        <section>
          <h2>5. The Fall of the House of Usher: A family horror story</h2>
          <p>A wealthy family’s grip on its fortune starts slipping as its heirs die under mysterious circumstances. This is the horror pick: try it if you want a limited series full of family secrets and a sense that something terrible is getting closer. If you only want gentle suspense, start elsewhere.</p>
          <p><a href="https://www.netflix.com/title/81414665">The Fall of the House of Usher on Netflix</a>.</p>
        </section>
        <section>
          <h2>6. Check the rating where you watch</h2>
          <p>The official U.S. listings identify these shows as TV-MA, a <a href="https://www.thetvboss.org/wp-content/uploads/2019/02/TV_Ratings.pdf">mature-audience label</a>, not a universal 18+ restriction. Ratings and availability vary by country, and <a href="https://help.netflix.com/en/node/2064">Netflix notes that season ratings may differ from the overall series rating</a>. Open the listing in your region and check its content notes and availability before starting a subscription.</p>
        </section>
      </CampaignGuideEntry>
    </SiteShell>
  );
}
