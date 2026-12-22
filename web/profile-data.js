// Work Style Profile: questions, scoring, style write-ups and pairing rules.
// Original content written for Motion PMG. Four styles on two axes:
//   pace  (fast and assertive  vs  steady and measured)
//   focus (tasks and results   vs  people and relationships)
// P Pioneer  = fast + task      C Connector = fast + people
// A Anchor   = steady + people  R Architect = steady + task
// Loaded by the survey page and the dashboard. sync.sh copies the scoring part into the survey server function.

export const STYLE_KEYS = ["P", "C", "A", "R"];

// Each item: four statements, one per style. The person picks the one MOST like them and the one LEAST like them.
// Statements are listed here in P, C, A, R order; ORDER below shuffles how they are shown.
const RAW = [
  ["I like to take charge when a decision needs to be made.", "I can get a room talking and laughing quickly.", "I'm the one people count on to keep things calm.", "I double-check the details before I call something done."],
  ["I'd rather move fast and fix mistakes than wait.", "I get energy from meeting new people.", "I like a predictable routine I can settle into.", "I want to understand the rules before I start."],
  ["I say what I think, even when it's uncomfortable.", "I usually see the bright side of a setback.", "I'm patient when others need more time.", "I ask a lot of questions before I agree to something."],
  ["Competition brings out my best work.", "I like to be recognized when I do something well.", "I like knowing my work helps the team.", "I take pride in getting things exactly right."],
  ["I push back when a plan is moving too slowly.", "I win people over by getting them excited.", "I'll go along with a plan to keep the peace.", "I win people over with facts and numbers."],
  ["I set high goals and go after them hard.", "I'd rather brainstorm ideas than work out the details.", "I finish what I start, even when it's tedious.", "I like to map out the steps before I begin."],
  ["When things go wrong, I take control.", "When things go wrong, I rally people and keep spirits up.", "When things go wrong, I support whoever is struggling.", "When things go wrong, I look for the root cause."],
  ["Long explanations make me impatient.", "Repetitive tasks bore me quickly.", "Sudden changes make me uneasy.", "Sloppy work frustrates me."],
  ["Direct", "Talkative", "Easygoing", "Thorough"],
  ["Decisive", "Enthusiastic", "Loyal", "Accurate"],
  ["Competitive", "Spontaneous", "Cooperative", "Methodical"],
  ["Bold", "Charming", "Calm", "Logical"],
  ["I want to own my results and be judged on them.", "I want work with a lot of contact with people.", "I want a stable team I can count on.", "I want clear standards and a way to check quality."],
  ["In meetings, I want to get to the decision.", "In meetings, I like to share stories and ideas.", "In meetings, I listen more than I talk.", "In meetings, I want the agenda and the numbers."],
  ["I'm comfortable taking a big risk for a big reward.", "I trust my gut about people.", "I'd rather stick with what's proven.", "I weigh the pros and cons carefully before acting."],
  ["I'd rather lead than follow.", "I'd rather collaborate than work alone.", "I'd rather help than be in the spotlight.", "I'd rather work on something complex by myself."],
  ["Give me bad news straight, then tell me what's next.", "Give me bad news gently and keep it positive.", "Give me bad news with time to take it in.", "Give me bad news with all the facts so I can understand it."],
  ["Winning and results motivate me.", "Fun and being part of the group motivate me.", "Security and being appreciated motivate me.", "Doing quality work and being right motivate me."],
  ["People sometimes find me pushy.", "People sometimes find me disorganized.", "People sometimes find me too accommodating.", "People sometimes find me too critical."],
  ["I make decisions quickly.", "I make decisions based on how people will feel.", "I make decisions after talking them over with people I trust.", "I make decisions after researching every option."],
  ["I enjoy jumping in to solve a crisis.", "I enjoy networking and building relationships.", "I enjoy helping others get their work done.", "I enjoy organizing systems and processes."],
  ["Determined", "Outgoing", "Patient", "Precise"],
  ["Independent", "Expressive", "Supportive", "Cautious"],
  ["With an upset customer, I take charge and resolve it fast.", "With an upset customer, I win them back over.", "With an upset customer, I listen until they feel heard.", "With an upset customer, I walk them through the facts and the policy."],
];
// Display order per item (indexes into P,C,A,R), fixed so every respondent sees the same layout.
const ORDER = ["CARP", "RPAC", "ARCP", "PRCA", "ACPR", "RCAP", "CPRA", "APRC", "RACP", "CRPA", "PACR", "ARPC", "RCPA", "CAPR", "PCRA", "ACRP", "RPCA", "CRAP", "APCR", "PRAC", "CARP", "RAPC", "ACPR", "PCAR"];
export const ITEMS = RAW.map((s, i) => ORDER[i].split("").map((k) => ({ style: k, text: s[STYLE_KEYS.indexOf(k)] })));
export const ITEM_COUNT = ITEMS.length;

// answers: array of {m: index of MOST, l: index of LEAST} in display order. Returns null when invalid.
export function score(answers) {
  if (!Array.isArray(answers) || answers.length !== ITEM_COUNT) return null;
  const raw = { P: 0, C: 0, A: 0, R: 0 };
  for (let i = 0; i < ITEM_COUNT; i++) {
    const a = answers[i];
    if (!a || !Number.isInteger(a.m) || !Number.isInteger(a.l) || a.m === a.l || a.m < 0 || a.m > 3 || a.l < 0 || a.l > 3) return null;
    raw[ITEMS[i][a.m].style] += 1;
    raw[ITEMS[i][a.l].style] -= 1;
  }
  // -24..24 -> 0..100
  const pct = {};
  for (const k of STYLE_KEYS) pct[k] = Math.round(((raw[k] + ITEM_COUNT) / (2 * ITEM_COUNT)) * 100);
  const ranked = [...STYLE_KEYS].sort((a, b) => raw[b] - raw[a] || STYLE_KEYS.indexOf(a) - STYLE_KEYS.indexOf(b));
  const primary = ranked[0];
  // Secondary counts only when it is clearly present (above the midpoint and close to the top style).
  const secondary = raw[ranked[1]] > 0 && raw[ranked[0]] - raw[ranked[1]] <= 8 ? ranked[1] : null;
  // Axes, -1..1: pace >0 = fast, focus >0 = task
  const tot = ITEM_COUNT * 2;
  const pace = (raw.P + raw.C - raw.A - raw.R) / tot;
  const focus = (raw.P + raw.R - raw.C - raw.A) / tot;
  return { raw, pct, primary, secondary, pace: +pace.toFixed(3), focus: +focus.toFixed(3) };
}

export const STYLES = {
  P: {
    name: "Pioneer", color: "#C8463B", tagline: "Fast, direct, results first",
    overview: "Pioneers are driven by results. They decide quickly, take charge when nobody else will, and keep pushing until the goal is hit. They are at their best with a clear target, room to run and a problem to solve. They can come across as blunt or impatient, and they may move before everyone is on board.",
    strengths: ["Makes decisions quickly, even with incomplete information", "Takes ownership and drives results", "Comfortable with conflict and hard conversations", "Steps up in a crisis", "Sets ambitious goals"],
    blindspots: ["Can steamroll quieter people", "Skips the details and the follow-through", "Impatient with process and long explanations", "May overlook how decisions land with people"],
    stress: "Under pressure, Pioneers get more controlling and short-tempered. They take over, cut people off and push harder.",
    motivators: ["Clear goals and visible results", "Authority to make decisions", "Challenges and competition", "Speed and minimal red tape"],
    drains: ["Micromanagement", "Slow decisions and endless meetings", "Feeling that they've lost control"],
    environment: "Autonomy, clear targets, a fast pace and authority that matches the responsibility.",
    bestBoss: { styles: ["C", "A"], text: "Works best for a boss who sets the goal, then gets out of the way. A Connector boss gives them freedom and energy. An Anchor boss gives them steady backing. Clashes most with another Pioneer (two people steering) or an Architect who checks every step." },
    bestPeers: { styles: ["R", "C"], text: "Pairs well with an Architect who catches the details they skip, and with a Connector who brings people along. Needs an Anchor teammate to slow down long enough to keep the team with them." },
    asLeader: "Leads from the front with high standards and fast decisions. Should slow down to explain the why, listen before deciding and recognize effort, not just outcomes.",
    communicate: {
      do: ["Get to the point. Lead with the bottom line.", "Bring options and a recommendation, not just problems.", "Be confident and direct. Disagree openly if you need to.", "Focus on results, timelines and what's next.", "Respect their time. Short emails, short meetings."],
      dont: ["Ramble or over-explain", "Bring vague problems without a proposal", "Take bluntness personally", "Try to control how they do the work"],
    },
    workWith: ["Agree on the goal and the deadline, then give them room.", "Give them decisions to own, not tasks to follow.", "Push back with facts. They respect people who hold their ground.", "Build in a detail check: pair them with someone thorough before anything final goes out."],
    asPM: "As a property manager: decisive, quick on vacancies, repairs and problem tenants, and strong in negotiations. Watch for thin reporting and owners who feel steamrolled.",
    asOwner: "As an owner: wants results, short updates and fast answers. Lead with the numbers that matter (occupancy, rent collected, cash flow) and a clear recommendation. Do not bury them in detail or ask permission for small things.",
  },
  C: {
    name: "Connector", color: "#D98E04", tagline: "Upbeat, social, people first",
    overview: "Connectors are energized by people. They build relationships fast, get others excited and keep morale up. They are at their best when they can talk, persuade and collaborate. They can be disorganized, overcommit and lose interest in routine details.",
    strengths: ["Builds rapport quickly", "Persuasive and optimistic", "Keeps team energy and morale up", "Creative, idea-driven", "Great at networking and first impressions"],
    blindspots: ["Overpromises and misses details", "Avoids hard conversations to stay liked", "Gets bored with routine follow-up", "Can talk more than they listen"],
    stress: "Under pressure, Connectors can get scattered, emotional or overly talkative, and may avoid the problem rather than face it.",
    motivators: ["Recognition and appreciation", "Working with people", "Variety and new ideas", "A fun, upbeat environment"],
    drains: ["Isolation and heads-down detail work", "Cold, critical feedback", "Rigid rules without explanation"],
    environment: "Lots of people contact, variety, recognition and freedom from heavy detail.",
    bestBoss: { styles: ["A", "C"], text: "Works best for an Anchor boss who is warm, patient and helps them follow through. A Connector boss is fun but needs someone else watching the details. Clashes most with an Architect boss, who may feel cold and critical to them." },
    bestPeers: { styles: ["A", "P"], text: "Pairs well with an Anchor who follows through on what they start, and with a Pioneer who shares their pace. Benefits from an Architect peer for accuracy, though the two must work at understanding each other." },
    asLeader: "Leads with energy and encouragement, and people like working for them. Should set clear expectations, follow up consistently and not avoid tough feedback.",
    communicate: {
      do: ["Start friendly. A minute of small talk goes a long way.", "Talk it through. They prefer a call or a conversation to a long email.", "Share the big picture and the people side.", "Give public credit and appreciation.", "Put key details and deadlines in writing afterward."],
      dont: ["Be cold, curt or all business", "Bury them in data or long documents", "Criticize in front of others", "Assume they will remember the details"],
    },
    workWith: ["Use their people skills: client relationships, leasing, onboarding, events.", "Agree on next steps in writing and check in on them.", "Give recognition often. It's fuel for them.", "Pair them with someone organized for follow-through."],
    asPM: "As a property manager: great with tenants and owners, strong at leasing and keeping relationships warm. Watch for late reports, missed follow-ups and promises that weren't kept.",
    asOwner: "As an owner: wants a relationship, not just a statement. Call them, share good news, explain things in plain language. Keep it upbeat but honest, and follow up with a short written summary.",
  },
  A: {
    name: "Anchor", color: "#2F8F62", tagline: "Steady, supportive, team first",
    overview: "Anchors bring stability. They are patient, dependable and loyal, and they are the person everyone trusts to keep things running. They are at their best with clear roles, a steady pace and a team they care about. They can resist change, avoid conflict and hold back opinions they should share.",
    strengths: ["Reliable and consistent", "Patient and a good listener", "Loyal to the team and the company", "Calms tense situations", "Finishes what they start"],
    blindspots: ["Resists sudden change", "Avoids conflict and saying no", "Holds back opinions and concerns", "Can be slow to make decisions"],
    stress: "Under pressure, Anchors go quiet and agree on the surface, even when they don't, and may dig in against change.",
    motivators: ["Security and stability", "Sincere appreciation", "Helping others and the team", "Clear expectations and time to adjust"],
    drains: ["Sudden change with no explanation", "Conflict and aggressive people", "Constant pressure and shifting priorities"],
    environment: "A stable, harmonious team, clear roles and procedures, and time to adjust to change.",
    bestBoss: { styles: ["A", "R"], text: "Works best for an Anchor or Architect boss who is calm, consistent and clear about expectations. A Connector boss works if they are steady. Clashes most with a Pioneer boss who changes direction quickly and pushes hard." },
    bestPeers: { styles: ["C", "R"], text: "Pairs well with a Connector, who brings energy while the Anchor brings follow-through, and with an Architect who shares their steady pace. Needs Pioneer peers to slow down and include them." },
    asLeader: "Leads by supporting people, and their teams are loyal and stable. Should make decisions faster, address problems directly and be open to change.",
    communicate: {
      do: ["Be warm, sincere and patient.", "Explain the why and how a change will affect them.", "Give advance notice and time to think.", "Ask for their opinion directly. They may not volunteer it.", "Show appreciation for their reliability."],
      dont: ["Spring surprises or last-minute changes", "Pressure them for an instant answer", "Be aggressive or confrontational", "Take silence as agreement"],
    },
    workWith: ["Introduce change step by step, with a plan.", "Give clear procedures and defined roles.", "Check in one-on-one. They raise concerns more in private.", "Recognize their steady work, not just the big wins."],
    asPM: "As a property manager: dependable, consistent with tenants, good at retention and calm in disputes. Watch for slow decisions, reluctance to enforce leases and avoiding hard calls with owners.",
    asOwner: "As an owner: values trust, stability and no surprises. Keep a regular update rhythm, explain changes in advance and be patient with questions. Long-term consistency wins them over.",
  },
  R: {
    name: "Architect", color: "#2F64A8", tagline: "Careful, precise, quality first",
    overview: "Architects are driven by accuracy. They are analytical, organized and hold high standards for themselves and others. They are at their best with clear rules, good data and time to do it right. They can be overly critical, slow to decide and uncomfortable with gray areas.",
    strengths: ["Accurate and detail-oriented", "Analytical and logical", "Builds solid systems and processes", "High quality standards", "Plans ahead and spots risks"],
    blindspots: ["Overanalyzes and decides slowly", "Can seem cold or overly critical", "Uncomfortable with ambiguity and risk", "May get stuck on being right"],
    stress: "Under pressure, Architects withdraw, get more critical and dig deeper into the details, which can stall a decision.",
    motivators: ["Doing things right", "Clear standards and expectations", "Time to analyze", "Respect for their expertise"],
    drains: ["Sloppy work and errors", "Vague direction", "Being rushed or pushed to decide without data"],
    environment: "Clear standards, good data and processes, time to do quality work and minimal chaos.",
    bestBoss: { styles: ["R", "A"], text: "Works best for an Architect or Anchor boss who is organized, consistent and clear. A Pioneer boss works if they give clear goals and let them own quality. Clashes most with a Connector boss who changes plans on the fly and skips the details." },
    bestPeers: { styles: ["A", "P"], text: "Pairs well with an Anchor who shares their steady pace, and with a Pioneer whose speed they balance with accuracy. Benefits from a Connector peer who handles the relationship side, but the two must work to understand each other." },
    asLeader: "Leads with clear standards and well-built processes. Should share more context, recognize people, not just accuracy, and decide without waiting for perfect data.",
    communicate: {
      do: ["Be specific and organized. Bring facts and data.", "Put it in writing so they can review it.", "Give them time to analyze before they decide.", "Explain the logic and the process.", "Answer their questions fully."],
      dont: ["Be vague or exaggerate", "Rush them or demand an instant decision", "Get overly personal or emotional", "Change plans without a reason"],
    },
    workWith: ["Give clear expectations and quality standards.", "Use them for reporting, compliance, accounting and process design.", "Set decision deadlines so analysis doesn't stall the work.", "Acknowledge their expertise and accuracy."],
    asPM: "As a property manager: accurate books, thorough inspections, strong compliance and clean reporting. Watch for slow responses, coolness with tenants and owners, and overanalyzing simple calls.",
    asOwner: "As an owner: wants detailed, accurate reports and clear explanations. Send organized statements, back up recommendations with numbers, answer questions in writing and never guess.",
  },
};

// Short names for blends (primary + secondary).
export const BLENDS = {
  PC: ["Catalyst", "Drives hard and rallies people behind the goal. Persuasive, fast and competitive."],
  PR: ["Strategist", "Results-driven and exacting. Sets high standards and pushes to hit them."],
  PA: ["Steady Driver", "Pushes for results but stays loyal to the team. Determined and dependable."],
  CP: ["Promoter", "Energetic and persuasive, with a competitive edge. Great at selling and opening doors."],
  CA: ["Encourager", "Warm, people-centered and supportive. Builds strong, loyal relationships."],
  CR: ["Advisor", "Personable but careful. Builds rapport and backs it with thoughtful analysis."],
  AC: ["Counselor", "Patient, friendly and dependable. A trusted go-to person for clients and the team."],
  AR: ["Specialist", "Steady and precise. Consistent, quality work with very few surprises."],
  AP: ["Achiever", "Steady and persistent. Quietly determined to get the job done."],
  RA: ["Stabilizer", "Careful and cooperative. Keeps systems accurate and the team on track."],
  RP: ["Perfectionist", "High standards and a drive to get it right. Analytical and decisive once the facts are in."],
  RC: ["Evaluator", "Detail-focused but approachable. Explains complex things clearly."],
};

export function profileName(primary, secondary) {
  if (!primary) return "";
  if (secondary && BLENDS[primary + secondary]) return BLENDS[primary + secondary][0];
  return STYLES[primary].name;
}

// Pairing rules. Scores 0-100 for how well two styles usually work together in each relationship.
// These are working guidelines, not science. Use them to start a conversation, not to make a decision.
export const RELATIONSHIPS = {
  peers: { label: "Peers (working together)", a: "Person", b: "Teammate" },
  boss: { label: "Boss and employee", a: "Employee", b: "Boss" },
  pmOwner: { label: "Property manager and owner", a: "Property manager", b: "Owner" },
};
// MATRIX[rel][x][y]: x = the person in role a, y = the person in role b.
export const MATRIX = {
  peers: {
    P: { P: 58, C: 74, A: 64, R: 72 },
    C: { P: 74, C: 68, A: 82, R: 58 },
    A: { P: 64, C: 82, A: 76, R: 80 },
    R: { P: 72, C: 58, A: 80, R: 72 },
  },
  boss: { // employee x working for boss y
    P: { P: 52, C: 78, A: 68, R: 56 },
    C: { P: 60, C: 72, A: 84, R: 48 },
    A: { P: 48, C: 72, A: 86, R: 80 },
    R: { P: 64, C: 46, A: 80, R: 86 },
  },
  pmOwner: { // property manager x serving owner y
    P: { P: 72, C: 64, A: 54, R: 62 },
    C: { P: 62, C: 78, A: 74, R: 48 },
    A: { P: 56, C: 76, A: 84, R: 74 },
    R: { P: 82, C: 56, A: 78, R: 86 },
  },
};

// Weights from a profile: share of each style above the bottom, so a blend counts both styles.
function weights(pct) {
  const vals = STYLE_KEYS.map((k) => Math.max(0, (pct[k] ?? 0) - 40));
  const sum = vals.reduce((s, v) => s + v, 0);
  if (!sum) return Object.fromEntries(STYLE_KEYS.map((k) => [k, 0.25]));
  return Object.fromEntries(STYLE_KEYS.map((k, i) => [k, vals[i] / sum]));
}
export function compat(rel, pctA, pctB) {
  const wa = weights(pctA), wb = weights(pctB), M = MATRIX[rel];
  let s = 0;
  for (const x of STYLE_KEYS) for (const y of STYLE_KEYS) s += wa[x] * wb[y] * M[x][y];
  return Math.round(s);
}
export function compatLabel(n) {
  if (n >= 80) return "Strong fit";
  if (n >= 70) return "Good fit";
  if (n >= 60) return "Workable, with effort";
  return "Likely friction";
}

// What tends to happen when two styles work together (unordered pairs).
export const PAIR_NOTES = {
  PP: { works: "Both move fast and want results. Things get done.", friction: "Two people who both want to steer. Power struggles and blunt clashes.", tip: "Split ownership clearly. Each owns separate decisions and outcomes." },
  PC: { works: "Shared pace and energy. Bold ideas get sold and launched.", friction: "Nobody minds the details. The Pioneer can find the Connector unfocused; the Connector can find the Pioneer cold.", tip: "Add a detail and follow-up check. The Pioneer should warm up; the Connector should get to the point." },
  PA: { works: "The Pioneer drives and the Anchor keeps things steady and finished.", friction: "The Pioneer's speed and pressure can overwhelm the Anchor, who goes quiet instead of pushing back.", tip: "Pioneer: give notice, explain the why and ask for their view directly. Anchor: speak up early." },
  PR: { works: "Speed plus accuracy. Strong results with fewer mistakes.", friction: "The Pioneer wants to move now; the Architect wants more data. Each can see the other as reckless or slow.", tip: "Agree on a decision deadline and what 'good enough' looks like before starting." },
  CC: { works: "Lots of energy, ideas and goodwill. Great for clients and relationships.", friction: "Lots of talk, light on follow-through. Details and deadlines slip.", tip: "Write down owners and due dates at the end of every conversation." },
  CA: { works: "A warm, people-focused partnership. The Connector opens doors and the Anchor follows through.", friction: "Both avoid conflict, so problems can go unspoken. The Anchor may find the Connector's pace unsettling.", tip: "Schedule regular check-ins where hard topics are on the agenda." },
  CR: { works: "Charm plus rigor. One builds the relationship; the other makes sure the work holds up.", friction: "Opposite styles. The Connector feels criticized; the Architect feels the Connector is careless.", tip: "Connector: bring specifics in writing. Architect: lead with appreciation before corrections." },
  AA: { works: "Calm, loyal and dependable. A stable, low-drama team.", friction: "Change is slow and hard calls get put off.", tip: "Set deadlines for decisions and name who owns tough conversations." },
  AR: { works: "Steady and careful. Consistent, accurate work with very few surprises.", friction: "Both avoid risk, so they can be slow to adapt or to raise problems.", tip: "Build in regular reviews of what should change, and surface concerns early." },
  RR: { works: "Precise and thorough. High-quality systems and reporting.", friction: "Analysis paralysis, and debates over who is right.", tip: "Agree on the standard up front and timebox the analysis." },
};
export function pairNote(x, y) {
  return PAIR_NOTES[x + y] || PAIR_NOTES[y + x] || null;
}

// Plain advice: how someone of style `me` should approach someone of style `them`.
export function approachTips(me, them) {
  const t = STYLES[them], n = pairNote(me, them);
  const out = [...t.communicate.do.slice(0, 3)];
  if (n) out.push(n.tip);
  return out;
}

// Best match lists for a style, in each relationship, sorted best first.
export function bestFor(style, rel) {
  return [...STYLE_KEYS].sort((a, b) => MATRIX[rel][style][b] - MATRIX[rel][style][a]);
}
