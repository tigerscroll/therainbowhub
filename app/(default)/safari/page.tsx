import { CampaignGuideEntry } from "@/components/article/CampaignGuideEntry";
import { SiteShell } from "@/components/SiteShell";
import { safariGuide } from "@/lib/campaignGuides";
import { getDefaultLocale, getTranslations } from "@/lib/i18n";
import { safariLocales } from "@/lib/safariRoutes";
import { buildMetadata, safariAlternates } from "@/lib/seo";

export const metadata = buildMetadata({
  ...safariGuide,
  alternates: safariAlternates("en"),
});

export default function SafariGuidePage() {
  const locale = getDefaultLocale();

  return (
    <SiteShell availableLocales={[...safariLocales]} currentPath={safariGuide.path} locale={locale} translations={getTranslations(locale)}>
      <CampaignGuideEntry guide={safariGuide} actionTone="red">
        <section>
          <h2>1. Check what “adults only” means on the booking page</h2>
          <p>If you mean no guests under 18, look for a number, not just the label. <a href="https://thezarafa.co.za/">The Zarafa’s lodge policy</a> lists an 18+ minimum. <a href="https://newmarkhotels.com/accommodation/babohi-at-qwabi-private-game-reserve">Babohi at QWABI</a> calls itself adults-only but welcomes guests aged 16 and up. Ask the property to confirm the minimum for your dates and whether any exceptions apply to the whole lodge, shared areas or exclusive-use bookings.</p>
        </section>
        <section>
          <h2>2. Decide whether you want to stay inside a reserve</h2>
          <p>An in-reserve camp and a villa near a park gate can make for very different mornings. At The Zarafa, the rooms are outside Kruger National Park and guests can arrange a drive into the park. At <a href="https://lazyhillecolodge.co.za/accommodation/">Lazy Hill Eco Lodge</a>, the adults-only accommodation is self-catering and sits inside a private reserve. If guided drives are the reason you’re going, ask who runs them and whether you have to book them separately.</p>
        </section>
        <section>
          <h2>3. Find out who shares your game drive</h2>
          <p>The lodge’s age limit doesn’t automatically apply to an outside operator. <a href="https://thezarafa.co.za/safaris">The Zarafa’s safari page</a>, for example, lists both shared and private options. Ask whether your drive picks up guests from elsewhere, how many seats can be filled and whether a private vehicle costs extra. If an adults-only vehicle matters, get that confirmed separately from your room.</p>
        </section>
        <section>
          <h2>4. Compare the whole cost, not the room rate</h2>
          <p>Ask for a quote for everyone travelling, covering the same dates at each lodge. Check how many drives are included, which meals and drinks are covered, and whether park entry, conservation fees or transfers are extra. If you’re going solo, ask what one person pays for the room and whether that price includes the same activities.</p>
        </section>
        <section>
          <h2>5. Ask for a sample day for your dates</h2>
          <p>Find out when the first drive leaves, how long you’ll be out and whether you can skip a drive without missing breakfast. If you’re arriving late or leaving early, ask whether you’ll miss one of the drives included with your stay. For wildlife you’re particularly keen to see, ask what guests typically see in that area at that time of year. Treat sightings as a possibility, not a promise.</p>
        </section>
        <section>
          <h2>6. Get the practical details in writing</h2>
          <p>Send your dates and room choice with three questions: “Is the whole lodge 18+ during our stay? Will anyone from another lodge share our game drives? What’s the total including transfers, park fees and the activities we want?” Check the cancellation terms before paying, and ask about steps, distances or vehicle access if anyone in your group needs them.</p>
        </section>
      </CampaignGuideEntry>
    </SiteShell>
  );
}
