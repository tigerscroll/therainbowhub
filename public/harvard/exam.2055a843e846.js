"use strict";

const skills = ["Logical reasoning", "Numbers and patterns", "Critical reading", "Data and evidence", "Practical reasoning"];
// Two opening questions per skill, then one of each in rotation.
const skillIndex = i => i < 10 ? Math.floor(i / 2) : i % skills.length;
const paper = [
  ["Maya finished ahead of Leo but behind Sam. Jo finished behind Leo. Who came second?",["Sam","Leo","Maya","Jo"],2,"Write the names from first to last. “Behind Sam” puts Sam before Maya, and “ahead of Leo” puts Leo after her. Add Jo at the end and you get Sam, Maya, Leo, Jo. Only Sam finished ahead of Maya."],
  ["A key is in one of three boxes: A, B or C. Ana says it’s in box A. Ben says it’s not in box B. Only one of them is right. Where’s the key?",["Box A","Box B","Box C","There isn’t enough information"],2,"Test each box against both statements. If the key is in A, Ana and Ben are both right. If it’s in B, they’re both wrong. In C, Ana is wrong and Ben is right. Only C meets the condition that exactly one person is right."],
  ["A shop cuts a price by 25%. Roughly how much must it raise the new price to get back to the original?",["25%","33.33%","50%","75%"],1,"Start with 100. After the discount, the price is 75. To restore the missing 25, divide 25 by the new price, 75. That gives one third, or about 33.33%. A 25% increase would only bring the price to 93.75."],
  ["A clock loses 5 minutes every hour. You set it correctly at noon. What will it show at 6 pm that day?",["5:55 pm","6:30 pm","5:25 pm","5:30 pm"],3,"Six hours pass between noon and 6 pm. The clock falls behind by 6 × 5 = 30 minutes. Subtract those 30 minutes from the actual time to get 5:30 pm. Adding them would describe a clock that runs fast."],
  ["A sign reads “Free entry for children under 12 when accompanied by an adult.” Who definitely qualifies?",["An 11-year-old with an adult","A 12-year-old with an adult","A 10-year-old visiting alone","A 13-year-old with a parent"],0,"Check the age first. “Under 12” rules out both the 12-year-old and the 13-year-old. The 10-year-old meets the age limit but is alone. Only the 11-year-old with an adult meets both conditions."],
  ["A café sells twice as many cold drinks after changing its menu. What makes it hardest to credit the menu alone?",["The chairs stayed the same","The café sells coffee too","The new menu has larger print","A heatwave began the same day"],3,"A heatwave gives customers a reason to buy cold drinks even if the menu stays the same. To investigate the menu’s effect, compare sales on days with similar temperatures before and after the change."],
  ["A team wins 9 of its first 10 games and 6 of its next 10. What percentage of all 20 games did it win?",["60%","75%","80%","90%"],1,"Add the wins from both sets of games: 9 + 6 = 15. Divide by all 20 games, not just the first ten. The fraction 15/20 simplifies to 3/4, which is 75%."],
  ["Which bus route has the highest share of on-time trips?",["Route A: 18 out of 20","Route B: 42 out of 50","Route C: 8 out of 10","Route D: 87 out of 100"],0,"Divide each on-time count by the total trips on that route. A scores 90%, B scores 84%, C scores 80% and D scores 87%. Route D has the most on-time trips, but route A has the highest proportion."],
  ["You need to catch a 9:00 train. The walk takes 18 minutes and you want to arrive at least 10 minutes early. When’s the latest you can leave?",["8:42","8:28","8:32","8:40"],2,"Work backwards from 9:00. Allowing ten minutes at the station gives an arrival deadline of 8:50. Subtract the 18-minute walk to get 8:32. Leaving at 8:28 would also work, but the question asks for the latest time."],
  ["You need 23 seats. Each small table seats 4 and each large one seats 6. Which option gives everyone a seat with the fewest tables?",["3 large and 1 small","4 large","6 small","2 large and 2 small"],1,"Even three large tables seat only 18, so you need at least four tables. Four large tables give you 24 seats. Replacing one with a small table leaves only 22. Six small tables would seat everyone but use two more tables than necessary."],
  ["Five people stand in a line. Noor is exactly in the middle. Two people ahead of Noor leave. Where is Noor now?",["Third","Second","Last","First"],3,"Noor started third. Removing both people ahead leaves nobody in front."],
  ["Subtract 2, then 3, then 4: 20, 18, 15, 11. Subtract 5 next. What follows?",["7","8","6","5"],2,"11 − 5 = 6."],
  ["Which finding weakens “The new lessons alone caused higher scores”?",["The test also became easier","The classroom had a clock","Students used blue pens","The lessons had a new title"],0,"An easier test offers an alternative explanation for higher scores."],
  ["An estimate is revised from 400 to 360 units. What percentage decrease is that?",["11%","40%","9%","10%"],3,"The fall of 40 is 10% of 400."],
  ["A shop earns 6 credits per item after variable costs. Fixed costs are 48 credits. How many items cover those costs exactly?",["12","48","8","6"],2,"48 ÷ 6 = 8."],
  ["Sales rose after a new sign appeared. What does that fact alone establish?",["Every customer saw the sign","Sales will keep rising","The rise followed the sign change","The sign caused the entire rise"],2,"The timing is observed; causation and future outcomes are not established."],
  ["A bicycle wheel turns 45 times in 15 seconds. At that rate, how many turns does it make in two minutes?",["180","540","90","360"],3,"There are 3 turns per second and 120 seconds in two minutes. Multiply 3 by 120."],
  ["A journey is 180 km long. Which extra fact lets you calculate its duration at a constant speed?",["The driver’s first name","The number of seats","The speed","The vehicle’s colour"],2,"Time equals distance divided by speed."],
  ["A result says “40 of 50 respondents agreed”. Which statement adds an unsupported claim?",["40 respondents agreed","80% of respondents agreed","80% of all residents agree","10 respondents did not agree"],2,"The respondents are not established as representing all residents."],
  ["You can run a small reversible trial before a costly uncertain decision. What is the main benefit?",["Guaranteeing success","Learning before committing fully","Proving no risks exist","Removing every future cost"],1,"The trial provides information while limiting commitment."],
  ["All poets in a club are readers. Mina is one of those poets. What follows?",["All readers are poets","Mina is the only reader","Mina is a reader","Mina wrote every poem"],2,"Mina belongs to the group stated to be readers."],
  ["Three equal payments total 84 credits. What is one payment?",["21 credits","42 credits","24 credits","28 credits"],3,"84 ÷ 3 = 28."],
  ["Which response addresses an argument’s evidence rather than its author?",["The author has an unfamiliar name","The sample excludes half the population","The author lives far away","The author dresses casually"],1,"Sampling criticism concerns the evidence itself."],
  ["A predicted total is 100 and the measured total is 90. The error as a percentage of the prediction is…",["90%","10%","9%","11.1%"],1,"|90−100|÷100×100=10%."],
  ["A task must be finished before any others can begin. What makes it a priority?",["It uses the most colours","Its name comes first alphabetically","It blocks the remaining tasks","It is the newest task"],2,"Its dependency prevents all subsequent work until completion."],
  ["A rule says a permit is required to enter. Lee has a permit. What does that tell us?",["Lee meets the permit requirement","Everyone has a permit","Lee has already entered","Lee owns the building"],0,"Possessing a permit meets a condition; it does not prove entry occurred."],
  ["A machine doubles, then subtracts 5. Which input gives 17?",["11","6","12","9"],0,"(17+5) ÷ 2 = 11."],
  ["Which wording is most precise?",["Attendance rose from 40 to 52","Attendance felt different","Attendance was quite good","Attendance changed somehow"],0,"The stated counts specify both the starting and ending values."],
  ["A sensor gives 10, 10, 10 when the true value is 15. What is demonstrated?",["No measurement error","Unpredictable variation only","Consistent readings with a systematic error","Perfect accuracy"],2,"The readings are repeatable but consistently too low."],
  ["A team wants to cut its error rate. Which measure best tracks progress?",["Hours spent on training","Total staff on duty","Tasks completed per day","Errors per completed task"],3,"An error rate directly measures the stated outcome."],
  ["“All finalists passed a test” and “Some test passers are not finalists” are both true. Which follows?",["Only finalists took the test","Passing is necessary but not sufficient to be a finalist","Every test passer is a finalist","No finalist passed"],1,"Finalists all pass, while some passers do not become finalists."],
  ["A project has 200 credits. It spends 35% of them. How many credits remain?",["165","70","135","130"],3,"200 × 0.65 = 130."],
  ["A conclusion requires P and Q. Only P is established. What is the careful verdict?",["The conclusion is not yet established","P proves both conditions","The conclusion must be false","Q must be true"],0,"The required Q remains unknown."],
  ["Three readings are 8, 10 and 12. What is their mean?",["30","10","8","12"],1,"(8+10+12) ÷ 3 = 10."],
  ["A backup costs 5 credits and prevents a stated 50-credit loss if a failure occurs. What extra fact is needed to compare expected costs?",["The number of backup files","The probability of failure","The purchase date","Last year’s sales"],1,"Expected avoided loss depends on loss size multiplied by failure probability."],
  ["A bell rings every 6 minutes and a light flashes every 8 minutes. They coincide at noon. When do they next coincide?",["12:48","12:12","12:14","12:24"],3,"The first positive number divisible by both 6 and 8 is 24."],
  ["Two thirds of 27 people choose option A. How many choose it?",["18","9","21","15"],0,"27 × 2/3 = 18."],
  ["A chapter is part of a book. A scene is part of a…",["Ticket","Reader","Library","Play"],3,"Both pairs relate a component to the work containing it."],
  ["The mean of five scores is 12. A score of 20 is removed. What is the new mean?",["10","15","8","11"],0,"The total was 60. Removing 20 leaves 40 across four scores."],
  ["A test changes only temperature, measures output, and repeats each setting. Which part is the dependent variable?",["The selected temperature","The unchanged container","The measured output","The number of repeats"],2,"The outcome measured in response to the chosen input is dependent."],
  ["A safe opens only if exactly two of its three switches are up. The first is down and the second is up. What opens it?",["Raise all three","Leave the third down","Raise the third and leave the others","Lower the second only"],2,"One switch is already up. Raising just the third brings the count to two."],
  ["A two-digit number has digits that add to 11. Its tens digit is 3 larger than its units digit. What is it?",["74","83","47","65"],0,"7 + 4 = 11 and 7 − 4 = 3. The larger digit must come first."],
  ["“The method may help.” Which rewrite preserves the uncertainty?",["The method cannot help","The method will help","The method could help","The method always helps"],2,"May and could both indicate possibility here."],
  ["A model matches past data exactly. What is the strongest next check?",["Use a longer model name","Hide how it was built","Test its predictions on new data","Assume all future predictions are correct"],2,"New data test predictive performance beyond the fitting data."],
  ["Model A predicts 5 and 9; Model B predicts 6 and 8. Observed values are 6 and 9. Which model has the smallest total absolute error?",["Only B","Neither error can be calculated","Only A","They are equal"],3,"A has errors 1+0; B has 0+1; both total 1."],
  ["Four books stand in order: A immediately before B, B immediately before C, and C immediately before D. Which is third?",["B","C","A","D"],1,"The only order is A, B, C, D."],
  ["Water rises from 40 mL to 55 mL when an object is submerged. What volume is displaced?",["40 mL","95 mL","15 mL","10 mL"],2,"55 − 40 = 15 mL."],
  ["Two classes have average scores of 50 and 80. What is needed to calculate the combined mean?",["The colour of their notebooks","The classrooms’ floor numbers","The number of students in each class","The order of the class names"],2,"The combined mean must be weighted by class sizes."],
  ["A model gives output = 2 × input + 3. Which input produces 19?",["11","8","9","7"],1,"(19−3)÷2=8."],
  ["Plan A costs 20 now and 5 per use. Plan B costs 8 per use with no initial fee. At 10 uses, which costs less?",["They cost the same","Plan A, by 10 credits","Plan A, by 20 credits","Plan B, by 10 credits"],1,"A costs 20+50=70; B costs 80."],
  ["Three boxes are labelled Apples, Pears and Mixed. All labels are wrong. Which box should you sample once to identify all three?",["The one labelled Pears","The one labelled Apples","The one labelled Mixed","Any box works"],2,"The Mixed label is wrong, so that box holds just one kind. Its fruit and the other two incorrect labels determine the rest."],
  ["A machine adds 4, then triples. What output comes from input 2?",["12","24","10","18"],3,"(2+4) × 3 = 18."],
  ["Which sentence states a cause rather than just a sequence?",["Training began in May","The training caused the improvement","Scores rose after May","Training ended before June"],1,"The word “caused” claims the training produced the change. “After” describes timing only."],
  ["A group has 80 members. Of them, 60 answered a survey. What percentage responded?",["80%","75%","25%","60%"],1,"60 ÷ 80 × 100 = 75%."],
  ["A report says the evidence is “consistent with” a theory. What is the careful reading?",["The theory is proven beyond all doubt","The theory has been disproved","Every alternative is impossible","The evidence fits, without proving it uniquely"],3,"Compatibility does not establish that only one explanation can fit."],
  ["A workshop holds no more than 18 people. Four groups of 5 arrive. How many people exceed capacity?",["2","5","7","3"],0,"4 × 5 − 18 = 2."],
  ["A scale always reads 2 g too high. It shows 18 g. What is the true mass?",["16 g","36 g","20 g","18 g"],0,"Subtract the known +2 g error."],
  ["“At most four people may enter.” Which number is allowed?",["8","4","6","5"],1,"At most four permits any number up to and including four."],
  ["Two equal-sized groups average 60 and 80 points. What is their combined mean?",["140","60","80","70"],3,"Equal group sizes make the combined mean (60+80) ÷ 2."],
  ["Reflect an up-left arrow across a vertical mirror line. Where does it point?",["Down-left","Down-right","Up-right","Up-left"],2,"A vertical mirror reverses left and right only."],
  ["All LUM are PAV. No PAV are ZET. Which must be true?",["All PAV are LUM","No LUM are ZET","All ZET are LUM","Some LUM are ZET"],1,"The LUM group lies wholly inside PAV, which excludes ZET."],
  ["The group repeats: circle, square, square. What is the seventh shape?",["Square","Triangle","Diamond","Circle"],3,"Positions 1, 4 and 7 begin the repeated group."],
  ["“Some proposals were accepted.” What is guaranteed?",["No proposal was accepted","Exactly half were accepted","At least one proposal was accepted","Every proposal was accepted"],2,"Some establishes at least one, without specifying a total."],
  ["The values are 2, 3, 3, 4 and 18. What is the median?",["6","4","18","3"],3,"The middle value in the sorted list is 3."],
  ["A decision depends on whether demand exceeds 100 units. Which missing fact matters most?",["The supply limit","The cost per unit","Last year’s selling price","The expected demand"],3,"Demand determines whether the decision condition is met."],
  ["A is heavier than B. C is lighter than B. Which is heaviest?",["C","A","They are equal","B"],1,"A > B > C."],
  ["A container holds 0.75 litres. How many millilitres is that?",["75","750","7,500","0.075"],1,"1 litre is 1,000 mL; 0.75 × 1,000 = 750."],
  ["“The group postponed the vote.” Which statement keeps the meaning?",["Everyone voted early","The vote was cancelled forever","The group rejected the proposal","The vote was put off until later"],3,"Postponing changes the timing. It says nothing about the outcome."],
  ["A sensor reads 3 units below the true value. It displays 14. What is the corrected value?",["42","11","14","17"],3,"Add 3 to correct a reading that is 3 too low."],
  ["An arrow points northeast. Turn it 90° clockwise. Where does it point?",["Southeast","Southwest","Northeast","Northwest"],0,"A clockwise quarter-turn changes northeast to southeast."],
  ["Nia finishes before Omar, who finishes before Pia. Who finishes last?",["All tie","Omar","Nia","Pia"],3,"The order is Nia, Omar, Pia."],
  ["A map scale is 1 cm to 2 km. What distance does 3.5 cm represent?",["7 km","14 km","5.5 km","1.75 km"],0,"3.5×2=7 km."],
  ["A glossary explains words. An index helps you find…",["The book’s price","The author’s opinions","The cover’s material","Locations of topics"],3,"An index directs the reader to where topics appear."],
  ["A straight line passes through (0, 2) and (2, 6). What is y when x = 3?",["8","9","6","10"],0,"The slope is (6−2)÷2=2; y=2x+2 gives 8."],
  ["A point at (3, 2) moves 2 units right and 1 unit down. What are its new coordinates?",["(1, 1)","(5, 3)","(5, 1)","(1, 3)"],2,"Right increases x by 2; down decreases y by 1."],
  ["Someone says, “If it rains, we cancel.” The event was cancelled. What can you infer?",["It may or may not have rained","It stayed dry","The rule was broken","It rained"],0,"Rain is one reason to cancel, but the rule does not say it is the only one."],
  ["Alternate adding 2 and multiplying by 2: 3, 5, 10, 12, 24. What comes next?",["48","26","28","30"],1,"The next operation is +2."],
  ["“The plan worked once, so it will always work.” What is the reasoning problem?",["The first success must be false","One success does not establish every future case","A plan can work only once","Past events never provide evidence"],1,"A universal prediction requires more than a single example."],
  ["Why record the method in enough detail for another person to repeat it?",["To ensure everyone gets the same answer","To prevent any criticism","To let others check the result independently","To replace all observations"],2,"Repeatable methods allow independent testing, not guaranteed agreement."],
  ["A task takes 2 hours, then a second takes 3 hours. They cannot overlap. Starting at 09:30, when do they finish?",["13:30","14:30","15:30","12:30"],1,"Sequential duration is 5 hours; 09:30 + 5 hours = 14:30."],
  ["An upward arrow turns 90° clockwise, then reflects across a vertical line. Where does it point?",["Right","Left","Up","Down"],1,"Up turns right, then a vertical mirror sends right to left."],
  ["In 1, 10, 2, 20, 3, 30, the odd positions rise by 1 and even positions by 10. What is the next term?",["31","40","10","4"],3,"The next position is odd, so 3 increases to 4."],
  ["A study finds that two measures rise together. What alone follows?",["One definitely causes the other","Neither can have another cause","They are associated in the data","They will always rise"],2,"Association is observed; causal direction is not established."],
  ["Which action preserves the integrity of an unexpected finding?",["Record it and investigate possible reasons","Hide it without explanation","Replace it with the predicted value","Report only results that fit"],0,"Transparent recording keeps the evidence available for scrutiny."],
  ["A square is rotated through four quarter-turns in the same direction. What is its total rotation?",["360°","180°","270°","90°"],0,"4 × 90° = 360°."],
  ["A team can choose exactly one location: north, south or east. North and east are unavailable. Which remains?",["East","None","North","South"],3,"South is the only location not excluded."],
  ["Apply y = 3x + 1. What is y when x is 5?",["21","18","15","16"],3,"3 × 5 + 1 = 16."],
  ["Which word is closest in meaning to “concise”?",["Brief","Uncertain","Repetitive","Decorative"],0,"Concise means expressing something briefly."],
  ["An experiment changes both temperature and container size. What is hard to identify?",["The names of the variables","Which change caused an observed difference","Whether the containers exist","Whether any readings were recorded"],1,"The two changes are confounded."],
  ["Plan A is faster; Plan B is cheaper. Neither goal is ranked. What is needed to choose between them?",["The relative importance of time and cost","A guarantee that speed never matters","Proof that both are identical","The number of letters in each name"],0,"The criteria conflict, so priorities are needed."],
  ["A label says “at least 12 seats”. Which seat count would break that description?",["12","20","11","15"],2,"At least 12 includes 12 and every larger count, but not 11."],
  ["The mean of 6, 10, 14 and x is 12. What is x?",["14","12","18","16"],2,"Four values must total 48; the known values total 30."],
  ["A policy is defended only because it has always been used. What is still missing?",["A longer policy name","Proof of its age","A list of past titles","Evidence that it serves the current goal"],3,"Tradition alone does not establish present effectiveness."],
  ["A survey has 200 responses, 60% positive. How many are positive?",["60","140","80","120"],3,"200 × 0.60 = 120."],
  ["A mark is in the bottom-left corner of a square. Reflect it across a horizontal line through the centre. Where is it?",["Top-left","Bottom-left","Top-right","Bottom-right"],0,"Horizontal reflection exchanges top and bottom but keeps left and right."],
  ["A library changes its hours and visits rise. Which comparison best checks for a seasonal effect?",["Its own visits one day after the change only","The number of letters in its new timetable","A similar library that kept its hours that season","The designer’s preferred opening time"],2,"A contemporaneous comparison helps separate shared seasonal changes."],
  ["A bag has 18 blue and 12 red tokens. What fraction of all tokens is red?",["2/5","3/5","1/3","2/3"],0,"12 out of 30 simplifies to 2/5."],
  ["A proposal is “feasible” if it is…",["Practical to carry out","Free of all costs","Certain to be popular","Already complete"],0,"Feasible refers to practical possibility, not popularity or zero cost."],
  ["Group A has 16 successes in 20 attempts; B has 18 in 30. Which rate is higher?",["A: 80%","B: 60%","Both: 80%","Both: 70%"],0,"A is 80%; B is 60%."],
  ["Face south. Turn left by 90°. Which direction now?",["North","East","South","West"],1,"From south, a left quarter-turn points east."],
  ["X must happen after Y and before Z. Which order satisfies both rules?",["Y, X, Z","Y, Z, X","Z, X, Y","X, Y, Z"],0,"Y precedes X, and X precedes Z."],
  ["A book costs 24 credits after a 20% discount. What was the original price?",["30 credits","29 credits","28 credits","32 credits"],0,"24 is 80% of 30."],
  ["“This route is shorter, so it will be faster.” Which missing issue matters most?",["The route names","The colour of the map","The date the roads were named","The travel speeds on the routes"],3,"Time depends on speed as well as distance."],
  ["Predicted values are 12, 18 and 24; observations are 13, 17 and 24. What is the total absolute error?",["3","1","0","2"],3,"|13−12|+|17−18|+|24−24|=2."],
  ["Only one option is affordable and meets every required feature. Which is justified by those rules?",["Ignore the required features","Choose an option over budget","Choose the most expensive option","Choose that option"],3,"It is the sole option satisfying the stated constraints."],
  ["Seats are numbered 1 to 5 from left to right. Rae sits at 4. Sol sits two seats to Rae’s left. Which seat is Sol’s?",["5","3","2","1"],2,"4 − 2 = 2."],
  ["A timer reads 2 minutes 30 seconds. How many seconds is that?",["150","120","230","130"],0,"2 × 60 + 30 = 150."],
  ["A box holds 12 red or blue counters. What extra fact would determine the number of red counters?",["The number of blue counters","The counters’ weight","The box’s colour","The shelf’s height"],0,"Subtracting the blue count from 12 gives the red count."],
  ["A website had 1,000 visits from 600 distinct visitors. What is definitely true?",["Exactly 400 visitors returned","Every visitor returned","Someone visited more than once","Nobody visited three times"],2,"One visit each would account for only 600 visits. At least one person must account for more."],
  ["Two offers have identical total cost, speed and quality. Only their labels differ. Based on those criteria, what follows?",["One must have higher quality","The newer label is cheaper","The shorter label must be better","Neither is better on the stated criteria"],3,"All criteria given are equal."],
  ["Some musicians are teachers. Which is guaranteed?",["All teachers are musicians","Some teachers are musicians","All musicians are teachers","No musician teaches"],1,"The stated overlap works in both directions."],
  ["A rule reverses the digits, then adds 1. What does 24 become?",["25","42","52","43"],3,"24 reverses to 42; 42+1=43."],
  ["A map represents a place. A portrait represents a…",["Journey","Person","Direction","Frame"],1,"The relation is a representation and what it depicts."],
  ["Why repeat a measurement under the same conditions?",["To assess variation and reduce reliance on one reading","To avoid recording results","To make every reading identical","To guarantee the desired answer"],0,"Repeated measurements reveal variability; they do not guarantee an outcome."],
  ["A route takes 20 minutes and costs 8 credits; another takes 35 minutes and costs 3. What does the first route buy?",["5 minutes saved for 15 credits","More time and a lower cost","15 minutes saved at no extra cost","15 minutes saved for 5 extra credits"],3,"35−20=15 minutes; 8−3=5 credits."],
  ["A fictional course requires Logic at least 80 and Writing at least 70. Ava has 84/68; Bo 79/90; Cy 82/74. Who qualifies?",["Bo","Ava","Cy","Ava and Cy"],2,"Only Cy satisfies both inequalities."],
  ["A mixture is 1 part dye to 4 parts water. In 50 mL of mixture, how much is dye?",["20 mL","40 mL","12.5 mL","10 mL"],3,"The mixture has five total parts; one fifth of 50 is 10."],
  ["A sign says “Return books by Friday, inclusive.” What is the final day to return them on time?",["Saturday","Thursday","Sunday","Friday"],3,"Inclusive means the named day is part of the allowed period."],
  ["A plan needs 120 credits. Funding provides 45 and 55 credits. What is the shortfall?",["25 credits","10 credits","20 credits","100 credits"],2,"120 − (45 + 55) = 20."],
  ["Two equal-volume samples have masses of 12 g and 18 g. Using density = mass ÷ volume, which is denser?",["The 18 g sample","The 12 g sample","They have equal density","Mass is irrelevant to density"],0,"With equal volume, greater mass means greater density."],
  ["A survey asks only people leaving a cinema whether they enjoy films. What is its main limit?",["The answers must all be false","The sample may overrepresent film fans","The sample includes everyone","Films cannot be studied"],1,"People at a cinema are not a representative sample of the whole population."],
  ["A sample is 40% red counters. There are 80 counters. How many are red?",["20","48","40","32"],3,"80×0.4=32."],
  ["“Only registered guests entered.” What is guaranteed?",["Every registered guest entered","Registration happened after entry","Everyone who entered was registered","No guest was registered"],2,"Only restricts those who entered; it does not say all registered guests did."],
  ["Demand is 70 units. Each full pack contains 12 units, and only whole packs can be ordered. How many packs are needed?",["12","6","7","5"],1,"Five packs hold 60; six hold 72, enough to meet demand."],
  ["A point moves from (1, 2) to (4, 2). What changed?",["It moved 3 units up","It moved 3 units right","It moved 2 units left","It did not move"],1,"x increases by 3 while y stays the same."],
  ["A claim rests on one customer review. What would most strengthen a broad conclusion about customers?",["A larger representative sample","The same review in a larger font","Repeating the claim twice","Removing the review date"],0,"A representative sample gives stronger evidence about a population."],
  ["A reading changes from −3 to 5. How much has it increased?",["15","8","5","2"],1,"5 − (−3) = 8."],
  ["“The hall was nearly empty.” Which detail best matches this description?",["Half the seats were occupied","All 200 seats were occupied","Only three of 200 seats were occupied","There was standing room only"],2,"Three occupied seats out of 200 is a small fraction, which fits nearly empty."],
  ["Team A completes 18 of 20 tasks; Team B completes 24 of 30. Which has the higher completion rate?",["Team B","Team A","The rates cannot be compared","They are equal"],1,"A completes 90%; B completes 80%."],
  ["A sensor always reads 2 units high. It shows 26. The true value falls by 5. What will it show next?",["21","29","19","23"],0,"The fixed offset remains; a true decrease of 5 also lowers the reading by 5."],
  ["Exactly one statement is true. A says “B is true”. B says “A and C are false”. C says “B is false”. Which is true?",["C","None","B","A"],0,"If B were true, A would also be true. So B and A must be false, leaving only C true."],
  ["The gaps increase by 2: 5, 7, 11, 17. What comes next?",["25","23","21","27"],0,"The gaps are 2, 4, 6, then 8; 17+8=25."],
  ["Which pair has the same relationship as seed → plant?",["Leaf → branch","Plant → soil","Egg → bird","Bird → nest"],2,"The first develops into the second."],
  ["A model predicts X under stated conditions, but a valid test finds not-X. What should happen?",["Delete the observation","Reconsider the model or its assumptions","Declare the model proven","Ignore every future test"],1,"A contrary valid observation challenges the prediction."],
  ["Each plan lists cost, then score: A (45, 7), B (55, 9), C (50, 8). Which costs at most 50 and scores at least 8?",["A and C","C only","B only","A only"],1,"Only C meets both the cost and score requirements."],
  ["A rule requires a score of at least 75. Which pair both meet it?",["74 and 81","75 and 81","70 and 75","73 and 74"],1,"Both 75 and 81 are at or above the threshold."],
  ["Every output equals input squared minus 1. What output comes from 4?",["16","15","7","17"],1,"4²−1=15."],
  ["“Our club is popular because all five people I asked like it.” What is the main gap?",["Five people can never like a club","Those five may not represent the wider group","The club must be unpopular","Popularity cannot be discussed"],1,"The sample may not justify a broad claim."],
  ["A chart shows 45 visits on Monday and 60 on Tuesday. How many more visits were on Tuesday?",["15","105","25","45"],0,"60 − 45 = 15."],
  ["Which operation changes a shape’s size while keeping its proportions?",["Uniform scaling","Reflection only","Rotation only","Translation only"],0,"Uniform scaling changes every length by the same factor."],
  ["Only X, Y and Z are scheduled. X and Y must both precede Z; their own order is unspecified. Which is guaranteed?",["X and Y are simultaneous","Y is first","Z is last","X is first"],2,"With only X, Y and Z, both preceding Z makes Z last; X and Y may swap."],
  ["A team completes 24 tasks in 6 hours at a constant rate. How many tasks per hour?",["3","4","8","6"],1,"24 ÷ 6 = 4."],
  ["One explanation fits the observations. What would justify ruling out all alternatives?",["Evidence excluding those alternatives","Giving it a shorter name","Repeating the same explanation","Knowing who suggested it first"],0,"A fit alone is not proof of uniqueness."],
  ["One trial has 30 successes in 40 attempts. A second trial has 21 in 30. Which has the higher success rate?",["Both have 70%","Both have 75%","The second trial","The first trial"],3,"The first has 75%; the second has 70%."],
  ["Two plans give the same stated benefit. A costs 30 credits; B costs 45. If cost is the only other criterion, which is better?",["Neither can be compared","The more expensive one by definition","B","A"],3,"Equal benefit and lower cost favour A under the stated criterion."],
  ["A report names its source, date and sample size. What does this primarily help a reader do?",["Check how the claim was produced","Guarantee the sample is unbiased","Ignore the original data","Prove every claim is true"],0,"Transparency supports scrutiny but does not guarantee accuracy."],
  ["A sample has mass 24 g and volume 8 cm³. Using density = mass ÷ volume, what is its density?",["32 g/cm³","16 g/cm³","3 g/cm³","192 g/cm³"],2,"24 ÷ 8 = 3."],
  ["A seller says a product is reliable because it is expensive. What link is missing?",["Evidence connecting its price to reliability","The date of the next holiday","The exact lettering on its label","Proof that every product is cheap"],0,"Price alone does not establish reliability."],
  ["A sample contains 2, 2, 3, 5 and 8. Replace 8 with 80. Which statistic increases?",["Mode","Median","Minimum","Mean"],3,"The sum rises while the count stays the same. The middle value, most common value and minimum do not change."],
  ["A study changes both the price and the packaging, then sales rise. Which conclusion is warranted?",["Packaging caused the whole rise","Both changes had equal effects","Their separate effects are not established","Price had no effect"],2,"Changing both together does not isolate their individual contributions."],
  ["If a switch is on, its light is on. The light is off. What follows?",["The room is empty","The switch is on","The switch is off","The light must be broken"],2,"The contrapositive excludes the switch being on."],
  ["A box and a book together weigh 900 g. The book weighs twice as much as the box. How heavy is the book?",["300 g","450 g","600 g","750 g"],2,"The combined weight represents three equal parts. The book accounts for two, or 600 g."],
  ["An experiment can produce evidence that would refute a claim. What does that make the claim?",["Automatically true","Testable in that experiment","Impossible to discuss","Automatically false"],1,"The possibility of disconfirming evidence makes it testable."],
  ["A researcher assigns subjects to groups by chance. What is the main purpose?",["To remove the need for a comparison","To reduce systematic allocation differences","To choose only favourable results","To make all outcomes identical"],1,"Random assignment limits allocation bias."],
  ["Move 4 squares left, then 6 right. Where are you relative to the start?",["2 squares left","10 squares right","At the start","2 squares right"],3,"−4 + 6 = 2."],
  ["Which observation disproves “Every delivery arrived before noon”?",["One arrived at 11:59","One delivery arrived at 13:00","Most arrived at 10:00","Two arrived at 09:00"],1,"A single arrival after noon is a counterexample."],
  ["A plan costs 8 credits per week plus a one-time fee of 12 credits. What is the total for 4 weeks?",["32 credits","44 credits","80 credits","48 credits"],1,"4 × 8 + 12 = 44."],
  ["A report calls a result “tentative”. How should it be treated?",["As unanimous","As provisional","As impossible","As permanent"],1,"Tentative means not yet final or certain."],
  ["A new result conflicts with earlier results. What is the most useful next step?",["Discard it because it is new","Change the numbers to match","Check methods and seek replication","Discard all earlier results immediately"],2,"Method checking and replication investigate the disagreement."],
  ["Choose the cheapest plan that finishes within 3 days. A costs 40 and takes 4 days; B costs 60 and takes 3; C costs 80 and takes 2. Which wins?",["B","C","A","All are equally suitable"],0,"A misses the deadline; B is the cheaper of the two valid options."],
  ["No green cards are valid. This card is valid. What must be true?",["It is green","It is blue","It is not green","It is new"],2,"A valid card cannot belong to the invalid green group."],
  ["Three consecutive whole numbers add up to 72. What is the smallest?",["25","22","24","23"],3,"The middle number is the mean, 72 ÷ 3 = 24. One less gives 23."],
  ["Which word is the opposite of “expand”?",["Extend","Increase","Shrink","Enlarge"],2,"Shrink reverses the change described by expand."],
  ["To test whether light affects plant growth, which factor should you deliberately vary?",["Every growing condition at once","The final measured height","The amount of light","The plant labels only"],2,"Light is the independent variable named in the question."],
  ["Move 2 units north, 3 east, then 2 south. Where are you relative to the start?",["At the start","2 units north","3 units west","3 units east"],3,"North and south cancel; 3 east remains."],
  ["Of 60 people, 40 use A, 35 use B, and everyone uses at least one. How many use both?",["35","25","15","5"],2,"40 + 35 − 60 = 15."],
  ["A length is 1.5 metres. How many centimetres is that?",["1,500","150","15","105"],1,"1 metre is 100 cm; 1.5 × 100 = 150."],
  ["“Keeping the library open for extra hours will allow more visits.” Which assumption directly supports this?",["Every visitor reads fiction","Some people would use the extra hours","All books are new","The library has two floors"],1,"Extra opening hours need additional potential use to increase visits."],
  ["A predicted value is 20, and the observed value is 23. What is the absolute error?",["20","3","−3","43"],1,"Absolute error is |23−20|=3."],
  ["You spend an hour on Plan A instead of Plan B. What is the opportunity cost?",["The benefit you give up from Plan B","A guaranteed financial loss","The cost of both plans combined","Every past expense"],0,"Opportunity cost is the value of the best alternative forgone."],
  ["A pass requires both a photo and a signature. Jo supplies a photo only. What is true?",["The pass must be issued","A signature is optional","The requirements are not yet met","Jo supplied neither item"],2,"Both items are required; one is missing."],
  ["One third of a tank is full. Adding 18 litres fills it to five sixths. What is the capacity?",["36 litres","54 litres","30 litres","24 litres"],0,"The increase is 5/6 − 2/6 = 1/2. If half holds 18 litres, the whole tank holds 36."],
  ["Which sentence reports a measurement rather than an opinion?",["The table is 120 cm long","The table looks elegant","The table is the best","The table feels welcoming"],0,"A stated length is a measurement."],
  ["Which is interpolation?",["Predicting beyond all measured points","Changing a unit label only","Deleting an unusual point","Estimating between two measured points"],3,"Interpolation estimates within the observed range."],
  ["A recommendation requires reliable demand data and an affordable plan. The plan is affordable; the demand data are missing. What should the conclusion be?",["The recommendation is certainly wrong","The recommendation is not yet established","Affordability proves demand","Both conditions have been met"],1,"One required condition remains unverified."],
  ["Exactly one of two switches must be on. Switch A is on. What must be true of B?",["It is broken","It has been removed","It is on","It is off"],3,"Exactly one on excludes B being on when A is on."],
  ["Starting at 3, add 2 then double to get each next term. What comes immediately after 10?",["20","24","12","22"],1,"(10 + 2) × 2 = 24."],
  ["Which word turns “This material absorbs water” into a statement of possibility rather than certainty?",["Never","Definitely","May","Always"],2,"“This material may absorb water” leaves open whether it actually will."],
  ["A target is 90 tasks. The team completes 28, 31 and 26. How many more are needed?",["6","4","5","15"],2,"28+31+26=85; 90−85=5."],
  ["A fair test supports a claim once. Which conclusion is most careful?",["It proves the claim under every possible condition","It eliminates every alternative explanation","It provides supporting evidence, with further testing still useful","It makes measurement unnecessary"],2,"One valid result supports a claim without establishing every possible case."],
  ["A meeting needs both a room and a speaker. The room is confirmed, but no speaker is confirmed. What is true?",["One requirement remains unconfirmed","Both requirements are confirmed","A speaker is unnecessary","The meeting has already happened"],0,"Only the room requirement is confirmed."],
  ["A sequence starts at 1 and repeatedly doubles then adds 1. Which is its fourth term?",["8","15","7","16"],1,"The terms are 1, 3, 7, 15."],
  ["“The same total work can be finished sooner by adding staff.” Which assumption is needed?",["All staff have identical names","The deadline has already passed","The extra staff can contribute useful work","The work has already finished"],2,"Additional staff must increase useful capacity for the claim to hold."],
  ["A chart’s vertical axis starts at 95. Bars at 100 and 105 look very different. How much higher is 105 than 100 as a percentage of 100?",["10%","100%","5%","50%"],2,"Compare the actual values, not the visible bar heights. The difference is 5 out of 100."],
  ["Move 3 units east, 2 north, 1 west and 2 south. Where do you finish relative to the start?",["At the start","2 units east","2 units west","4 units east"],1,"Vertical moves cancel; horizontal displacement is 3−1=2 east."],
  ["Two teams try different tools but also receive different training. Why is comparison difficult?",["Tools never affect outcomes","Training could also affect the outcome","Both tools must be identical","The larger team must win"],1,"The tool and training differences are competing explanations."],
  ["A reader covers 30 pages a day. How many pages remain in a 240-page book after 5 days?",["90","120","110","100"],0,"240 − 5 × 30 = 90."],
  ["In “The path was steep; nevertheless, we continued,” what does “nevertheless” signal?",["A contrast","A definition","An example","A list of steps"],0,"Continuing despite the steep climb contrasts with the expectation of stopping."],
  ["Which is a testable prediction?",["The treated sample will grow at least 2 cm taller over 14 days","The idea feels right","The result will be interesting","The sample will be more impressive"],0,"It specifies a measurable outcome and time."],
  ["A 10-minute setup and a 15-minute download can run together. A 4-minute check must wait for both. What is the shortest total time?",["25 minutes","14 minutes","29 minutes","19 minutes"],3,"Start both at once. The slower task takes 15 minutes, then the check adds 4."],
  ["Which best tests whether a new queue system reduces waiting time?",["Compare similar queues with and without it","Count staff on the busiest day","Ask its designer to predict the wait","Compare the total number of visitors"],0,"A comparable outcome measurement addresses the actual claim."],
  ["A session begins at 14:35 and lasts 1 hour 45 minutes. When does it finish?",["16:20","16:10","16:30","16:00"],0,"14:35 + 1:45 = 16:20."],
  ["A claim is described as “plausible”. What does that mean?",["It has been proven","It is necessarily false","It could reasonably be true","Everyone accepts it"],2,"Plausibility is reasonableness, not proof."],
  ["A reading is 12 at minute 0 and 20 at minute 4. What is the average increase per minute?",["4","8","5","2"],3,"(20−12) ÷ 4 = 2."],
  ["A rectangular garden is 9 m long and 6 m wide. A 2 m gate needs no fencing. How much fencing is needed?",["52 m","13 m","30 m","28 m"],3,"The perimeter is 2 × (9 + 6) = 30 m. Subtract the 2 m gate."],
  ["A room is available only after 14:00. Which start time is allowed?",["14:30","13:30","12:00","09:00"],0,"Only 14:30 is later than 14:00."],
  ["Each term is tripled: 2, 6, 18, 54. What comes next?",["108","144","216","162"],3,"54 × 3 = 162."],
  ["A timetable gives a start but no finish. Which fact would let you find the finish?",["The room number","The speaker’s initials","The duration","The ticket colour"],2,"Adding duration to the start time gives the finish."],
  ["A store had 50 orders on Monday and 80 on Tuesday. Ten orders on each day were late. Which day had the lower late rate?",["The late rates are unknown","Tuesday","The rates were equal","Monday"],1,"Monday had 10/50 = 20% late. Tuesday had 10/80 = 12.5% late."],
  ["Starting at 2, repeat “add 3, then double”. What is the third term?",["20","10","26","16"],2,"The terms are 2, 10, 26."],
  ["Every sealed envelope has a stamp. This envelope has a stamp. What can you conclude about whether it is sealed?",["It must be sealed","It has no contents","It must be open","That is not determined"],3,"A stamp is necessary under the rule, but not sufficient to prove sealing."],
  ["The ratio of red to blue beads is 2:3. There are 25 beads in total. How many are red?",["20","10","15","5"],1,"There are five ratio parts, each worth five beads; red gets two parts."],
  ["“Neither the red nor the blue line runs on Sundays.” Which statement follows?",["Only the blue line runs","No trains run on any day","Both lines are out of service on Sundays","Only the red line runs"],2,"Neither excludes both named lines, but only for the stated day."],
  ["A rate changes from 10% to 15%. What is the increase in percentage points?",["50","150","5","15"],2,"15 − 10 = 5 percentage points; the relative increase is 50%."],
  ["A cube has opposite faces A–D, B–E and C–F. If A is on top, which face is on the bottom?",["C","B","F","D"],3,"The bottom is opposite the top, and A is paired with D."],
  ["Ava, Bo and Cy each took a different fruit. Ava took neither the pear nor the plum. Bo took the pear. Who took the plum?",["Ava","Bo","Cy","It cannot be determined"],2,"Ava cannot have the plum and Bo already has the pear. That leaves Cy."],
  ["An object moves 150 metres in 30 seconds at a constant speed. What is its speed?",["5 m/s","3 m/s","45 m/s","30 m/s"],0,"150÷30=5 metres per second."],
  ["An account is “ambiguous” when it…",["Is necessarily false","Contains no words","Gives exactly one clear meaning","Allows more than one interpretation"],3,"Ambiguity permits multiple meanings."],
  ["To test how light affects plant growth, which outcome should you measure?",["The name of the experiment","The planned lamp setting","The researcher’s prediction only","Growth over the same period"],3,"Growth is the response whose relationship with light is being tested."],
  ["A shape is reflected across the same mirror line twice. Where does it end?",["Twice as large","Rotated by 90°","Always upside down","In its original position and orientation"],3,"Applying the same reflection twice reverses the first reflection."],
  ["A quantity rises by 20%, then falls by 20%. Starting at 100, where does it finish?",["104","100","80","96"],3,"100 × 1.2 × 0.8 = 96."],
  ["A count rises from 80 to 100. What is the percentage increase?",["20%","125%","80%","25%"],3,"20÷80×100=25%."],
  ["Which is a counterexample to “Every square number is even”?",["16","9","4","36"],1,"9 = 3² and is odd."],
  ["Two groups of plants receive different light levels. What should stay the same for a fair comparison?",["The light levels","Water, soil and plant type","The result of each measurement","Their final growth"],1,"Other relevant growing conditions should be controlled."],
  ["A shelf is 96 cm wide. Each book is 4 cm thick. You want to leave 12 cm empty. How many books fit?",["24","21","18","22"],1,"The usable width is 96 − 12 = 84 cm. Divide by 4 cm per book."],
  ["Three talks occupy Monday, Tuesday and Wednesday. History is before Music; Music is before Art. When is Music?",["Tuesday","It cannot be determined","Monday","Wednesday"],0,"Music must sit between History and Art."],
  ["A tile pattern has 1, 4, 9 and 16 tiles in successive squares. How many tiles are added to form the next square?",["9","25","5","8"],0,"The next square has 5 × 5 = 25 tiles. Only 25 − 16 = 9 are new."],
  ["“Not all entries were complete.” What must be true?",["Every entry was complete","At least one entry was incomplete","Exactly half were incomplete","No entry was complete"],1,"Not all means at least one exception."],
  ["Readings range from 4 to 19. What is the range?",["23","19","15","4"],2,"Range is maximum minus minimum: 19−4=15."],
  ["A printer can print only one job at a time. Jobs take 8, 3 and 5 minutes. Which order finishes two jobs soonest?",["3, 5, 8","8, 3, 5","3, 8, 5","5, 8, 3"],0,"The two shortest jobs take 8 minutes together. Each other listed pair takes at least 11."],
  ["A rule requires both A and B. A is present, B is absent. Is the rule satisfied?",["Yes","No","Only if A is repeated","Only if A came first"],1,"A conjunction requires both conditions."],
  ["Six identical machines finish a job in 4 hours. With equal constant rates, how long would three machines take?",["6 hours","2 hours","8 hours","12 hours"],2,"The job takes 24 machine-hours; 24 ÷ 3 = 8."],
  ["A survey says most respondents agree. What should you inspect before generalising to a city?",["How many pages the report has","Whether the paper is glossy","How respondents were selected","Whether the title is short"],2,"Selection determines how well the sample represents the city."],
  ["Two things change together in a study. What does that alone establish?",["A definite cause","A permanent law","An association","No alternative explanation"],2,"Co-variation alone does not identify causality."],
  ["A trial can be expanded later if it works. Which feature makes that possible?",["The full budget is spent immediately","The outcome is certain","The trial cannot be changed","The plan allows a staged commitment"],3,"A staged commitment preserves the option to expand after learning."],
  ["All urgent messages are flagged. This message is not flagged. Under the rule, what follows?",["It is not urgent","It must be urgent","It was sent yesterday","It has been read"],0,"An urgent message would have a flag; the flag is absent."],
  ["A price rises from 50 credits to 60 credits. What is the percentage increase?",["20%","16%","10%","25%"],0,"The increase of 10 is 20% of the original 50."],
  ["A decision is “reversible”. What does that mean?",["It cannot be explained","It can be undone","It is always correct","It must be repeated"],1,"Reversible means capable of being reversed."],
  ["A poll allowed multiple choices. Tea got 65% and coffee 55%. What is the smallest possible share that chose both?",["20%","55%","10%","35%"],0,"The two groups sum to 120%. At least 20 percentage points must overlap."],
  ["You need 14 batteries. Packs of 4 cost 5 credits and packs of 6 cost 7. Which order meets the target at the lowest cost?",["Four packs of 4","Two packs of 6","One pack of 6 and two of 4","Three packs of 6"],2,"The mixed order gives 14 for 17 credits. Two six-packs fall short, and the other qualifying options cost 21 and 20."],
  ["Every approved proposal has a budget. This proposal is approved. What must it have?",["A profit","A budget","Exactly two authors","A new building"],1,"The proposal meets the stated condition for every approved proposal."],
  ["A rectangular area is 6 m by 4 m. Both lengths double. What is the new area?",["24 m²","96 m²","48 m²","192 m²"],1,"The new lengths are 12 and 8; their product is 96."],
  ["A thermometer measures temperature. A ruler measures…",["Time","Mass","Length","Sound"],2,"Both objects are instruments for measuring the named quantity."],
  ["A result fits two different explanations. What kind of test would best distinguish them?",["One where they predict different outcomes","One with no measurements","One where both predict exactly the same outcome","One chosen for its name"],0,"Divergent predictions allow discriminating evidence."],
  ["A mark is at the top-right of a square. Rotate the square 180°. Where is the mark?",["Top-left","Bottom-right","Bottom-left","Top-right"],2,"A half-turn sends a corner to its opposite."],
  ["Only P, Q or R can be chosen. P is excluded. Choosing Q would require a permit, but no permit exists. What remains?",["Q","P","P and Q","R"],3,"Both P and Q are excluded by the stated conditions."],
  ["A pump moves 18 litres in 3 minutes at a constant rate. How much moves in 5 minutes?",["36 litres","24 litres","90 litres","30 litres"],3,"18÷3=6 litres per minute; 6×5=30."],
  ["A headline says “Visits doubled”. Which detail is needed to know the numerical increase?",["The entrance colour","The headline’s font","The reporter’s age","The original number of visits"],3,"Doubling adds the original count, which has not been stated."],
  ["Sorted readings are 3, 4, 8, 9 and 11. What is the median?",["7","8","9","4"],1,"The middle of five sorted readings is the third value."],
  ["One ticket costs 7 credits. A day pass costs 25 and covers any number of trips. From how many trips is the pass cheaper?",["3","2","5","4"],3,"Three tickets cost 21, less than the pass. Four cost 28, more than the pass."],
  ["Choose two projects for at most 10 credits. A costs 7, B costs 4 and C costs 3. Which options fit?",["A and C, or B and C","Every pair","No pair","Only A and B"],0,"A+C=10 and B+C=7; A+B=11 is over budget."],
  ["A value doubles, then 6 is added, giving 30. What was the original value?",["12","18","15","9"],0,"(30 − 6) ÷ 2 = 12."],
  ["Of 100 people, 70 use a library and 50 attend tutorials. Can you tell exactly how many do both?",["No, more information is needed","Yes, it is exactly 70","Yes, it is exactly 20","Yes, it is exactly 50"],0,"The overlap can range from 20 to 50, depending on how many do neither."],
  ["A graph shows a measured quantity rising with time. Which conclusion goes beyond the graph alone?",["The quantity changed","A trend is visible","Later readings are higher","Time itself caused the rise"],3,"The graph shows association with time, not the causal mechanism."],
  ["Rotate a right-pointing arrow 90° anticlockwise. Where does it point?",["Left","Up","Right","Down"],1,"An anticlockwise quarter-turn takes right to up."],
  ["Three reports are due in order: A before B, and B before C. Which must come first?",["A","B and C together","C","B"],0,"The conditions require A, then B, then C."],
  ["Every term is the sum of the previous two: 2, 3, 5, 8. What comes next?",["16","13","10","11"],1,"5 + 8 = 13."],
  ["Which is the clearest summary of “The cheaper plan saves money but takes longer”?",["It costs more but is faster","Both plans take the same time","It trades lower cost for more time","It is cheaper and faster"],2,"The sentence explicitly presents a cost-versus-time trade-off."],
  ["Weekly visitors are 20, 30 and 40. What is the mean?",["90","35","20","30"],3,"(20 + 30 + 40) ÷ 3 = 30."],
  ["A team has already paid a non-refundable fee. What should guide whether to continue now?",["The original name of the plan","The fee alone, regardless of outcomes","Only the money already lost","The future benefits and future costs"],3,"A sunk payment cannot change; the current choice concerns future consequences."]
];
const total = paper.length;
const passMark = Math.ceil(total * 0.7);
const exam = document.querySelector("#exam");
const modal = document.querySelector("dialog");
const landing = exam.innerHTML;
history.scrollRestoration = "manual";
// An empty array means the opening ad was completed, even before answer one.
const saved = history.state?.harvard250;
const started = Array.isArray(saved) && saved.length <= total &&
  saved.every(choice => Number.isInteger(choice) && choice >= 0 && choice < 4);
const answers = started ? saved : [];
const correct = i => answers[i] === paper[i][2];
const restart = '<button class="minor" data-action="restart">Restart the test</button>';
let pending = false;
let displaySlot;

function requestDisplay() {
  const container = document.querySelector(".question-ad");
  const gpt = window.googletag ||= {cmd: []};
  const deadline = Date.now() + 12000;
  gpt.cmd.push(function whenEnabled() {
    if (!container.isConnected || pending || Date.now() >= deadline) return;
    // Assertive Yield enables PubAds. Don't change its page-wide settings.
    if (!gpt.pubadsReady) {
      setTimeout(whenEnabled, 50);
      return;
    }
    const sizes = [[336,280],[300,250],[320,100],[320,50],[300,100],[300,50],[250,250],[234,60],[200,200]]
      .filter(([width]) => width <= container.clientWidth);
    if (!sizes.length) return;
    const service = gpt.pubads();
    displaySlot = gpt.defineSlot("/22677279144/display", sizes, "harvard-display");
    if (!displaySlot) return;
    displaySlot.setConfig({
      collapseDiv: "BEFORE_FETCH",
      safeFrame: {allowOverlayExpansion:false, allowPushExpansion:false}
    });
    displaySlot.addService(service);
    gpt.display("harvard-display");
    const manual = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
      ?? service.isInitialLoadDisabled?.();
    if (manual) service.refresh([displaySlot]);
  });
}

function saveAttempt() {
  history.replaceState({...history.state, harvard250: answers}, "");
}

function render(html, screen = "play") {
  exam.className = screen;
  exam.innerHTML = html;
  window.scrollTo(0, 0);
}

function question() {
  const n = answers.length;
  const [prompt, choices] = paper[n];
  render(`<section class="question">
    <div class="card prompt">
    <div class="question-top"><span class="tag">${skills[skillIndex(n)]}</span>
      <span class="counter">Question ${n+1}</span></div>
    <h1>${prompt}</h1>
    </div>
    <div class="question-ad"><div id="harvard-display"></div></div>
    <div class="choices">
    ${choices.map((choice, i) => `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`).join("")}
    </div>
  </section>${restart}`, "play testing");
  requestDisplay();
}

function result() {
  const scores = skills.map(() => 0);
  answers.forEach((_,i) => { if (correct(i)) scores[skillIndex(i)]++; });
  const score = scores.reduce((sum, n) => sum + n, 0);
  const grade = ["F","F","F","F","F","E","D","C","B","A","A+"][Math.floor(10 * score / total)];
  const pass = score >= passMark;
  render(`<section class="card result ${pass ? "pass" : ""}">
    <div class="grade">${grade}<small>Grade</small></div>
    <div><small>Your test result</small><h1>${pass ? "Pass" : "Not yet"}</h1>
    <p><strong>${score} out of ${total} correct.</strong> Pass mark: ${passMark}/${total}.</p></div>
  </section>
  <section class="card scores"><small>Skill by skill</small><h2>Your Scores</h2>
    ${skills.map((skill,i) => `<div>${skill}<b>${scores[i]}/${total / skills.length}</b></div>`).join("")}
  </section>
  <details class="card key"><summary>Review answers</summary></details>
  <button class="minor" data-action="restart">Take the test again</button>`);
  const key = exam.querySelector(".key");
  key.addEventListener("toggle", () => {
    key.insertAdjacentHTML("beforeend", paper.map(([prompt, choices, answer, why], i) => `<section>
      <small>${i+1}. ${skills[skillIndex(i)]}</small><h3>${prompt}</h3>
      ${correct(i) ? "" : `<p class="wrong">✕ Your answer: ${choices[answers[i]]}</p>`}
      <p class="right">✓ ${correct(i) ? "Your answer" : "Correct answer"}: ${choices[answer]}</p>
      <p>${why}</p></section>`).join(""));
  }, {once:true});
}

const loadRewards = () => import("./reward.js?v=5");
function prepareAd() {
  loadRewards().then(({preloadReward}) => {
    if (exam.classList.contains("landing")) preloadReward();
  }).catch(() => {}); // Start can still request an ad if preloading fails.
}

async function start() {
  pending = true;
  document.querySelector("#ad-error")?.remove();
  modal.querySelector("h2").textContent = "Preparing your test…";
  try {
    modal.showModal();
    const {reward} = await loadRewards();
    if (modal.open && await reward(modal)) {
      saveAttempt();
      location.reload();
      return;
    }
  } catch {
    modal.close();
    const status = document.createElement("p");
    status.id = "ad-error";
    status.textContent = "No ad available right now. Please try again.";
    exam.querySelector(".start").after(status);
  }
  pending = false;
}

exam.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || pending) return;
  const {action, choice} = button.dataset;
  if (action === "start") start();
  else if (action === "restart") {
    if (displaySlot) {
      window.googletag.destroySlots([displaySlot]);
      displaySlot = null;
    }
    answers.length = 0;
    history.replaceState({...history.state, harvard250: null, harvardQuizStart: false}, "");
    render(landing, "landing");
    prepareAd();
  } else if (choice !== undefined) {
    pending = true;
    answers.push(Number(choice));
    saveAttempt();
    button.classList.add("picked");
    button.querySelector("b").textContent = "✦";
    exam.querySelectorAll("button").forEach(el => el.disabled = true);
    setTimeout(() => location.reload(), 300);
  }
});

if (started) {
  if (answers.length === total) result();
  else question();
} else prepareAd();
document.documentElement.classList.remove("resuming-exam");
