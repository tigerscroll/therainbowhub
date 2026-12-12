import styles from "@/components/quiz/IntelligenceExperience.module.css";

const guides = {
  cat: {
    title: "First Aid for a Cat Bite",
    sections: [
      ["If the bite broke the skin", "Wash it promptly with soap and running water. Get medical advice promptly, especially for a puncture or a bite to the hand or face. For a large or deep wound or bleeding you can’t stop, seek emergency care. You don’t need to watch an ad to use the first-aid links below."],
    ],
    sources: [
      ["NHS: Animal bite first aid and when to get help", "https://www.nhs.uk/conditions/animal-and-human-bites/"],
      ["CDC: What to do if a cat bites or scratches you", "https://www.cdc.gov/healthy-pets/about/cats.html"],
    ],
  },
  beaches: {
    title: "About the Adults-Only Beaches Guide",
    sections: [
      ["What the guide covers", "Find out how adults-only resort areas, beach clubs, public coves and clothing-optional beaches differ. Compare the atmosphere, entry rules, booking terms and likely costs before you choose."],
      ["What to ask before booking", "Ask which part of the property has an age limit, what’s included with a room or day pass, and whether the shoreline is shared. Check the rules for your dates with the venue."],
    ],
    sources: [
      ["Spain’s official tourism board: Maspalomas beach", "https://www.spain.info/en/beach/maspalomas/"],
      ["RNLI: lifeguarded beaches and beach flags", "https://rnli.org/what-we-do/rnli-beach-lifeguards/about-rnli-beach-lifeguards/how-do-we-keep-beaches-safe"],
    ],
  },
  "mobility-scooter": {
    title: "About the Mobility Scooter Guide",
    sections: [
      ["What the guide covers",
        "The guide looks at ways to seek help with the cost of a mobility scooter in the UK, Australia, Canada and the US. It explains where to start, what questions to ask, and why the right route depends on where you live and how you’ll use the scooter."],
      ["How to use the guide",
        "Select Claim Now to open the guide after three short ads. Start with the section for your country, then use the official links to confirm the next step. The button opens an information guide; it doesn’t submit an application."],
      ["What “free” can mean",
        "Help with the cost isn’t always the same as owning a scooter at no cost. Ask whether the equipment would be yours or on loan or lease, and whether there are charges for delivery, maintenance or repairs. Availability and eligibility vary."],
      ["Before you apply",
        "Write down the places you need to get to, whether you need the scooter indoors or outdoors, and where you would store and charge it. A clinician or local equipment service can help you work out which type of aid suits your needs before you pay a supplier or place an order."],
    ],
    sources: [
      ["NHS guidance on walking aids and mobility scooters", "https://www.nhs.uk/social-care-and-support/care-services-equipment-and-care-homes/walking-aids-wheelchairs-and-mobility-scooters/"],
      ["Medicare guidance on wheelchairs and scooters", "https://www.medicare.gov/coverage/wheelchairs-scooters"],
    ],
  },
  nurse: {
    title: "About the Hospice Care Article",
    sections: [
      ["What the article covers",
        "The article describes changes hospice nurses and families may notice toward the end of life, including changes in alertness, appetite and breathing. It also looks at the small ways people can offer comfort and what they might want to ask the care team."],
      ["How to read it",
        "Select See the Signs to begin the three-ad opening. After that, you can scroll through the full article without any more ad checkpoints."],
      ["What these signs can and can’t tell you",
        "Not everyone has the same changes, and there’s no reliable countdown. If you’re worried about a change in someone you care for or they seem uncomfortable, speak with their hospice or palliative care team. They can explain what it may mean for that person and what might help."],
    ],
    sources: [
      ["NHS guidance on changes in the last hours and days", "https://www.nhs.uk/tests-and-treatments/end-of-life-care/your-wellbeing/changes-in-the-last-hours-and-days/"],
      ["Marie Curie’s end-of-life guide", "https://www.mariecurie.org.uk/information/end-of-life/stages-of-dying"],
    ],
  },
} as const;

export function ArticleLandingGuide({ topic }: { topic: keyof typeof guides }) {
  const { title, sections, sources } = guides[topic];
  const headingId = topic + "-landing-about";
  return (
    <section className={styles.guide} data-article-landing-guide aria-labelledby={headingId}>
      <div>
        <h2 id={headingId}>{title}</h2>
        {sections.map(([heading, paragraph]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            <p>{paragraph}</p>
          </section>
        ))}
        <section>
          <h3>Further reading</h3>
          {sources.map(([label, href]) => (
            <p key={href}><a href={href} data-google-interstitial="false">{label}</a></p>
          ))}
        </section>
      </div>
    </section>
  );
}
