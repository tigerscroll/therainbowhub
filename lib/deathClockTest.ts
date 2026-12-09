export const deathClockTest = {
  path: "/years",
  title: "Death Clock Test",
  subtitle: "How long do you have left?",
  emoji: "🪦",
  description: "Ten quick questions about everyday habits, with a playful lifestyle profile. For entertainment, not a lifespan prediction.",
  disclaimer: "This test cannot predict your lifespan.",
  publishedAt: "2026-12-08",
} as const;

// Choices describe different habits, not better or worse answers.
type LifestyleQuestion = readonly [prompt: string, improvised: string, flexible: string, planned: string];
type LifestyleRound = {
  name: string;
  emoji: string;
  feedback: readonly [loose: string, mixed: string, steady: string];
  questions: readonly LifestyleQuestion[];
};

export const deathClockRounds = [
  {
    name: "The Night Shift", emoji: "🌙",
    feedback: ["Your evenings take the scenic route. The pillow occasionally wonders if you’re coming.", "Some nights run like clockwork. Others somehow have an extra episode.", "Your evenings have a rhythm. Even your pillow knows when to clock in."],
    questions: [
      ["Your alarm goes off. What’s the opening scene?", "I start negotiating with the snooze button", "One snooze, then I’m up", "I get up around the same time"],
      ["A great show ends on a cliffhanger at bedtime. What happens next?", "Obviously, one more episode", "I watch the opening, then decide", "I save it for tomorrow"],
      ["When does your phone leave the bed?", "Usually after I’ve fallen asleep", "When I remember to put it down", "I leave it off the bed before settling in"],
      ["A streetlight turns your room into a stage. What do you do?", "Give the ceiling another night of my attention", "Find a quick fix for tonight", "Sort out a way to block the light"],
      ["It’s Sunday and there’s nowhere to be. When do you wake up?", "Whenever Sunday decides to start", "A little later than usual", "Fairly close to my usual time"],
      ["Tomorrow’s to-do list is rehearsing in your head. How do you handle it?", "Let it give the full performance", "Try to hold on to just the important part", "Jot it down so I don’t have to remember it"],
      ["You need to be out early tomorrow. When do you get your things together?", "In the morning, at speed", "I set out whatever I’m likely to forget", "I get the essentials ready the night before"],
      ["What’s your usual signal that the day is over?", "My battery runs out, literally or otherwise", "It depends on the night", "I have a small routine that winds things down"],
      ["You’re away from home for a few nights. What happens to your evening routine?", "It stays at home", "I keep one or two familiar bits", "I bring along a simple version of it"],
      ["When you’ve had a late night, what gets you back on track?", "Eventually another night sorts it out", "I try to get back into rhythm the next day", "I return to my usual routine when I can"],
    ],
  },
  {
    name: "Move Your Way", emoji: "👟",
    feedback: ["Your day prefers a good chair. A little change of scenery would qualify as a plot twist.", "You move when the opportunity turns up. The clock spotted a few clever detours.", "You’ve found ways to move that fit your day, without waiting for a dramatic training montage."],
    questions: [
      ["A task keeps you in one position for ages. What breaks the spell?", "Usually the task ending", "I switch positions when I notice", "I make room for a short movement break"],
      ["You’ve got an errand close by. How do you choose how to get there?", "I default to whatever takes the least effort", "I decide based on how the day’s going", "I look for a way to move that suits me"],
      ["Bad weather scrambles a plan to get moving. What’s your backup?", "The weather wins", "I might pick something else on the day", "I have an indoor option I actually like"],
      ["Someone asks what kind of movement you enjoy. How quickly can you answer?", "I’m still waiting to discover one", "I can name one if I think about it", "I have a couple of go-to favourites"],
      ["A long call doesn’t need your full attention at a screen. What do you do?", "Stay wherever I started", "Change position if I feel like it", "Use the chance to move a little if I can"],
      ["How often does your week make room for movement at a pace you enjoy?", "Mostly by accident", "When an opening appears", "I make a little time for it on purpose"],
      ["You’re stuck waiting for ten minutes. What’s a likely move?", "Find somewhere to settle in", "Shift around a bit while I wait", "Use part of the time for accessible movement"],
      ["A movement plan feels too ambitious today. What then?", "The whole plan goes out the window", "I try it another day", "I pick a smaller version that suits today"],
      ["A friend suggests catching up. Which format would you consider?", "Whatever keeps me in one place", "I’m open to a few options", "Something we can both enjoy that includes movement"],
      ["You try a new way to move and dislike it. What’s your verdict?", "That probably settles it for a while", "Maybe I’ll give it another go", "That one’s out; I’ll try a different option"],
    ],
  },
  {
    name: "What’s on the Menu?", emoji: "🍽️",
    feedback: ["You give dinner the freedom to surprise you. Occasionally that surprise is the same snack three times.", "There’s a bit of planning and a bit of fridge roulette. Both have their moments.", "Your kitchen keeps a few reliable tricks up its sleeve. The clock respects a good backup meal."],
    questions: [
      ["Lunch sneaks up while you’re busy. What’s your plan?", "Wait until I’m hungry enough to choose anything", "See what’s easy to get", "Keep a simple lunch option in mind"],
      ["An ingredient you like is on its last legs. What happens to it?", "It becomes a future science experiment", "I remember it if it’s right in front of me", "I work it into something soon"],
      ["You’re choosing sides for a meal. What guides you?", "Whichever familiar thing is closest", "A familiar choice with something different now and then", "A mix I’ll enjoy that adds some variety"],
      ["The shop has run out of your usual staple. What’s next?", "That meal is off the menu", "I look for the closest substitute", "I know a few alternatives that work"],
      ["You eat while watching something. How often do you notice what’s on the plate?", "Mostly when the plate is suddenly empty", "Between the good bits", "I usually pause long enough to enjoy it"],
      ["You’re out longer than expected. Do you have an easy drink option?", "I’ll figure it out when I need one", "Usually, if there’s somewhere nearby", "I tend to bring one or plan a stop"],
      ["A recipe calls for twelve things you don’t have. Your reaction?", "Never mind, it’s toast again", "I’ll see if I can swap a couple of things", "I adapt it to the ingredients I already have"],
      ["How do leftovers tend to disappear?", "I mostly find them while clearing out the fridge", "If they look appealing the next day", "I give them a job in another meal"],
      ["You’re buying food for a hectic week. What makes it into the basket?", "A series of decisions made in the aisle", "My usual things and a few shortcuts", "An easy mix of ingredients and quick meals"],
      ["Someone offers a favourite treat. What decides whether you have it?", "Being near it is usually enough", "It depends on what else I’ve got going on", "Whether I actually feel like enjoying it"],
    ],
  },
  {
    name: "The Pressure Test", emoji: "🌩️",
    feedback: ["When life adds a drumroll, you tend to play louder. Dramatic, but not always relaxing.", "You can find the calm button, though some days it’s hidden behind a pile of admin.", "You’re good at making pressure a smaller part of the story. The clock noticed the breathing room."],
    questions: [
      ["Three things go wrong before breakfast. What gets your attention first?", "All three at once, somehow", "The one that looks most urgent", "One manageable step I can take"],
      ["A message arrives that could be annoyed or just brief. What do you assume?", "My brain writes a whole backstory", "I wonder about it for a bit", "I wait for context before deciding"],
      ["An awkward conversation is coming up. What do you do beforehand?", "Practise all possible arguments in my head", "Think about the main point I want to make", "Work out a clear way to start it"],
      ["You notice tension building during a busy afternoon. What’s your move?", "Carry it until the day ends", "Take a pause if I get a clear opening", "Create a short pause before I keep going"],
      ["You make a small mistake in front of others. What happens afterward?", "It gets a permanent role in my mental highlights", "I replay it, then move on", "I fix what I can and let it go"],
      ["You’ve got a problem you can’t finish today. Where does it go?", "Into the background noise in my head", "On a list somewhere", "Down as a specific next step for later"],
      ["A difficult task is eating your afternoon. When do you ask for help?", "After I’ve tried everything and run out of steam", "When I’m stuck for a while", "When another perspective would actually help"],
      ["Someone vents when you’re already stretched. How do you respond?", "Take it all on and deal with my own stuff later", "Listen for a bit and see how I’m doing", "Be kind and honest about what I can take on"],
      ["You catch yourself rushing even after the deadline passes. What do you do?", "Keep moving at deadline speed", "Slow down when I can remember to", "Choose a smaller, calmer task to reset"],
      ["An annoying wait is out of your hands. How do you spend it?", "Refresh the status repeatedly", "Distract myself for a while", "Put my attention on something I can choose"],
    ],
  },
  {
    name: "Time Thieves", emoji: "📵",
    feedback: ["Your attention takes plenty of side quests. A five-minute scroll may have its own calendar.", "You win some rounds against the notifications. The notifications would like a rematch.", "Your devices generally work for you, not the other way around. That’s a plot twist the clock likes."],
    questions: [
      ["You open your phone to check one thing. How often is it still one thing?", "Rarely. The side quests find me", "Usually, unless something interesting pops up", "Often. I close it once I’ve done it"],
      ["A group chat is lively while you’re focusing. What happens?", "I follow the whole conversation live", "I peek now and then", "I check it when I’m done"],
      ["A feed keeps showing posts that put you in a bad mood. What do you do?", "Carry on scrolling and get annoyed", "Skip the posts I notice", "Mute or unfollow what I don’t want to see"],
      ["There’s a quiet minute in a queue. What do you reach for?", "My phone before I’ve even decided", "My phone if I’m bored enough", "I usually let the minute be quiet"],
      ["You’re working on one thing while five tabs ask for attention. How do you handle it?", "Take turns being distracted by all of them", "Close a few when it gets messy", "Keep the current task easy to get back to"],
      ["You get a notification with no real urgency. What controls when you see it?", "Whatever time it arrives", "Whether I’m busy enough to ignore it", "The settings I’ve chosen"],
      ["A video ends and the next one starts automatically. What usually happens?", "It’s practically a subscription to my afternoon", "I stop after a few", "I decide whether I want another"],
      ["You want to spend an hour on something offline. What helps most?", "I hope nobody messages", "I put my device a bit farther away", "I set up the hour so interruptions can wait"],
      ["When a conversation gets interesting in person, where’s your phone?", "Still in my hand", "Nearby, but mostly ignored", "Out of the way so I can focus"],
      ["How does your inbox get your attention?", "A little bit throughout the day", "When I notice it’s piling up", "Usually at times I decide to check it"],
    ],
  },
  {
    name: "Your People", emoji: "🤝",
    feedback: ["You mostly let the social calendar find you. Some really good catch-ups are still in the drafts.", "There’s a nice mix of chance encounters and plans. The clock spotted a few good conversations.", "You leave room for people who matter to you. Small messages are doing more work than the group chat knows."],
    questions: [
      ["A friend crosses your mind out of nowhere. What’s your next move?", "Think about writing, then forget", "Send something if the moment’s right", "Send a quick hello while I’m thinking of them"],
      ["You have good news. How does a person close to you find out?", "When it comes up someday", "I mention it the next time we talk", "I make a little moment to share it"],
      ["Someone you care about is going through a difficult week. What feels like you?", "Give them space and hope they’re okay", "Check in if I get a chance", "Ask how they’re doing and what would help"],
      ["A friend proposes a plan you can’t afford or fit in. How do you respond?", "Let the invite sit for a while", "Say I can’t make it this time", "Suggest another way we can catch up"],
      ["Someone does you a small favour. How do you show it mattered?", "Assume they know I’m grateful", "Say thanks in the moment", "Tell them what I appreciated about it"],
      ["It’s been a while since you saw someone you miss. What happens next?", "We both keep saying we should meet", "I bring it up when we next message", "I offer a time to get something started"],
      ["You join a group where you hardly know anyone. What’s your instinct?", "Stick with the familiar corners of the room", "Chat if there’s an easy opening", "Find a low-pressure way to start a conversation"],
      ["A conversation takes a wrong turn. What happens afterward?", "Let time do the talking", "Clear it up if it comes back up", "Check in directly if it’s still bothering me"],
      ["Someone tells you about a small win. How do you react?", "Smile and carry on with my day", "Say well done", "Ask a little more and celebrate it with them"],
      ["A calendar reminder for a special day pops up. What do you usually do?", "Dismiss it and hope I remember later", "Send a quick note if I have a moment", "Take a moment to make the note personal"],
    ],
  },
  {
    name: "The Reset Button", emoji: "🛋️",
    feedback: ["Your pause button seems to be behind glass marked ‘only in emergencies’.", "You take breaks when the day permits. The clock suspects you could negotiate with the day a little more often.", "You know how to stop without waiting for the whole day to stop first."],
    questions: [
      ["A full-on week finally ends. What’s the first thing you tend to do?", "Fill the next day with everything I put off", "See how much energy I have when I wake up", "Leave some room to come down from it"],
      ["A plan gets cancelled and an hour opens up. What do you do with it?", "Immediately replace it with another task", "Decide based on what still needs doing", "Keep some of it free, just because I can"],
      ["Your break starts to feel like a second job. What do you change?", "Try to get better at having breaks", "Give it another day and see", "Choose something that feels easier to do"],
      ["A project is almost done, but you’re done for the day. What happens?", "Push through because it’s so close", "Try one last thing and see how I feel", "Leave a note and give tomorrow a clear starting point"],
      ["How do you know an activity genuinely refreshed you?", "I rarely check; I’m already on the next thing", "I notice if it was clearly awful or great", "I notice what I feel like afterward"],
      ["You realise you haven’t been outside all day. What’s your move?", "That can happen more than once", "Look out the window or step out if it’s convenient", "Find a chance to get some fresh air if I can"],
      ["You have two free hours but not much energy. How do you use them?", "Try to squeeze in the original plan anyway", "Do part of what I intended", "Pick a lighter plan that fits the energy I have"],
      ["The same activity you used to enjoy starts feeling stale. What do you do?", "Keep it going on autopilot", "Take a break from it for a bit", "Try a different way to spend that time"],
      ["What normally ends a pause you’re enjoying?", "A sudden feeling I should be doing more", "The next thing I have to deal with", "A natural stopping point or time I picked"],
      ["Someone asks what helps you switch gears after a long day. What can you name?", "Mostly things I’ve meant to try", "One thing that sometimes works", "A few easy options I can choose between"],
    ],
  },
  {
    name: "Curveballs", emoji: "🎲",
    feedback: ["When Plan A gets weird, your day improvises with enthusiasm and no script.", "You don’t always have a Plan B, but you’re surprisingly good at writing one on the spot.", "You treat detours like part of the route. Some of your best moves happen after Plan A fails."],
    questions: [
      ["The place you wanted to visit is closed. What happens to the outing?", "It gets a lot shorter", "I look around to see what else is nearby", "I find an alternative with the same thing I wanted from the outing"],
      ["A new tool changes how you do a familiar task. What do you do first?", "Try to get the old way back", "Use just the parts I already understand", "Try one small task to see how it works"],
      ["You’re running late and won’t make the original start time. What’s your move?", "Hope I can make up the time", "Send a note once I’m sure", "Let people know early and offer a revised plan"],
      ["You planned a day around a delivery that never shows. How do you adjust?", "Wait longer just in case it’s about to arrive", "Find out when it might come and decide", "Pick a useful plan that works while I wait"],
      ["Someone offers feedback you didn’t expect. What happens first?", "My defence team assembles", "I think about it once I’ve had a moment", "I ask for an example so I know what they mean"],
      ["A favourite place changes its layout. What do you do?", "Look for my old route and grumble", "Find what I need eventually", "Take a quick look around and make a new route"],
      ["You don’t understand the directions for something new. How do you proceed?", "Guess and hope it reveals itself", "Read them again and try it", "Start with the first step or ask for a demonstration"],
      ["Two equally tempting plans land on the same day. How do you choose?", "Try to do both and see what happens", "Pick whichever is easier on the day", "Choose what I most want from the day and plan around it"],
      ["A new plan starts with one awkward first step. What are you likely to do?", "Wait for a day when it feels less awkward", "Do it if the rest of the plan is compelling", "Make that first step small enough to try now"],
      ["Something you tried didn’t work. What do you take from it?", "A good reason not to do that again", "A rough idea of what went wrong", "One specific change to try next time"],
    ],
  },
  {
    name: "Small Routines", emoji: "🗝️",
    feedback: ["Future you receives plenty of surprise assignments. The clock admires the suspense.", "Your routines click into place when you need them most, though the keys still have their own ideas.", "You make ordinary tasks easier for future you. Even the keys have somewhere to be."],
    questions: [
      ["Where do your keys or everyday essentials land when you come in?", "Wherever the story takes them", "In one of a few usual places", "In a spot I don’t have to think about"],
      ["You keep forgetting something before going out. What helps?", "A new promise to remember next time", "A reminder when I happen to set one", "Putting it somewhere I’ll encounter it on the way out"],
      ["A job takes less than two minutes. What usually happens?", "It sits there until it somehow feels bigger", "I do it if I’m already doing related things", "I do it or decide exactly when it’ll get done"],
      ["You’re running low on an everyday essential. How do you notice?", "When there’s nothing left", "When I’m about to use the last of it", "I have an easy way to check or make a note"],
      ["A small routine has stopped being useful. What do you do with it?", "Keep doing it because it’s familiar", "Skip it now and then", "Replace or drop the bit that no longer helps"],
      ["Two tasks take you to the same part of town. What’s your approach?", "Discover that fact on the second trip", "Combine them if it works out", "Check whether I can handle them together"],
      ["You’re putting a useful new item away. Where does it go?", "In the nearest free place", "Roughly with similar things", "Somewhere close to where I’ll use it"],
      ["A recurring appointment is somewhere in your messages. What makes it easier to find?", "A thorough search on the day", "A screenshot I’ll remember to look for", "Saving the details where I normally look for plans"],
      ["You need to keep track of several small errands. What system works for you?", "Remembering that I should remember them", "A quick mental list and a few notes", "One short list I can check off"],
      ["You miss a day of a routine you like. What happens the next day?", "The whole streak feels over", "I restart when life gets quieter", "I pick it back up at the next chance"],
    ],
  },
  {
    name: "Future You", emoji: "⌛",
    feedback: ["Future you mostly gets a surprise box. There’s still time to put something excellent in it.", "You plan a little and leave room for surprises. Future you appreciates having both options.", "Future you has a few good things to look forward to, including some that didn’t need a grand plan."],
    questions: [
      ["Someone offers to teach you something for free. How do you decide what to try?", "Wait until the ideal thing comes to mind", "Pick a subject I’ve already wondered about", "Try a small lesson and see where it leads"],
      ["There’s a hobby you miss. What would make it happen again?", "A day with nothing at all in the way", "An invitation that gets me started", "A small bit of time this week to pick it up"],
      ["You stumble on a place worth visiting nearby. What do you do with the idea?", "Tell myself I’ll remember it", "Save it for whenever a free day appears", "Pick a chance to go, even if it’s a short visit"],
      ["You could send one useful favour to yourself next month. How would you choose it?", "I’d let next month figure out what it needs", "I’d clear whichever unfinished thing is nearest", "I’d make one likely headache easier in advance"],
      ["An old photo makes you realise what you miss doing. What’s next?", "Enjoy the memory and put the photo away", "Tell someone about it", "Find a simple way to do something like it again"],
      ["A goal sounds exciting but huge. How does it enter your week?", "It stays on the someday list", "I look into it when I have free time", "I find a small piece I can try"],
      ["You have time to make something just for fun. What happens?", "I wait for a better idea", "I doodle or mess around for a bit", "I make a small thing without worrying how it turns out"],
      ["A year from now, what would you like to be doing more often?", "Ask me again in a year", "I have a general idea", "I can name one thing I’d genuinely like to do more"],
      ["Someone suggests documenting an ordinary good day. What do you do?", "Assume I’ll remember what made it good", "Take a picture if I think of it", "Keep one small note or picture that captures it"],
      ["If tomorrow had one extra hour, what would it actually be for?", "The same overflow that eats the other hours", "A mix of catching up and something nice", "Something I’d be glad I made time for"],
    ],
  },
] as const satisfies readonly LifestyleRound[];

export const clockRhythms = ["spontaneous", "flexible", "structured"] as const;
export type ClockRhythm = (typeof clockRhythms)[number];

export function describeClockRhythm(responses: readonly ClockRhythm[]): ClockRhythm {
  const counts = {spontaneous: 0, flexible: 0, structured: 0};
  for (const rhythm of responses) counts[rhythm]++;
  if (counts.spontaneous > Math.max(counts.flexible, counts.structured)) return "spontaneous";
  if (counts.structured > Math.max(counts.flexible, counts.spontaneous)) return "structured";
  return "flexible";
}

export function clockChoices(question: LifestyleQuestion, round: number, index: number) {
  const choices = clockRhythms.map((rhythm, index) => ({ rhythm, label: question[index + 1] }));
  const offset = (round + index) % choices.length;
  return [...choices.slice(offset), ...choices.slice(0, offset)];
}

// One distinct everyday scenario per topic, with answer positions rotated across the quiz.
const shortQuestionIndices = [0, 2, 0, 1, 0, 0, 0, 4, 0, 9] as const;
export const deathClockQuestions = deathClockRounds.map((round, index) => {
  const question = round.questions[shortQuestionIndices[index]];
  return { topic: round.name, prompt: question[0], choices: clockChoices(question, index, 0) };
});

export const clockProfiles = {
  spontaneous: { name: "The Free-Spirited Clock", label: "Spontaneous", detail: "You like to decide in the moment and leave room for a surprise. Your answers show where you improvise and where you prefer a plan.", gameAge: 85 },
  flexible: { name: "The Flexible Clock", label: "Flexible", detail: "Part routine, part improvisation. Your answers suggest you like having a plan you can change, with room for life to happen in between.", gameAge: 88 },
  structured: { name: "The Steady Clock", label: "Structured", detail: "You tend to build small routines around things you care about. Your answers show where those routines are most noticeable.", gameAge: 86 },
} as const satisfies Record<ClockRhythm, {name: string; label: string; detail: string; gameAge: number}>;
