// ─────────────────────────────────────────────────────────────
// DiaperDad — Prisma Seed File
// Run: npx prisma db seed
// ─────────────────────────────────────────────────────────────

import { PrismaClient, Role, DadType, VoteType, EventType, NotificationType, GroupRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Idempotency guard — skip if the database already has users
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('🌱 Database already seeded — skipping.\n');
    return;
  }

  console.log('🌱 Starting seed...\n');

  // ═══════════════════════════════════════════════════════════
  // 1. USERS (10)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating users...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@diaperdad.com',
      password: hashedPassword,
      displayName: 'DiaperDad Admin',
      role: Role.ADMIN,
      dadType: DadType.EXPERIENCED_DAD,
      bio: 'Platform administrator and proud father of three. Building this community to help dads everywhere.',
      city: 'New York, NY',
      childAgeBracket: '5-12',
    },
  });

  const moderator = await prisma.user.create({
    data: {
      email: 'mod@diaperdad.com',
      password: hashedPassword,
      displayName: 'Mike the Mod',
      role: Role.MODERATOR,
      dadType: DadType.WORKING_DAD,
      bio: 'Community moderator and working dad. Here to keep things helpful and positive.',
      city: 'Boston, MA',
      childAgeBracket: '2-5',
    },
  });

  const author = await prisma.user.create({
    data: {
      email: 'author@diaperdad.com',
      password: hashedPassword,
      displayName: 'Dr. James Parker',
      role: Role.AUTHOR,
      dadType: DadType.EXPERIENCED_DAD,
      bio: 'Pediatrician and father of two. Writing evidence-based parenting guides for modern dads.',
      city: 'Nashville, TN',
      childAgeBracket: '2-5',
    },
  });

  const john = await prisma.user.create({
    data: {
      email: 'john@example.com',
      password: hashedPassword,
      displayName: 'John Smith',
      role: Role.MEMBER,
      dadType: DadType.NEW_DAD,
      bio: 'Brand new dad as of three weeks ago. Still figuring out which end is up, but loving every sleep-deprived minute of it.',
      city: 'Austin, TX',
      childAgeBracket: '0-1',
    },
  });

  const david = await prisma.user.create({
    data: {
      email: 'david@example.com',
      password: hashedPassword,
      displayName: 'David Chen',
      role: Role.MEMBER,
      dadType: DadType.STAY_AT_HOME_DAD,
      bio: 'Former software engineer turned stay-at-home dad. Trading stand-ups for sippy cups and loving it.',
      city: 'Portland, OR',
      childAgeBracket: '1-2',
    },
  });

  const marcus = await prisma.user.create({
    data: {
      email: 'marcus@example.com',
      password: hashedPassword,
      displayName: 'Marcus Johnson',
      role: Role.MEMBER,
      dadType: DadType.SINGLE_DAD,
      bio: 'Single dad raising two amazing kids. Navigating solo parenting one day at a time.',
      city: 'Chicago, IL',
      childAgeBracket: '5-12',
    },
  });

  const raj = await prisma.user.create({
    data: {
      email: 'raj@example.com',
      password: hashedPassword,
      displayName: 'Raj Patel',
      role: Role.MEMBER,
      dadType: DadType.WORKING_DAD,
      bio: 'Tech lead by day, dad by always. Trying to give my kids the attention they deserve while building a career.',
      city: 'San Francisco, CA',
      childAgeBracket: '2-5',
    },
  });

  const tom = await prisma.user.create({
    data: {
      email: 'tom@example.com',
      password: hashedPassword,
      displayName: 'Tom Williams',
      role: Role.MEMBER,
      dadType: DadType.EXPECTING,
      bio: 'First baby arriving in two months. Reading everything I can get my hands on and still feel completely unprepared.',
      city: 'Denver, CO',
    },
  });

  const carlos = await prisma.user.create({
    data: {
      email: 'carlos@example.com',
      password: hashedPassword,
      displayName: 'Carlos Rivera',
      role: Role.MEMBER,
      dadType: DadType.NEW_DAD,
      bio: 'New dad to baby Sofia. Learning about fatherhood from my own pops and this awesome community.',
      city: 'Miami, FL',
      childAgeBracket: '0-1',
    },
  });

  const alex = await prisma.user.create({
    data: {
      email: 'alex@example.com',
      password: hashedPassword,
      displayName: 'Alex Thompson',
      role: Role.MEMBER,
      dadType: DadType.EXPERIENCED_DAD,
      bio: 'Dad of three (ages 4, 7, and 11). Veteran of diaper blowouts, school plays, and soccer games. Here to help new dads.',
      city: 'Seattle, WA',
      childAgeBracket: '5-12',
    },
  });

  const allMembers = [john, david, marcus, raj, tom, carlos, alex];
  console.log(`  Created ${10} users.\n`);

  // ═══════════════════════════════════════════════════════════
  // 2. FORUM CATEGORIES (6)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating forum categories...');

  const catNewDads = await prisma.forumCategory.create({
    data: {
      name: 'New Dads',
      slug: 'new-dads',
      description: 'Support and advice for first-time fathers',
      icon: 'baby',
      sortOrder: 1,
    },
  });

  const catParentingTips = await prisma.forumCategory.create({
    data: {
      name: 'Parenting Tips',
      slug: 'parenting-tips',
      description: 'Share your wisdom and learn from others',
      icon: 'lightbulb',
      sortOrder: 2,
    },
  });

  const catWorkLife = await prisma.forumCategory.create({
    data: {
      name: 'Work-Life Balance',
      slug: 'work-life-balance',
      description: 'Managing career and family',
      icon: 'balance',
      sortOrder: 3,
    },
  });

  const catDadJokes = await prisma.forumCategory.create({
    data: {
      name: 'Dad Jokes & Fun',
      slug: 'dad-jokes',
      description: 'Because someone has to tell them',
      icon: 'smile',
      sortOrder: 4,
    },
  });

  const catHealth = await prisma.forumCategory.create({
    data: {
      name: 'Health & Wellness',
      slug: 'health-wellness',
      description: 'Physical and mental health for dads',
      icon: 'heart',
      sortOrder: 5,
    },
  });

  const catRelationships = await prisma.forumCategory.create({
    data: {
      name: 'Relationships',
      slug: 'relationships',
      description: 'Partner relationships and co-parenting',
      icon: 'users',
      sortOrder: 6,
    },
  });

  console.log('  Created 6 forum categories.\n');

  // ═══════════════════════════════════════════════════════════
  // 3. POSTS (18 — 3 per category)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating forum posts...');

  // --- New Dads ---
  const postNewDad1 = await prisma.post.create({
    data: {
      title: 'First night home - I\'m terrified and amazed',
      body: `We just brought our daughter home from the hospital yesterday, and I don't think I've ever felt so many emotions at once. The drive home was the most careful I've ever driven in my life — I swear I was going 15 mph on the highway.\n\nEvery little sound she makes has me jumping out of bed to check on her. My wife is handling things like a champ, but I feel like I'm stumbling through everything. Changed my first diaper and somehow got it on backwards. Didn't even know that was possible.\n\nBut then she grabbed my finger and looked up at me with those tiny eyes, and everything else just melted away. I've never felt a love this intense. Any tips from dads who've been through this? Does the terror part get better, or do we just learn to function through it?`,
      authorId: john.id,
      categoryId: catNewDads.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-15T08:30:00Z'),
      upvoteCount: 47,
      commentCount: 12,
      createdAt: new Date('2026-01-15T08:30:00Z'),
    },
  });

  const postNewDad2 = await prisma.post.create({
    data: {
      title: 'Bonding tips that actually worked for me',
      body: `I was really struggling with bonding in the first few weeks. Everyone talks about the instant connection, but for me it took time, and I felt guilty about that. So here are some things that actually helped me build that bond.\n\nFirst, skin-to-skin contact. I know it sounds simple, but taking my shirt off and just holding my son against my chest while watching TV changed everything. He'd calm down immediately and I could feel his little heartbeat. Second, I took over bath time completely. It became our thing. He loves the warm water and I love his little giggles.\n\nThird — and this is the big one — I stopped trying to do things exactly like my wife does them. I hold him differently, I sing different songs, I have my own way of getting him to sleep. And that's okay. We have our own relationship and it doesn't need to be a copy of anyone else's.\n\nIf you're a new dad struggling with bonding, give it time and find your own rituals. It will come.`,
      authorId: carlos.id,
      categoryId: catNewDads.id,
      upvoteCount: 38,
      commentCount: 8,
      createdAt: new Date('2026-01-22T14:15:00Z'),
    },
  });

  const postNewDad3 = await prisma.post.create({
    data: {
      title: 'Diaper disasters - tell me it gets better',
      body: `Alright, I need to hear from veteran dads on this one. Last night I was changing what I thought was a routine diaper. I had the fresh one ready, wipes in hand, feeling confident. Then my son decided it was the perfect time for a surprise round two. I'm talking full projectile situation. It got on the changing table, the wall, my shirt, and somehow the ceiling.\n\nI just stood there in shock while my wife laughed so hard she cried. I eventually started laughing too, but seriously — does this keep happening? Any pro tips for avoiding the danger zone during changes?\n\nAlso, how do tiny humans produce so much? The physics don't add up. He weighs 8 pounds. Where is it all coming from?`,
      authorId: tom.id,
      categoryId: catNewDads.id,
      isAnonymous: true,
      upvoteCount: 32,
      commentCount: 15,
      createdAt: new Date('2026-01-28T19:45:00Z'),
    },
  });

  // --- Parenting Tips ---
  const postParenting1 = await prisma.post.create({
    data: {
      title: 'Screen time boundaries that work',
      body: `After a lot of trial and error, my wife and I finally found a screen time approach that works for our family. Our kids are 4 and 7, and here's what we landed on.\n\nWe don't count minutes — we count sessions. Each kid gets two "screen sessions" per day, and each session ends at a natural break point (end of an episode, end of a game level). This eliminated the constant "five more minutes!" negotiations.\n\nWe also made a "screens earn screens" rule. Before any recreational screen time, they need to do 30 minutes of reading, creative play, or outdoor time. It's not a punishment — it's just the order of operations. The kids adapted quickly and now they don't even ask for screens first thing.\n\nThe game-changer was getting the kids involved in choosing the rules. When they feel ownership over the boundaries, they respect them more. Our 7-year-old actually reminds his sister when it's time to stop.`,
      authorId: alex.id,
      categoryId: catParentingTips.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-10T10:00:00Z'),
      upvoteCount: 41,
      commentCount: 9,
      createdAt: new Date('2026-01-10T10:00:00Z'),
    },
  });

  const postParenting2 = await prisma.post.create({
    data: {
      title: 'Teaching kids about money early',
      body: `I started teaching my 6-year-old about money this year and the results have been amazing. We set up a simple system: she gets a small weekly allowance split into three jars — Spend, Save, and Share.\n\nThe "Spend" jar is hers to use however she wants (within reason). The "Save" jar is for bigger things she wants. The "Share" jar goes to causes she picks. Last month she chose to donate to the animal shelter, and the look on her face when she handed over her jar of coins was priceless.\n\nThe biggest lesson? Let them make mistakes with small amounts. She blew her entire Spend jar on candy once, regretted it the next day when she saw a toy she wanted, and learned more about budgeting in that moment than any lecture could teach.\n\nAnyone else doing something similar? Would love to hear other approaches for different age groups.`,
      authorId: marcus.id,
      categoryId: catParentingTips.id,
      upvoteCount: 29,
      commentCount: 7,
      createdAt: new Date('2026-01-18T16:30:00Z'),
    },
  });

  const postParenting3 = await prisma.post.create({
    data: {
      title: 'Bedtime routines that saved our sanity',
      body: `Bedtime used to be a 90-minute battle in our house. Tears, negotiations, "one more story," the works. After reading a bunch of books and trying different things, here's the routine that finally works.\n\nWe start at the same time every single night — no exceptions, even on weekends. Consistency is the secret sauce. The routine goes: bath, pajamas, brush teeth, two stories (they each pick one), one song, lights out. Total time: 30 minutes.\n\nThe two tricks that made the difference: First, we give a 30-minute and 10-minute warning before the routine starts. No surprises. Second, we introduced a "worry time" before stories where the kids can tell us anything on their mind. It sounds small, but it stopped the post-lights-out anxiety conversations that used to drag on forever.\n\nStick with it for two weeks, even when it's hard. The payoff is enormous. Our evenings went from stressful to actually enjoyable.`,
      authorId: david.id,
      categoryId: catParentingTips.id,
      upvoteCount: 35,
      commentCount: 11,
      createdAt: new Date('2026-02-01T12:00:00Z'),
    },
  });

  // --- Work-Life Balance ---
  const postWork1 = await prisma.post.create({
    data: {
      title: 'Working from home with a toddler',
      body: `I've been working remotely for two years now with a toddler at home, and I've picked up some survival strategies I wish someone had told me earlier.\n\nThe most important thing: accept that your workday will not look like a traditional 9-to-5. I do my deep focus work during nap time (usually 1-3pm) and early morning before anyone wakes up (5:30-7am). The rest of the day is meetings and lighter tasks that can handle interruptions.\n\nI converted a closet into a mini office with a lock on the door. Not to hide from my family, but so my toddler doesn't walk into a client meeting holding a toilet plunger again (true story). I also have a color-coded sign on the door — green means "come in," red means "daddy's in a meeting."\n\nThe guilt is real on both sides — guilty when you're working that you should be with your kid, guilty when you're with your kid that you should be working. But the flexibility to be there for first steps, first words, and random Wednesday park trips makes it worth it.`,
      authorId: raj.id,
      categoryId: catWorkLife.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-08T09:00:00Z'),
      upvoteCount: 44,
      commentCount: 13,
      createdAt: new Date('2026-01-08T09:00:00Z'),
    },
  });

  const postWork2 = await prisma.post.create({
    data: {
      title: 'How I negotiated parental leave',
      body: `When my wife was pregnant, I knew I wanted more than the standard two weeks my company offered for paternity leave. Here's how I negotiated six weeks, and what I learned along the way.\n\nFirst, I did my research. I found out what competitors were offering and what the industry standard was trending toward. I also looked up my state's family leave laws. Armed with data, I scheduled a meeting with my manager and HR.\n\nI framed it as a retention and productivity conversation, not a personal favor. I presented research showing that dads who take adequate leave are more productive and loyal when they return. I offered a detailed transition plan for my responsibilities and proposed a phased return (part-time for week 5-6).\n\nThe result? They approved four weeks fully paid and two weeks at 50%. Not everything I asked for, but significantly better than the default. My advice: ask. The worst they can say is no, and you might be surprised. Your future self and your family will thank you.`,
      authorId: david.id,
      categoryId: catWorkLife.id,
      upvoteCount: 36,
      commentCount: 10,
      createdAt: new Date('2026-01-20T11:30:00Z'),
    },
  });

  const postWork3 = await prisma.post.create({
    data: {
      title: 'Guilt about missing milestones',
      body: `I missed my daughter's first steps. I was in a meeting that ran over, and my wife sent me a video. I watched it in the office bathroom with tears running down my face.\n\nI know logically that kids don't remember who was there for their first steps. I know that being a good provider is part of being a good dad. But the guilt hit me like a truck. I started questioning all my priorities.\n\nSince then, I've made some changes. I block my calendar for daycare pickup twice a week. I told my team that I don't do meetings after 4:30pm. And I remind myself that being present for the 500th step is just as meaningful as being there for the first one.\n\nIf you're dealing with this kind of guilt, you're not alone. It means you care. And the fact that you care means you're already a good dad.`,
      authorId: raj.id,
      categoryId: catWorkLife.id,
      isAnonymous: true,
      upvoteCount: 50,
      commentCount: 18,
      createdAt: new Date('2026-02-03T15:00:00Z'),
    },
  });

  // --- Dad Jokes & Fun ---
  const postJoke1 = await prisma.post.create({
    data: {
      title: 'My kid just roasted me',
      body: `My 5-year-old daughter absolutely destroyed me at dinner tonight and I need to share this with people who will appreciate it.\n\nI was telling the family about my day at work, going on about some project I'm proud of. My daughter waits for me to finish, looks me dead in the eyes, and says: "Cool story, Dad. Can you pass the ketchup?"\n\nMy wife lost it. I've never been so proud and so humiliated at the same time. Where do they learn this? She's FIVE.\n\nPlease share your best "roasted by my own child" stories so I don't feel alone in this.`,
      authorId: marcus.id,
      categoryId: catDadJokes.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-25T20:00:00Z'),
      upvoteCount: 45,
      commentCount: 22,
      createdAt: new Date('2026-01-25T20:00:00Z'),
    },
  });

  const postJoke2 = await prisma.post.create({
    data: {
      title: 'Best dad jokes collection - add yours!',
      body: `Alright dads, let's build the ultimate dad joke collection. I'll start with my top five:\n\n1. I used to hate facial hair, but then it grew on me.\n2. What do you call a fake noodle? An impasta.\n3. Why don't eggs tell jokes? They'd crack each other up.\n4. I'm reading a book about anti-gravity. It's impossible to put down.\n5. What did the ocean say to the beach? Nothing, it just waved.\n\nMy 7-year-old groans at every single one and I live for it. The bigger the groan, the better the joke. That's the official dad joke scoring system.\n\nDrop your best ones below. Bonus points if they make your kids physically leave the room.`,
      authorId: alex.id,
      categoryId: catDadJokes.id,
      upvoteCount: 38,
      commentCount: 25,
      createdAt: new Date('2026-02-05T18:00:00Z'),
    },
  });

  const postJoke3 = await prisma.post.create({
    data: {
      title: 'When your toddler becomes funnier than you',
      body: `I used to think I was the funny one in the family. Then my 3-year-old started talking in full sentences and I've been dethroned.\n\nYesterday he put a bucket on his head, walked into the wall, and said "I'm a robot and I need repairs." The timing. The delivery. The commitment to the bit. I could never.\n\nHe also does this thing where he narrates everything I do in a sports announcer voice. "And Daddy is pouring the cereal... oh no, he spilled it! The crowd goes wild!" My wife records these and I'm pretty sure she's building a highlight reel for his wedding.\n\nAt what age do kids peak in comedy? Because I think mine might already be funnier than I'll ever be, and I need to start preparing emotionally for that.`,
      authorId: carlos.id,
      categoryId: catDadJokes.id,
      upvoteCount: 33,
      commentCount: 14,
      createdAt: new Date('2026-02-08T21:00:00Z'),
    },
  });

  // --- Health & Wellness ---
  const postHealth1 = await prisma.post.create({
    data: {
      title: 'Postpartum depression in dads is real',
      body: `I want to talk about something that doesn't get enough attention: paternal postpartum depression. I went through it, and for months I thought something was fundamentally wrong with me because nobody talks about dads getting PPD.\n\nAbout three months after our son was born, I started feeling disconnected. Not from my baby — I loved him — but from everything else. I lost interest in hobbies, couldn't sleep even when the baby was sleeping, felt irritable all the time, and had this persistent sense of dread that I couldn't explain.\n\nI finally talked to my doctor after my wife noticed the changes. Turns out, up to 10% of new fathers experience PPD. It's a real, documented condition, not a weakness. I started therapy and it made a world of difference.\n\nIf you're a new dad and something feels off, please talk to someone. Your GP, a therapist, even this community. You're not broken, you're not weak, and you're not alone.`,
      authorId: john.id,
      categoryId: catHealth.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-12T07:00:00Z'),
      upvoteCount: 48,
      commentCount: 16,
      createdAt: new Date('2026-01-12T07:00:00Z'),
    },
  });

  const postHealth2 = await prisma.post.create({
    data: {
      title: 'Staying fit with no time - the dad workout',
      body: `Before kids, I was at the gym five days a week. After kids, I'm lucky if I can find 20 minutes. But I've figured out a system that actually works, and I want to share it.\n\nI call it the "Dad Fitness Stack." It's three 15-minute workouts per week, done at home, no equipment needed. Monday is push (pushups, dips using a chair, pike pushups). Wednesday is legs (squats, lunges, calf raises, wall sits). Friday is pull and core (towel rows, planks, dead bugs, chin-ups on the door frame if you have one).\n\nThe key insight: consistency beats intensity. Three short workouts you actually do every week will always beat the perfect gym routine you never have time for. I do mine during nap time or after bedtime.\n\nAfter six months of this, I'm in better shape than I was going to the gym, because I actually stick with it. Anyone else have a minimalist fitness routine that works around dad life?`,
      authorId: alex.id,
      categoryId: catHealth.id,
      upvoteCount: 37,
      commentCount: 12,
      createdAt: new Date('2026-01-30T06:30:00Z'),
    },
  });

  const postHealth3 = await prisma.post.create({
    data: {
      title: 'Mental health check-in thread',
      body: `Hey dads. No agenda here, just wanted to create a space for us to check in. How are you really doing? Not the "fine" you tell everyone at work. The real answer.\n\nI'll go first: I'm exhausted but grateful. My 2-year-old has been sick for a week and sleep has been nonexistent. I've been short-tempered with my wife and I feel bad about it. But I also had this beautiful moment yesterday where my son fell asleep on my chest and I just sat there listening to him breathe for an hour. Didn't check my phone, didn't think about work. Just existed with my kid.\n\nSometimes I think we dads don't give ourselves enough credit. We're showing up, we're trying, we're learning. That counts for a lot.\n\nSo how are you? Really?`,
      authorId: david.id,
      categoryId: catHealth.id,
      upvoteCount: 42,
      commentCount: 20,
      createdAt: new Date('2026-02-07T13:00:00Z'),
    },
  });

  // --- Relationships ---
  const postRel1 = await prisma.post.create({
    data: {
      title: 'Keeping romance alive after baby',
      body: `My wife and I just had our first real date night in four months, and it reminded me how important it is to prioritize your relationship even when you're drowning in diapers.\n\nWe've started doing a few things that have helped. First, we schedule date night like it's a doctor's appointment — every other Saturday, non-negotiable. Even if "date night" is takeout and a movie on the couch after the baby goes down, it counts.\n\nSecond, we do a daily 10-minute check-in. No phones, no baby talk. Just "how are you doing?" It sounds cheesy but it's kept us connected during the hardest months.\n\nThird, we stopped keeping score. Who got up more last night, who changed more diapers — none of it matters. We're a team, and teams don't have scoreboards for practice.\n\nTo the new dads out there: your relationship will change after baby. That's normal. But "change" doesn't have to mean "decline." Put in the work and it can actually get deeper.`,
      authorId: carlos.id,
      categoryId: catRelationships.id,
      isPinned: true,
      pinnedAt: new Date('2026-01-14T17:00:00Z'),
      upvoteCount: 39,
      commentCount: 11,
      createdAt: new Date('2026-01-14T17:00:00Z'),
    },
  });

  const postRel2 = await prisma.post.create({
    data: {
      title: 'Co-parenting after separation - what works',
      body: `My ex and I separated two years ago, and after a rocky start, we've built a co-parenting system that actually works really well for our kids. Sharing in case it helps anyone else.\n\nThe biggest game-changer was getting a shared co-parenting app. We use it for scheduling, expense tracking, and all communication about the kids. It keeps everything documented and reduces the emotional charge of texts and calls.\n\nWe also established some ground rules early: never badmouth the other parent in front of the kids, always back each other up on discipline, and keep transitions smooth (no drawn-out goodbyes that make kids anxious).\n\nIt's not perfect. There are still disagreements and frustrations. But our kids are thriving, and they feel secure knowing both parents are on the same team — even if we're not under the same roof.\n\nAny other co-parenting dads want to share what's working for them?`,
      authorId: marcus.id,
      categoryId: catRelationships.id,
      upvoteCount: 34,
      commentCount: 9,
      createdAt: new Date('2026-01-26T10:00:00Z'),
    },
  });

  const postRel3 = await prisma.post.create({
    data: {
      title: 'Supporting partner through PPD',
      body: `My wife was diagnosed with postpartum depression three months after our son was born, and I want to share what I've learned about supporting her through it because I wish I'd had a resource like this.\n\nFirst and most importantly: educate yourself. PPD is not sadness, it's not "baby blues," and it's not something she can just snap out of. It's a medical condition. Understanding that changed how I responded to everything.\n\nPractical things that helped: I took over night feedings completely for two weeks so she could sleep. I researched therapists and made the first appointment so she didn't have to. I told our families what was happening so they could provide support instead of pressure.\n\nWhat I wish I'd known: don't try to fix it. Just be present. Sometimes she needed to cry and I just needed to hold her. No solutions, no "it'll get better," just "I'm here and I love you."\n\nShe's doing much better now, but it was the hardest six months of our lives. If your partner is going through this, reach out. I'm happy to talk.`,
      authorId: john.id,
      categoryId: catRelationships.id,
      upvoteCount: 46,
      commentCount: 14,
      createdAt: new Date('2026-02-04T08:00:00Z'),
    },
  });

  const allPosts = [
    postNewDad1, postNewDad2, postNewDad3,
    postParenting1, postParenting2, postParenting3,
    postWork1, postWork2, postWork3,
    postJoke1, postJoke2, postJoke3,
    postHealth1, postHealth2, postHealth3,
    postRel1, postRel2, postRel3,
  ];
  console.log(`  Created ${allPosts.length} forum posts.\n`);

  // ═══════════════════════════════════════════════════════════
  // 4. COMMENTS (30+ across posts)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating comments...');

  // -- Comments on "First night home" --
  const comment1 = await prisma.comment.create({
    data: {
      body: 'Congrats, brother! The terror is completely normal. I promise it gets easier — not because the baby changes, but because you get more confident. By month three, you\'ll be changing diapers one-handed while eating a sandwich.',
      authorId: alex.id,
      postId: postNewDad1.id,
      upvoteCount: 12,
      createdAt: new Date('2026-01-15T10:00:00Z'),
    },
  });

  const comment2 = await prisma.comment.create({
    data: {
      body: 'The backwards diaper thing made me literally laugh out loud. Welcome to the club! Pro tip: the characters on the front of the diaper go on the FRONT. Changed my life when someone told me that.',
      authorId: david.id,
      postId: postNewDad1.id,
      upvoteCount: 8,
      createdAt: new Date('2026-01-15T11:30:00Z'),
    },
  });

  const comment2Reply = await prisma.comment.create({
    data: {
      body: 'Wait, there are characters on the front? I\'ve been guessing this whole time!',
      authorId: john.id,
      postId: postNewDad1.id,
      parentId: comment2.id,
      upvoteCount: 15,
      createdAt: new Date('2026-01-15T12:00:00Z'),
    },
  });

  const comment3 = await prisma.comment.create({
    data: {
      body: 'Sleep when the baby sleeps. I know everyone says it and it sounds impossible, but your body will thank you. Also, accept every offer of help from family and friends. This is not the time for pride.',
      authorId: marcus.id,
      postId: postNewDad1.id,
      upvoteCount: 10,
      createdAt: new Date('2026-01-15T14:00:00Z'),
    },
  });

  // -- Comments on "Bonding tips" --
  const comment4 = await prisma.comment.create({
    data: {
      body: 'The bath time tip is gold. I took over bath time with my daughter and it became my favorite part of the day. She\'s three now and still asks specifically for "daddy baths."',
      authorId: raj.id,
      postId: postNewDad2.id,
      upvoteCount: 9,
      createdAt: new Date('2026-01-22T16:00:00Z'),
    },
  });

  const comment5 = await prisma.comment.create({
    data: {
      body: 'I really needed to read this. I\'ve been feeling guilty because the instant connection didn\'t happen for me. Knowing it\'s normal and that bonding takes time is a relief. Starting skin-to-skin tonight.',
      authorId: tom.id,
      postId: postNewDad2.id,
      upvoteCount: 14,
      createdAt: new Date('2026-01-22T18:30:00Z'),
    },
  });

  // -- Comments on "Diaper disasters" --
  const comment6 = await prisma.comment.create({
    data: {
      body: 'The ceiling. THE CEILING. I\'m dying. Okay actual tip: always have the clean diaper partially under the dirty one before you open it. And for boys, open the diaper but don\'t remove it — count to ten. If there\'s going to be a fountain, it usually happens in those first few seconds.',
      authorId: alex.id,
      postId: postNewDad3.id,
      upvoteCount: 18,
      createdAt: new Date('2026-01-28T20:30:00Z'),
    },
  });

  const comment7 = await prisma.comment.create({
    data: {
      body: 'Bro I once got hit three times during a single change. THREE TIMES. I now wear an apron for diaper duty and I am not ashamed.',
      authorId: carlos.id,
      postId: postNewDad3.id,
      upvoteCount: 11,
      createdAt: new Date('2026-01-28T21:00:00Z'),
    },
  });

  // -- Comments on "Screen time boundaries" --
  const comment8 = await prisma.comment.create({
    data: {
      body: 'The "screens earn screens" concept is brilliant. I\'ve been struggling with this exact problem. My 5-year-old wakes up and immediately asks for the iPad. Going to try this approach starting tomorrow.',
      authorId: raj.id,
      postId: postParenting1.id,
      upvoteCount: 7,
      createdAt: new Date('2026-01-10T13:00:00Z'),
    },
  });

  const comment9 = await prisma.comment.create({
    data: {
      body: 'We do something similar but with a "media menu." Each kid gets to pick a set number of shows/games for the week on Sunday. Once they\'re watched/played, that\'s it until next week. Teaches planning and delayed gratification.',
      authorId: david.id,
      postId: postParenting1.id,
      upvoteCount: 13,
      createdAt: new Date('2026-01-10T15:00:00Z'),
    },
  });

  // -- Comments on "Working from home" --
  const comment10 = await prisma.comment.create({
    data: {
      body: 'The toilet plunger story has me wheezing. I once had my toddler crawl into frame during a board presentation and say "Daddy, I pooped!" The board members thought it was hilarious. My manager... less so.',
      authorId: marcus.id,
      postId: postWork1.id,
      upvoteCount: 22,
      createdAt: new Date('2026-01-08T11:00:00Z'),
    },
  });

  const comment10Reply = await prisma.comment.create({
    data: {
      body: 'These are the stories we\'ll be telling at their weddings someday. My daughter once held up my underwear during a Zoom call. I wanted to disappear.',
      authorId: alex.id,
      postId: postWork1.id,
      parentId: comment10.id,
      upvoteCount: 16,
      createdAt: new Date('2026-01-08T11:30:00Z'),
    },
  });

  const comment11 = await prisma.comment.create({
    data: {
      body: 'The color-coded door sign is such a simple but effective idea. I\'m stealing this immediately. My 3-year-old doesn\'t respect the concept of "Daddy is working" but she definitely understands colors.',
      authorId: david.id,
      postId: postWork1.id,
      upvoteCount: 9,
      createdAt: new Date('2026-01-08T14:00:00Z'),
    },
  });

  // -- Comments on "Guilt about missing milestones" --
  const comment12 = await prisma.comment.create({
    data: {
      body: 'Man, this hit home. I missed my son\'s first word because I was on a business trip. He said "dada" and I wasn\'t even there to hear it. Your advice about blocking calendar time is spot on. We have to protect family time deliberately.',
      authorId: carlos.id,
      postId: postWork3.id,
      upvoteCount: 19,
      createdAt: new Date('2026-02-03T17:00:00Z'),
    },
  });

  const comment13 = await prisma.comment.create({
    data: {
      body: '"Being present for the 500th step is just as meaningful as being there for the first one." I\'m saving this. Thank you for sharing something so vulnerable. More dads need to hear this.',
      authorId: john.id,
      postId: postWork3.id,
      upvoteCount: 24,
      createdAt: new Date('2026-02-03T18:30:00Z'),
    },
  });

  // -- Comments on "My kid just roasted me" --
  const comment14 = await prisma.comment.create({
    data: {
      body: 'My 4-year-old told me I look like a "tired potato." I don\'t even know what that means but it was devastatingly accurate.',
      authorId: raj.id,
      postId: postJoke1.id,
      upvoteCount: 20,
      createdAt: new Date('2026-01-25T21:00:00Z'),
    },
  });

  const comment15 = await prisma.comment.create({
    data: {
      body: 'My daughter drew a family portrait at school. Everyone else looked normal. She drew me as a round circle with legs. When I asked why, she said "because you\'re shaped like that, daddy." EMOTIONAL DAMAGE.',
      authorId: alex.id,
      postId: postJoke1.id,
      upvoteCount: 26,
      createdAt: new Date('2026-01-25T22:00:00Z'),
    },
  });

  const comment15Reply = await prisma.comment.create({
    data: {
      body: 'I\'m literally crying laughing at "shaped like that." Kids have absolutely zero filter and it\'s both terrifying and hilarious.',
      authorId: david.id,
      postId: postJoke1.id,
      parentId: comment15.id,
      upvoteCount: 8,
      createdAt: new Date('2026-01-25T22:30:00Z'),
    },
  });

  // -- Comments on "Postpartum depression in dads" --
  const comment16 = await prisma.comment.create({
    data: {
      body: 'Thank you so much for posting this. I\'ve been feeling exactly what you described — disconnected, irritable, can\'t sleep — and I thought I was just being weak. I\'m going to call my doctor tomorrow. You might have just changed my life.',
      authorId: tom.id,
      postId: postHealth1.id,
      upvoteCount: 21,
      createdAt: new Date('2026-01-12T09:00:00Z'),
    },
  });

  const comment17 = await prisma.comment.create({
    data: {
      body: 'As a dad who went through PPD two years ago — it gets better. Therapy and being honest with my partner about what I was feeling made all the difference. You\'re brave for sharing this. The stigma needs to end.',
      authorId: marcus.id,
      postId: postHealth1.id,
      upvoteCount: 17,
      createdAt: new Date('2026-01-12T10:00:00Z'),
    },
  });

  const comment18 = await prisma.comment.create({
    data: {
      body: 'Pinning this thread. This is exactly the kind of conversation we need more of in this community. You\'re not alone, gentlemen.',
      authorId: moderator.id,
      postId: postHealth1.id,
      upvoteCount: 14,
      createdAt: new Date('2026-01-12T11:00:00Z'),
    },
  });

  // -- Comments on "Mental health check-in" --
  const comment19 = await prisma.comment.create({
    data: {
      body: 'Really doing: overwhelmed. My wife went back to work and I\'m solo with the baby during the day now. I love my son more than anything but I miss adult conversation so much. This thread is actually the most I\'ve talked to other adults all week.',
      authorId: john.id,
      postId: postHealth3.id,
      upvoteCount: 15,
      createdAt: new Date('2026-02-07T14:00:00Z'),
    },
  });

  const comment20 = await prisma.comment.create({
    data: {
      body: 'Honestly? I\'m good. And I feel weird saying that because it seems like everyone is struggling. But my kid is healthy, my marriage is solid, and work is manageable. I just wanted to say that it\'s okay to be okay too.',
      authorId: alex.id,
      postId: postHealth3.id,
      upvoteCount: 18,
      createdAt: new Date('2026-02-07T15:00:00Z'),
    },
  });

  // -- Comments on "Keeping romance alive" --
  const comment21 = await prisma.comment.create({
    data: {
      body: 'The "stop keeping score" advice is so important. My wife and I nearly destroyed our relationship by constantly comparing who was doing more. Once we stopped tracking and just started helping each other, everything got better.',
      authorId: raj.id,
      postId: postRel1.id,
      upvoteCount: 11,
      createdAt: new Date('2026-01-14T19:00:00Z'),
    },
  });

  const comment22 = await prisma.comment.create({
    data: {
      body: 'Our version of date night: after the kid goes to bed, we cook something together. No recipe apps, just whatever is in the fridge. Some nights it\'s amazing, some nights it\'s cereal. But it\'s our time and that\'s what matters.',
      authorId: david.id,
      postId: postRel1.id,
      upvoteCount: 13,
      createdAt: new Date('2026-01-14T20:00:00Z'),
    },
  });

  // -- Comments on "Co-parenting" --
  const comment23 = await prisma.comment.create({
    data: {
      body: 'The co-parenting app suggestion is huge. We started using one and it eliminated 90% of the miscommunication and conflict. When everything is in writing and organized, there\'s no he-said-she-said.',
      authorId: alex.id,
      postId: postRel2.id,
      upvoteCount: 10,
      createdAt: new Date('2026-01-26T12:00:00Z'),
    },
  });

  // -- Comments on "Supporting partner through PPD" --
  const comment24 = await prisma.comment.create({
    data: {
      body: 'The "don\'t try to fix it, just be present" part is so true. I spent weeks trying to problem-solve my wife\'s PPD and it only made her feel like I didn\'t understand. When I finally just held her and said "this is hard and I\'m here," that\'s when things started to shift.',
      authorId: david.id,
      postId: postRel3.id,
      upvoteCount: 16,
      createdAt: new Date('2026-02-04T10:00:00Z'),
    },
  });

  const comment25 = await prisma.comment.create({
    data: {
      body: 'Making the first therapy appointment for her was such a thoughtful move. When you\'re in the depths of depression, even small tasks feel impossible. Having someone handle the logistics is a game-changer.',
      authorId: carlos.id,
      postId: postRel3.id,
      upvoteCount: 12,
      createdAt: new Date('2026-02-04T11:30:00Z'),
    },
  });

  // -- Comments on "Staying fit" --
  const comment26 = await prisma.comment.create({
    data: {
      body: 'The "Dad Fitness Stack" is genius. I\'ve been overcomplicating this. Three 15-minute sessions is totally doable. Starting this week. Do you have a specific rep scheme you follow or is it more intuitive?',
      authorId: raj.id,
      postId: postHealth2.id,
      upvoteCount: 7,
      createdAt: new Date('2026-01-30T08:00:00Z'),
    },
  });

  const comment26Reply = await prisma.comment.create({
    data: {
      body: 'I do 3 rounds of each exercise, as many reps as I can in 45 seconds, with 15 seconds rest between exercises. Simple, effective, and you can scale up as you get stronger. Happy to share my full routine if there\'s interest!',
      authorId: alex.id,
      postId: postHealth2.id,
      parentId: comment26.id,
      upvoteCount: 11,
      createdAt: new Date('2026-01-30T09:00:00Z'),
    },
  });

  // -- Comments on "Bedtime routines" --
  const comment27 = await prisma.comment.create({
    data: {
      body: 'The "worry time" idea is brilliant. My 6-year-old always has a million things to tell us right after lights out. Moving that conversation before stories could fix our biggest bedtime issue.',
      authorId: marcus.id,
      postId: postParenting3.id,
      upvoteCount: 9,
      createdAt: new Date('2026-02-01T14:00:00Z'),
    },
  });

  // -- Comments on "Dad jokes collection" --
  const comment28 = await prisma.comment.create({
    data: {
      body: 'Why did the scarecrow win an award? Because he was outstanding in his field. My 8-year-old actually laughed at that one, which means I\'m losing my touch — dad jokes should produce groans, not laughs.',
      authorId: marcus.id,
      postId: postJoke2.id,
      upvoteCount: 10,
      createdAt: new Date('2026-02-05T19:00:00Z'),
    },
  });

  const comment29 = await prisma.comment.create({
    data: {
      body: 'I told my son I was going to make a joke about construction, but I\'m still working on it. He walked away. Mission accomplished.',
      authorId: john.id,
      postId: postJoke2.id,
      upvoteCount: 14,
      createdAt: new Date('2026-02-05T20:00:00Z'),
    },
  });

  // -- Comments on "Negotiated parental leave" --
  const comment30 = await prisma.comment.create({
    data: {
      body: 'This is incredibly helpful. I\'m expecting in three months and my company only offers one week. The idea of framing it as a retention/productivity conversation rather than a personal ask is smart. Going to start preparing my case.',
      authorId: tom.id,
      postId: postWork2.id,
      upvoteCount: 8,
      createdAt: new Date('2026-01-20T14:00:00Z'),
    },
  });

  const comment31 = await prisma.comment.create({
    data: {
      body: 'I wish more dads would advocate for better leave. Every time one of us asks, it makes it easier for the next guy. My company went from 2 weeks to 6 weeks partly because multiple dads pushed for it.',
      authorId: raj.id,
      postId: postWork2.id,
      upvoteCount: 11,
      createdAt: new Date('2026-01-20T16:00:00Z'),
    },
  });

  console.log('  Created 31 comments.\n');

  // ═══════════════════════════════════════════════════════════
  // 5. GROUPS (4)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating groups...');

  const groupFirstTime = await prisma.group.create({
    data: {
      name: 'First-Time Fathers Club',
      slug: 'first-time-fathers-club',
      description: 'A supportive community for men experiencing fatherhood for the first time. Whether your baby is on the way or already here, this is your safe space to ask questions, share victories, vent frustrations, and connect with other dads who understand exactly what you\'re going through. No judgment, just support.',
      rules: '1. Be supportive and kind.\n2. No unsolicited medical advice — always recommend consulting a professional.\n3. Respect privacy — what\'s shared here stays here.\n4. No product spam or self-promotion.',
      ownerId: john.id,
      memberCount: 15,
    },
  });

  const groupSingleDads = await prisma.group.create({
    data: {
      name: 'Single Dads United',
      slug: 'single-dads-united',
      description: 'A brotherhood for single fathers navigating the unique challenges of solo parenting. From custody arrangements to cooking for picky eaters to handling it all on your own — we\'ve been there. Share resources, advice, and encouragement with dads who get it.',
      rules: '1. Respect everyone\'s situation — no judgment about how you became a single dad.\n2. Keep discussions constructive.\n3. No legal advice — consult a professional for legal matters.\n4. Support, don\'t compare.',
      ownerId: marcus.id,
      memberCount: 12,
    },
  });

  const groupFitness = await prisma.group.create({
    data: {
      name: 'Dad Fitness Challenge',
      slug: 'dad-fitness-challenge',
      description: 'Staying fit as a dad is tough but not impossible. Join us for monthly fitness challenges designed around the dad lifestyle — no gym required, no 2-hour workouts, just effective routines you can do at home in 15-30 minutes. Share your progress, get accountability partners, and prove that dad bods are optional.',
      rules: '1. All fitness levels welcome.\n2. No body shaming.\n3. Share what works for you but don\'t push specific diets or supplements.\n4. Celebrate everyone\'s progress, no matter how small.',
      ownerId: alex.id,
      memberCount: 843,
    },
  });

  const groupWorking = await prisma.group.create({
    data: {
      name: 'Working Dads Network',
      slug: 'working-dads-network',
      description: 'For dads balancing careers and family life. Discuss remote work strategies, parental leave policies, time management hacks, and how to be present for your family while building your career. We believe you can be great at both — and we\'re here to help you figure out how.',
      rules: '1. Be respectful of different career situations.\n2. No company-bashing by name.\n3. Share advice generously.\n4. Keep discussions focused on the intersection of work and fatherhood.',
      ownerId: raj.id,
      memberCount: 18,
    },
  });

  console.log('  Created 4 groups.');

  // Verify denormalised memberCount for the "online" label test.
  // Dad Fitness Challenge should be 843 so the card shows "337 online".
  const verifyFitness = await prisma.group.findUnique({
    where: { slug: 'dad-fitness-challenge' },
    select: { name: true, memberCount: true },
  });
  console.log(
    `  [seed-verify] ${verifyFitness?.name}: memberCount = ${verifyFitness?.memberCount}` +
    ` (expected 843, online label = ${Math.round((verifyFitness?.memberCount ?? 0) * 0.4)})\n`,
  );

  // ═══════════════════════════════════════════════════════════
  // 6. GROUP MEMBERSHIPS
  // ═══════════════════════════════════════════════════════════
  console.log('Creating group memberships...');

  // First-Time Fathers Club
  const ftfMemberships = [
    { userId: john.id, groupId: groupFirstTime.id, role: GroupRole.ADMIN },
    { userId: carlos.id, groupId: groupFirstTime.id, role: GroupRole.ADMIN },
    { userId: tom.id, groupId: groupFirstTime.id, role: GroupRole.MEMBER },
    { userId: david.id, groupId: groupFirstTime.id, role: GroupRole.MEMBER },
    { userId: raj.id, groupId: groupFirstTime.id, role: GroupRole.MEMBER },
    { userId: moderator.id, groupId: groupFirstTime.id, role: GroupRole.MEMBER },
  ];

  // Single Dads United
  const sduMemberships = [
    { userId: marcus.id, groupId: groupSingleDads.id, role: GroupRole.ADMIN },
    { userId: alex.id, groupId: groupSingleDads.id, role: GroupRole.MEMBER },
    { userId: john.id, groupId: groupSingleDads.id, role: GroupRole.MEMBER },
    { userId: david.id, groupId: groupSingleDads.id, role: GroupRole.MEMBER },
    { userId: moderator.id, groupId: groupSingleDads.id, role: GroupRole.MEMBER },
  ];

  // Dad Fitness Challenge
  const dfcMemberships = [
    { userId: alex.id, groupId: groupFitness.id, role: GroupRole.ADMIN },
    { userId: raj.id, groupId: groupFitness.id, role: GroupRole.ADMIN },
    { userId: marcus.id, groupId: groupFitness.id, role: GroupRole.MEMBER },
    { userId: john.id, groupId: groupFitness.id, role: GroupRole.MEMBER },
    { userId: carlos.id, groupId: groupFitness.id, role: GroupRole.MEMBER },
    { userId: david.id, groupId: groupFitness.id, role: GroupRole.MEMBER },
    { userId: tom.id, groupId: groupFitness.id, role: GroupRole.MEMBER },
  ];

  // Working Dads Network
  const wdnMemberships = [
    { userId: raj.id, groupId: groupWorking.id, role: GroupRole.ADMIN },
    { userId: david.id, groupId: groupWorking.id, role: GroupRole.ADMIN },
    { userId: marcus.id, groupId: groupWorking.id, role: GroupRole.MEMBER },
    { userId: alex.id, groupId: groupWorking.id, role: GroupRole.MEMBER },
    { userId: tom.id, groupId: groupWorking.id, role: GroupRole.MEMBER },
    { userId: carlos.id, groupId: groupWorking.id, role: GroupRole.MEMBER },
  ];

  const allMemberships = [...ftfMemberships, ...sduMemberships, ...dfcMemberships, ...wdnMemberships];

  for (const membership of allMemberships) {
    await prisma.groupMembership.create({ data: membership });
  }

  console.log(`  Created ${allMemberships.length} group memberships.\n`);

  // ═══════════════════════════════════════════════════════════
  // 7. GROUP ANNOUNCEMENTS (1-2 per group)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating group announcements...');

  await prisma.groupAnnouncement.createMany({
    data: [
      {
        groupId: groupFirstTime.id,
        title: 'Welcome to First-Time Fathers Club!',
        body: 'Welcome to all new members! This is your safe space to ask anything — no question is too basic or too silly. We\'ve all been there. Introduce yourself in the comments and tell us about your journey so far. Are you expecting, just brought baby home, or somewhere in between? We\'re here for you.',
        isPinned: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
      {
        groupId: groupFirstTime.id,
        title: 'Monthly Virtual Coffee Chat - February',
        body: 'Our February virtual coffee chat is scheduled for Saturday, February 15th at 9:00 AM EST. Grab your coffee (or energy drink — no judgment), hop on the Zoom link, and hang out with fellow new dads. Last month we had a great turnout and the conversation about sleep training was incredibly helpful. See you there!',
        isPinned: false,
        createdAt: new Date('2026-02-01T10:00:00Z'),
      },
      {
        groupId: groupSingleDads.id,
        title: 'Resource List: Legal Aid & Support Services',
        body: 'We\'ve compiled a list of free and low-cost legal aid services, counseling resources, and support organizations specifically for single fathers. Check the pinned document in our resources section. If you know of any resources in your area that should be added, please comment below. Remember: asking for help is a strength, not a weakness.',
        isPinned: true,
        createdAt: new Date('2026-01-05T12:00:00Z'),
      },
      {
        groupId: groupFitness.id,
        title: 'February Challenge: 100 Pushups a Day',
        body: 'The February fitness challenge is here! This month we\'re doing 100 pushups a day. Before you panic — you don\'t have to do them all at once. Break them up throughout the day: 20 before breakfast, 20 at lunch, 20 during nap time, 20 after dinner, 20 before bed. Modified pushups absolutely count. Post your daily check-in to stay accountable. Let\'s go, dads!',
        isPinned: true,
        createdAt: new Date('2026-02-01T06:00:00Z'),
      },
      {
        groupId: groupFitness.id,
        title: 'January Challenge Results',
        body: 'Incredible work on the January plank challenge, everyone! We had 14 dads complete all 31 days. Special shoutout to @raj who went from a 30-second plank to holding 2 minutes by the end of the month. Proof that consistency beats everything. Rest up this weekend — February challenge drops Monday!',
        isPinned: false,
        createdAt: new Date('2026-01-31T20:00:00Z'),
      },
      {
        groupId: groupWorking.id,
        title: 'Welcome & Group Guidelines',
        body: 'Welcome to the Working Dads Network! This group is for dads navigating the complex intersection of career ambitions and family life. Share your wins, your struggles, and your strategies. A few ground rules: be respectful of different career paths and working arrangements, keep advice constructive, and remember that every family\'s situation is unique. There\'s no one-size-fits-all answer to work-life balance.',
        isPinned: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
      {
        groupId: groupWorking.id,
        title: 'Poll: What\'s Your Biggest Work-Life Challenge?',
        body: 'We want to focus our upcoming discussions on what matters most to you. Drop a comment with your biggest work-life balance challenge right now. Is it time management? Guilt? Career advancement slowing down? Remote work boundaries? Travel? We\'ll use your responses to plan focused discussion threads throughout February.',
        isPinned: false,
        createdAt: new Date('2026-02-03T09:00:00Z'),
      },
    ],
  });

  console.log('  Created 7 group announcements.\n');

  // ═══════════════════════════════════════════════════════════
  // 8. ARTICLE CATEGORIES (4)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating article categories...');

  const artCatParenting = await prisma.articleCategory.create({
    data: { name: 'Parenting Guides', slug: 'parenting-guides' },
  });

  const artCatHealth = await prisma.articleCategory.create({
    data: { name: 'Health & Wellness', slug: 'health-wellness' },
  });

  const artCatRelationship = await prisma.articleCategory.create({
    data: { name: 'Relationship Advice', slug: 'relationship-advice' },
  });

  const artCatDadLife = await prisma.articleCategory.create({
    data: { name: 'Dad Life', slug: 'dad-life' },
  });

  console.log('  Created 4 article categories.\n');

  // ═══════════════════════════════════════════════════════════
  // 9. ARTICLES (8)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating articles...');

  await prisma.article.create({
    data: {
      title: 'The Ultimate Guide to Surviving Your First Year as a Dad',
      slug: 'ultimate-guide-surviving-first-year-dad',
      excerpt: 'Everything you need to know about your first year of fatherhood, from sleepless nights to first steps.',
      body: `Becoming a father is one of the most transformative experiences in a man's life. Nothing can truly prepare you for the moment you hold your child for the first time. This guide is designed to help you navigate the beautiful chaos of your first year.\n\nThe first three months — often called the "fourth trimester" — are about survival. Your baby is adjusting to life outside the womb, and you're adjusting to life as a dad. Sleep will be scarce, and that's normal. Accept help when it's offered, sleep when the baby sleeps (yes, it's cliché but it's true), and don't try to be a hero. Asking for help is not a weakness; it's wisdom.\n\nMonths three through six bring the first smiles, the first laughs, and the beginning of a routine. This is when many dads start to feel the bond deepen. Take advantage of this period to establish rituals — morning walks, bath time, bedtime stories. These small, consistent moments become the foundation of your relationship with your child.\n\nThe second half of the year brings mobility, solid foods, and a whole new set of challenges and joys. Baby-proof everything (and then baby-proof it again, because they will find the one thing you missed). Remember that every baby develops at their own pace. Don't compare your child to others, and don't compare yourself to other dads. You're doing better than you think.\n\nFinally, take care of yourself. You can't pour from an empty cup. Exercise, maintain friendships, keep doing things you enjoy. A happy, healthy dad is the best thing you can be for your child.`,
      authorId: author.id,
      categoryId: artCatParenting.id,
      tags: ['new-dad', 'first-year', 'parenting-guide', 'baby-care', 'fatherhood'],
      publishedAt: new Date('2025-10-15T09:00:00Z'),
      createdAt: new Date('2025-10-15T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: '5 Exercises Every Dad Can Do in 15 Minutes',
      slug: '5-exercises-every-dad-15-minutes',
      excerpt: 'No gym required. These quick, effective exercises are designed for busy dads who want to stay fit.',
      body: `Time is the number one barrier to fitness for dads. Between work, childcare, and household responsibilities, finding an hour for the gym feels impossible. The good news? You don't need an hour. You don't even need 30 minutes. These five exercises, done consistently for just 15 minutes, will keep you strong, healthy, and energized.\n\nExercise one: Pushups. The king of bodyweight exercises. Start with three sets of as many reps as you can manage with good form. Modify on your knees if needed — there's no shame in it. Pushups work your chest, shoulders, triceps, and core all at once.\n\nExercise two: Bodyweight squats. Your legs are the biggest muscle group in your body, and you use them constantly as a dad — picking up kids, carrying car seats, chasing toddlers. Three sets of 15-20 reps. Go as low as you can while keeping your heels on the ground.\n\nExercise three: Plank holds. Core strength is essential for dads. A strong core protects your back (critical when you're lifting a 25-pound toddler fifty times a day). Hold for 30 seconds, rest 15 seconds, repeat three times. Build up from there.\n\nExercise four: Lunges. Alternating legs, 10 per side, three sets. These build functional leg strength and balance. Bonus: your toddler will think you're doing a funny walk and try to copy you.\n\nExercise five: Burpees. Yes, everyone hates them. That's because they work. Just five at the end of your workout will spike your heart rate and give you a cardiovascular boost. Start with five. If that's easy, do ten. If ten is easy, you're lying.\n\nDo this routine three times a week. In four weeks, you'll notice a difference. In eight weeks, others will notice. In twelve weeks, your kids won't be able to outrun you at the park anymore.`,
      authorId: author.id,
      categoryId: artCatHealth.id,
      tags: ['fitness', 'exercise', 'health', 'quick-workouts', 'dad-fitness'],
      publishedAt: new Date('2025-11-01T09:00:00Z'),
      createdAt: new Date('2025-11-01T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: "Understanding Your Baby's Sleep Patterns",
      slug: 'understanding-baby-sleep-patterns',
      excerpt: 'A pediatrician dad breaks down the science of infant sleep and practical strategies for better nights.',
      body: `As both a pediatrician and a father, I've lived the sleep deprivation on both sides of the equation. Understanding why babies sleep the way they do can help you cope with the exhaustion and make better decisions about sleep strategies.\n\nNewborns sleep 16-17 hours a day, but in short bursts of 2-4 hours. This is biological, not behavioral. Their stomachs are tiny, they need frequent feeding, and their circadian rhythm hasn't developed yet. They literally don't know the difference between day and night for the first 6-8 weeks.\n\nAround 3-4 months, something magical starts to happen: sleep consolidation. Babies begin to develop longer stretches of nighttime sleep. This is also when sleep regressions hit, which can feel devastating when you thought you were turning a corner. Sleep regressions are actually developmental progressions — your baby's brain is growing and reorganizing, and sleep temporarily suffers.\n\nBetween 4-6 months, most babies are developmentally capable of sleeping longer stretches without feeding. This is when many families consider sleep training. There are multiple approaches — from gradual methods like "fading" to more structured approaches like "Ferber." No single method is right for every family. Discuss options with your pediatrician and choose what aligns with your parenting values.\n\nPractical tips that work regardless of your approach: keep the room dark and cool (68-72 degrees), use white noise, establish a consistent bedtime routine, and put baby down drowsy but awake when possible. And remember — this phase is temporary. It doesn't feel like it at 3am, but it is.`,
      authorId: author.id,
      categoryId: artCatParenting.id,
      tags: ['baby-sleep', 'sleep-training', 'newborn', 'pediatrician-advice', 'sleep-regression'],
      publishedAt: new Date('2025-11-20T09:00:00Z'),
      createdAt: new Date('2025-11-20T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: 'Nutrition Guide for Busy Dads',
      slug: 'nutrition-guide-busy-dads',
      excerpt: 'Simple, practical nutrition strategies for dads who barely have time to eat, let alone meal prep.',
      body: `Let's be honest: when you're a busy dad, nutrition often takes a back seat. You're eating your kid's leftover chicken nuggets for lunch, surviving on coffee until 2pm, and calling a bowl of cereal "dinner" after the kids go to bed. Sound familiar? Let's fix that without making your life harder.\n\nThe foundation of good nutrition for busy dads is what I call "anchor meals." Pick one meal per day that you commit to making nutritious. For most dads, this is either breakfast (before the chaos begins) or dinner (when you're cooking for the family anyway). Build that meal around protein, vegetables, and complex carbs. The other meals can be simpler — even imperfect nutrition is better than no nutrition.\n\nMeal prep doesn't have to mean Sunday afternoons spent in the kitchen. Try "prep components, not meals." Cook a batch of rice, grill a pack of chicken breasts, chop a container of vegetables. Throughout the week, mix and match these components into different meals. Monday it's a chicken rice bowl, Tuesday it's chicken wraps, Wednesday it's chicken stir-fry. Same ingredients, different meals, minimal effort.\n\nHydration is the most overlooked aspect of dad nutrition. Most of us are chronically dehydrated, which causes fatigue, irritability, and poor concentration — symptoms we blame on sleep deprivation. Keep a large water bottle with you at all times. If you're drinking coffee, match each cup with a glass of water.\n\nFinally, stop the guilt cycle. You had pizza for lunch? Fine. You ate your kid's leftover mac and cheese? That counts as eating. Nutrition is about patterns over weeks and months, not individual meals. Be kind to yourself and make small improvements over time. Progress, not perfection.`,
      authorId: author.id,
      categoryId: artCatHealth.id,
      tags: ['nutrition', 'meal-prep', 'healthy-eating', 'busy-dad', 'health'],
      publishedAt: new Date('2025-12-10T09:00:00Z'),
      createdAt: new Date('2025-12-10T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: 'Building Strong Bonds: Quality Time Ideas',
      slug: 'building-strong-bonds-quality-time-ideas',
      excerpt: 'Creative, practical ideas for meaningful one-on-one time with your kids at every age.',
      body: `Quality time doesn't require elaborate plans, expensive outings, or Pinterest-worthy activities. The best bonding happens in ordinary moments when you're fully present. Here are ideas organized by age group that have worked for dads in our community.\n\nFor babies (0-12 months): Skin-to-skin contact, narrating your daily activities ("Now Daddy is making coffee — can you smell that?"), reading board books with exaggerated voices, tummy time together on the floor, and taking walks with baby in a carrier. At this age, it's about presence and voice. Your baby is learning you through your touch, your smell, and your voice patterns.\n\nFor toddlers (1-3 years): Build block towers (and let them knock them down — that's the fun part), play in water (bath time, water table, puddles), go on "adventure walks" where your toddler leads and you follow, cook simple things together (stirring is a thrill at this age), and dance to music. Toddlers don't need expensive toys; they need your attention and enthusiasm.\n\nFor preschoolers (3-5 years): Start a garden together, create art projects, build forts out of blankets, play simple board games, tell stories where they pick the characters, and start introducing sports through play (not instruction — just play). This is the golden age of imagination. Enter their world and let them lead.\n\nFor school-age kids (5-12 years): Establish a special "date" — weekly one-on-one time doing something they choose. Learn something new together (a language, an instrument, a sport). Start a tradition (Saturday morning pancakes, Friday movie night). Ask open-ended questions about their day and actually listen to the answers. At this age, being interested in their interests is the most powerful bonding tool you have.\n\nThe common thread across all ages: put your phone away. Fifteen minutes of undivided attention beats two hours of distracted presence every single time.`,
      authorId: author.id,
      categoryId: artCatDadLife.id,
      tags: ['bonding', 'quality-time', 'activities', 'father-child', 'parenting'],
      publishedAt: new Date('2026-01-05T09:00:00Z'),
      createdAt: new Date('2026-01-05T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: "Managing Stress: A Dad's Mental Health Guide",
      slug: 'managing-stress-dad-mental-health-guide',
      excerpt: 'Practical strategies for managing the unique stress that comes with fatherhood.',
      body: `Stress in fatherhood is not a sign of failure — it's a sign of caring. But left unmanaged, chronic stress can damage your health, your relationships, and your ability to be the dad you want to be. Here's a practical guide to recognizing and managing dad stress.\n\nFirst, recognize the signs. Dad stress often manifests differently than you'd expect. It's not always anxiety or worry. It can look like irritability over small things, withdrawing from your partner, losing interest in activities you used to enjoy, difficulty sleeping even when the baby is sleeping, or a persistent feeling of being overwhelmed. If any of these sound familiar, you're not alone — and you're not broken.\n\nThe most effective stress management technique for dads is what psychologists call "microbreaks." These are 2-5 minute breaks throughout the day where you consciously shift your nervous system from stress mode to rest mode. Try this: when you feel tension building, step outside for two minutes. Take five deep breaths — inhale for four counts, hold for four, exhale for six. Look at something green (trees, grass, plants). That's it. It sounds too simple to work, but the research is clear: these microbreaks significantly reduce cortisol levels.\n\nExercise is the most underutilized antidepressant available to dads. Even 15 minutes of moderate activity — a brisk walk with the stroller, a quick bodyweight workout, playing actively with your kids — triggers the release of endorphins and BDNF (brain-derived neurotrophic factor), which literally helps your brain cope with stress better.\n\nTalk to someone. This is where many dads struggle the most. We're socialized to handle things on our own, to be the rock, to not complain. But bottling up stress doesn't make you strong — it makes you a pressure cooker. Find your outlet: a trusted friend, a therapist, an online community, your partner. Vulnerability is not weakness; it's courage.\n\nFinally, know when to get professional help. If stress is interfering with your daily functioning, your relationships, or your ability to care for your children, talk to a healthcare provider. Therapy, medication, or a combination of both can be life-changing. There is no medal for suffering in silence.`,
      authorId: author.id,
      categoryId: artCatHealth.id,
      tags: ['mental-health', 'stress-management', 'self-care', 'therapy', 'wellness'],
      publishedAt: new Date('2026-01-20T09:00:00Z'),
      createdAt: new Date('2026-01-20T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: 'Co-Parenting Communication Strategies',
      slug: 'co-parenting-communication-strategies',
      excerpt: 'Evidence-based communication techniques for effective co-parenting, whether you are together or separated.',
      body: `Effective co-parenting communication is the single biggest predictor of positive outcomes for children in any family structure — whether parents are together, separated, or divorced. Here are strategies that work, based on research and real-world experience.\n\nStrategy one: Use "I" statements instead of "you" accusations. "I feel overwhelmed when the morning routine falls entirely on me" lands completely differently than "You never help in the mornings." The first invites collaboration. The second triggers defensiveness. This is a small linguistic shift with enormous impact.\n\nStrategy two: Establish a regular "parenting meeting." This might sound corporate, but it works. Set aside 20 minutes each week to discuss upcoming schedules, concerns about the kids, and household logistics. Having a dedicated time for these conversations prevents them from ambushing your evenings or erupting during stressful moments.\n\nStrategy three: For separated co-parents, keep communication child-focused and business-like. This doesn't mean cold — it means disciplined. Before sending a message, ask yourself: "Is this about the kids' wellbeing?" If yes, send it. If it's about relitigating the relationship, don't. Co-parenting apps can help maintain this boundary by providing a structured communication platform.\n\nStrategy four: Acknowledge and validate before problem-solving. When your co-parent raises a concern, your first response should be acknowledgment: "I hear you. That sounds really frustrating." Not "Well, here's what you should do..." or "That's not a big deal." Feeling heard is a prerequisite for productive problem-solving.\n\nStrategy five: Present a united front to the kids. Even when you disagree behind closed doors (and you will — that's normal), present consistent expectations and rules to your children. Kids are remarkably skilled at finding gaps between parents and exploiting them. Regular parenting meetings help maintain consistency.`,
      authorId: author.id,
      categoryId: artCatRelationship.id,
      tags: ['co-parenting', 'communication', 'relationships', 'separated-parents', 'teamwork'],
      publishedAt: new Date('2026-02-01T09:00:00Z'),
      createdAt: new Date('2026-02-01T09:00:00Z'),
    },
  });

  await prisma.article.create({
    data: {
      title: 'Teaching Emotional Intelligence to Your Kids',
      slug: 'teaching-emotional-intelligence-kids',
      excerpt: 'How dads can help their children develop emotional intelligence from an early age.',
      body: `Emotional intelligence — the ability to recognize, understand, and manage emotions — is one of the most valuable skills you can teach your child. Research consistently shows that high emotional intelligence predicts success in relationships, career, and overall life satisfaction better than IQ. And dads play a crucial role in developing it.\n\nStart by naming emotions. When your toddler is crying because their tower fell down, say "You're feeling frustrated because your blocks fell. That's really disappointing." You're not fixing the problem — you're giving them vocabulary for their inner experience. Children who can name their emotions are better able to manage them. Make it a regular practice: "I notice you're feeling excited!" or "It looks like you're a little worried about tomorrow."\n\nModel emotional expression yourself. This is where many dads have the biggest opportunity for growth. When you're frustrated, say so: "Daddy's feeling frustrated right now because traffic made us late. I'm going to take some deep breaths to feel better." When you're sad, it's okay to show it. When you're happy, be expressive about it. Your children learn emotional literacy primarily by watching you.\n\nTeach the difference between feelings and behavior. All feelings are valid; not all behaviors are. "It's okay to feel angry that your sister took your toy. It's not okay to hit her. Let's figure out a better way to handle that anger." This distinction is fundamental: feelings are information, behavior is a choice.\n\nPractice empathy together. When reading books, pause and ask: "How do you think that character is feeling?" When a friend is sad at the playground, ask: "What could we do to help them feel better?" When you see someone struggling in public, narrate your empathy: "That person looks like they're having a tough day. I hope things get better for them."\n\nFinally, create a safe emotional environment at home. Your children need to know that they can express any emotion without judgment or punishment. "Big boys don't cry" has done incalculable damage across generations. Instead, try: "I can see you're really hurting. I'm here." That's the foundation of emotional intelligence, and it starts with you, Dad.`,
      authorId: author.id,
      categoryId: artCatDadLife.id,
      tags: ['emotional-intelligence', 'child-development', 'parenting-skills', 'empathy', 'feelings'],
      publishedAt: new Date('2026-02-10T09:00:00Z'),
      createdAt: new Date('2026-02-10T09:00:00Z'),
    },
  });

  console.log('  Created 8 articles.\n');

  // ═══════════════════════════════════════════════════════════
  // 10. REVIEW CATEGORIES (4)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating review categories...');

  const revCatStrollers = await prisma.reviewCategory.create({
    data: { name: 'Strollers & Carriers', slug: 'strollers-carriers' },
  });

  const revCatDiapers = await prisma.reviewCategory.create({
    data: { name: 'Diapers & Essentials', slug: 'diapers-essentials' },
  });

  const revCatToys = await prisma.reviewCategory.create({
    data: { name: 'Toys & Games', slug: 'toys-games' },
  });

  const revCatTech = await prisma.reviewCategory.create({
    data: { name: 'Tech & Gadgets', slug: 'tech-gadgets' },
  });

  console.log('  Created 4 review categories.\n');

  // ═══════════════════════════════════════════════════════════
  // 11. REVIEWS (10)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating reviews...');

  await prisma.review.createMany({
    data: [
      {
        title: 'UPPAbaby Vista V2 - Worth Every Penny',
        body: `After six months of daily use, I can confidently say the UPPAbaby Vista V2 is the best stroller investment we made. Yes, it's expensive — but the build quality, smooth ride, and massive underseat basket justify the price.\n\nThe one-handed fold is a game-changer for solo dad outings. I can hold my son in one arm and collapse the stroller with the other. The reversible seat means he can face me or face forward depending on his mood. And the suspension system handles cracked sidewalks and gravel paths without waking a sleeping baby.\n\nThe only downside is the weight — at 27 lbs, it's not light. Loading it into the car takes some effort. But for a primary stroller that can convert to a double when baby #2 arrives, it's unbeatable.\n\nRating: 5/5 for families who want a premium, long-term stroller solution.`,
        rating: 5,
        authorId: john.id,
        categoryId: revCatStrollers.id,
        productName: 'UPPAbaby Vista V2',
        createdAt: new Date('2026-01-10T10:00:00Z'),
      },
      {
        title: 'Baby Jogger City Mini GT2 - Best for Active Dads',
        body: `If you're a dad who likes to walk, run, or just move fast, the Baby Jogger City Mini GT2 is your stroller. I've taken this thing on hiking trails, through airports, and on daily 3-mile walks, and it handles everything.\n\nThe one-hand quick-fold is legitimately one-handed (unlike some strollers that claim this but require a PhD to operate). The all-terrain wheels handle grass, gravel, and sand without getting stuck. And the hand-activated brake is intuitive — no fumbling with a foot bar.\n\nWhat I love most is the size. It's compact enough for restaurant aisles and store checkouts but roomy enough that my tall 2-year-old is comfortable. The canopy coverage is excellent for sunny days.\n\nMinor cons: the underseat basket is smaller than the Vista, and the seat doesn't reverse. But for the price (about half the Vista), these are minor trade-offs. Highly recommend for active families.`,
        rating: 4,
        authorId: alex.id,
        categoryId: revCatStrollers.id,
        productName: 'Baby Jogger City Mini GT2',
        createdAt: new Date('2026-01-15T14:00:00Z'),
      },
      {
        title: 'Pampers Swaddlers - The Reliable Choice',
        body: `We've tried probably every diaper brand on the market, and Pampers Swaddlers remain our go-to for our newborn. The wetness indicator strip alone makes them worth it for new dads — no more guessing whether it's time for a change.\n\nThe fit is consistently good across sizes, the absorbency handles overnight without leaks (most of the time), and the material is soft enough that we haven't had any rash issues. They also have a notch cut out for the umbilical cord stump in the newborn size, which is a thoughtful detail.\n\nThe main downside is cost. At full retail price, these add up fast. We buy in bulk during sales and it helps, but they're definitely not the budget option. Also, the scent is stronger than I'd prefer — I'd love an unscented version.\n\nOverall: the reliable, consistent choice. Not the cheapest, but you get what you pay for.`,
        rating: 4,
        authorId: carlos.id,
        categoryId: revCatDiapers.id,
        productName: 'Pampers Swaddlers',
        createdAt: new Date('2026-01-20T09:00:00Z'),
      },
      {
        title: 'Honest Company Diapers - Great for Sensitive Skin',
        body: `We switched to Honest Company diapers after our daughter developed a rash with conventional brands. The difference was noticeable within days. These diapers are plant-based, hypoallergenic, and free from chlorine processing, fragrances, and lotions.\n\nThe absorbency is decent but not as strong as Pampers for overnight. We use these during the day and switch to a different brand for nighttime. The designs are cute (my wife cares about this more than I do, but I'll admit the avocado print is adorable).\n\nThey're pricier than mainstream brands, but the Subscribe & Save option on their website brings the cost down to reasonable territory. The quality has been consistent — we've been using them for eight months without issues.\n\nIf your child has sensitive skin, these are absolutely worth trying. If skin isn't a concern, mainstream brands offer better absorbency for less money.`,
        rating: 4,
        authorId: david.id,
        categoryId: revCatDiapers.id,
        productName: 'Honest Company Diapers',
        createdAt: new Date('2026-01-25T11:00:00Z'),
      },
      {
        title: 'LEGO Duplo Starter Set - Hours of Entertainment',
        body: `Every dad should own a LEGO Duplo set. My 2.5-year-old has been playing with this starter set daily for four months, and I genuinely enjoy building with him. The large pieces are perfect for small hands — easy to connect, satisfying to snap together, and impossible to swallow.\n\nWhat I love about Duplo specifically is that it grows with the child. At first, my son just stacked blocks. Now he's building "houses" and "rockets" and narrating elaborate stories. It's incredible watching his creativity develop in real time.\n\nThe build quality is outstanding — these are LEGO, after all. We've dropped them, stepped on them (OW), thrown them, and they look brand new. The colors are vibrant and the pieces are easy to clean.\n\nOnly complaint: stepping on a Duplo block at 2 AM while responding to a crying baby is a level of pain that should be classified as a war crime. Get a storage bin. Use it. Trust me.`,
        rating: 5,
        authorId: raj.id,
        categoryId: revCatToys.id,
        productName: 'LEGO Duplo Starter Set',
        createdAt: new Date('2026-01-28T15:00:00Z'),
      },
      {
        title: 'Fisher-Price Laugh & Learn - Surprisingly Educational',
        body: `I was skeptical of electronic learning toys, but the Fisher-Price Laugh & Learn Smart Stages line won me over. We have the puppy and the activity table, and my 14-month-old lights up every time she plays with them.\n\nThe three-stage learning progression is clever — the toys adapt from simple songs and sounds (stage 1) to counting and shapes (stage 2) to imaginative play prompts (stage 3). The volume control is a sanity-saver (two levels, both reasonable), and the songs are catchy without being maddening.\n\nDurability has been solid. These toys have been drooled on, thrown across the room, and used as teething devices, and they still work perfectly. Battery life is decent — we change them every 3-4 months.\n\nAt the $15-25 price point, these are exceptional value. Not a replacement for reading and human interaction, but a great supplement for independent play while dad makes dinner.`,
        rating: 4,
        authorId: marcus.id,
        categoryId: revCatToys.id,
        productName: 'Fisher-Price Laugh & Learn Smart Stages Puppy',
        createdAt: new Date('2026-02-01T10:00:00Z'),
      },
      {
        title: 'Nanit Pro Baby Monitor - The Tesla of Baby Monitors',
        body: `The Nanit Pro is expensive. Let's get that out of the way. But if you're a data-driven dad (and which of us isn't?), this monitor is extraordinary. The sleep tracking alone is worth it — it monitors sleep patterns, provides insights, and generates reports that helped us optimize our daughter's sleep routine.\n\nThe camera quality is the best I've seen in a baby monitor. 1080p HD, excellent night vision, and a wide-angle lens that covers the entire crib. The split-screen feature lets you view multiple cameras, and the two-way audio is clear.\n\nThe breathing wear (sold separately) tracks breathing motion without any contact sensors on the baby. It uses the camera to detect chest movement. As a new dad with anxiety, this feature alone helped me sleep better.\n\nThe app is well-designed but requires a subscription ($10/month) for full features. That's my biggest gripe — at this price point, the premium features should be included. But overall, if budget isn't the primary concern, this is the best baby monitor on the market.`,
        rating: 5,
        authorId: john.id,
        categoryId: revCatTech.id,
        productName: 'Nanit Pro Baby Monitor',
        createdAt: new Date('2026-02-03T13:00:00Z'),
      },
      {
        title: 'Hatch Rest Sound Machine - More Than White Noise',
        body: `The Hatch Rest has become such an integral part of our bedtime routine that we've bought two — one for home and one for travel. It combines a sound machine, night light, and time-to-rise alert in one device, all controlled from your phone.\n\nThe sound options are excellent — white noise, brown noise, rain, ocean, and more. The volume range goes from barely audible to "I can't hear the toddler screaming in the next room," which is occasionally necessary. The night light colors are customizable and the brightness range is perfect.\n\nWhat sets the Hatch apart is the programmable routines. We have our bedtime sequence automated: at 7:00 PM it turns to a warm orange light with rain sounds. At 7:30 it switches to red light with white noise. At 6:30 AM it turns green, which signals to our older child that it's okay to get out of bed. Life-changing.\n\nThe app requires Bluetooth, which means you need to be within range to make changes. A Wi-Fi option would be welcome. But at $70, this is one of the best value purchases we've made as parents. Essential gear.`,
        rating: 5,
        authorId: david.id,
        categoryId: revCatTech.id,
        productName: 'Hatch Rest Sound Machine',
        createdAt: new Date('2026-02-05T16:00:00Z'),
      },
      {
        title: 'Owlet Smart Sock - Peace of Mind Has a Price',
        body: `The Owlet Smart Sock monitors your baby's heart rate and oxygen levels while they sleep. As a first-time dad with significant newborn anxiety, I wanted this for peace of mind. Here's my honest take after four months of use.\n\nThe technology works. The sock tracks heart rate and SpO2 accurately (I compared it to a hospital pulse oximeter during a pediatrician visit). The base station glows green when everything is normal and alerts you if readings go outside the preset range. Setup is straightforward and the app is clean.\n\nHere's the caveat: my pediatrician cautioned me that the Owlet can increase anxiety for some parents. False alarms happen — the sock shifts during sleep, the baby kicks it half off, and suddenly you're sprinting to the nursery at 3 AM for a perfectly fine baby. We had about one false alarm per week in the first month.\n\nThe sock also only fits well from about 1-18 months, and the socks themselves wear out and need replacement ($30 per pair). At $300 for the monitor plus ongoing sock costs, it's a significant investment.\n\nMy verdict: if you're an anxious parent and understanding that false alarms happen, the Owlet provides genuine peace of mind. If you're already sleeping fine, it might create more anxiety than it solves. Know yourself.`,
        rating: 3,
        authorId: carlos.id,
        categoryId: revCatTech.id,
        productName: 'Owlet Smart Sock 3',
        createdAt: new Date('2026-02-07T10:00:00Z'),
      },
      {
        title: 'Baby Brezza Formula Pro Advanced - The Formula Game-Changer',
        body: `If you're a formula-feeding family, the Baby Brezza Formula Pro Advanced is the closest thing to having a barista for your baby. It dispenses warm, perfectly mixed formula at the push of a button. During those 3 AM feedings, this machine is your best friend.\n\nSetup takes about 10 minutes. You load formula powder in the top, fill the water tank, select the bottle size and temperature, and press start. Eight seconds later, you have a warm, ready-to-drink bottle. Eight. Seconds. Compare that to the half-awake stumbling around the kitchen measuring, mixing, and warming that formula feeding usually requires.\n\nThe machine is consistent — every bottle comes out at the same concentration and temperature. The water tank holds enough for about 8 bottles, and the powder container holds about 20 bottles' worth.\n\nPotential issues: it requires regular cleaning (weekly) and the formula funnel can clog if you don't maintain it. It only works with specific formula types (check compatibility before buying). And at $200, it's not cheap.\n\nBut here's the math: if it saves you 10 minutes per feeding and you do 6 feedings a day, that's an hour per day. Over a year of formula feeding, that's 365 hours. For $200, that's about 55 cents per hour of your life back. Worth it.`,
        rating: 4,
        authorId: raj.id,
        categoryId: revCatTech.id,
        productName: 'Baby Brezza Formula Pro Advanced',
        createdAt: new Date('2026-02-10T09:00:00Z'),
      },
    ],
  });

  console.log('  Created 10 reviews.\n');

  // ═══════════════════════════════════════════════════════════
  // 12. EVENTS (3)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating events...');

  const eventPark = await prisma.event.create({
    data: {
      title: 'Dad & Kids Saturday Park Meetup',
      description: 'Join us for a casual Saturday morning at Zilker Park! Bring the kids, bring snacks, and come hang out with other dads in the Austin area. We\'ll have a designated area near the big oak tree by the playground. No agenda, no pressure — just dads and kids having fun together. All ages welcome. We\'ll be there rain or shine (we\'ll move to the covered pavilion if it rains).',
      type: EventType.IN_PERSON,
      location: 'Zilker Park, 2100 Barton Springs Rd, Austin, TX 78704',
      startDate: new Date('2026-02-22T10:00:00Z'),
      endDate: new Date('2026-02-22T13:00:00Z'),
      maxAttendees: 30,
      createdBy: john.id,
    },
  });

  const eventOnline = await prisma.event.create({
    data: {
      title: 'New Dad Support Group - Online Session',
      description: 'A virtual support group for new and expecting fathers. This is a judgment-free, confidential space to share your experiences, ask questions, and connect with other dads going through the same life transition. Led by our community moderator Mike, with occasional guest appearances from Dr. James Parker. No topic is off-limits. Whether you\'re dealing with sleep deprivation, relationship changes, work-life balance, or just want to vent — this is your space.',
      type: EventType.ONLINE,
      eventUrl: 'https://zoom.us/j/diaperdad-newsupport',
      startDate: new Date('2026-02-18T20:00:00Z'),
      endDate: new Date('2026-02-18T21:30:00Z'),
      maxAttendees: 50,
      createdBy: moderator.id,
    },
  });

  const eventCamping = await prisma.event.create({
    data: {
      title: 'Father-Son Camping Weekend',
      description: 'An unforgettable weekend camping trip for dads and their kids (ages 5+). We\'ll set up camp Friday evening, spend Saturday hiking, fishing, and cooking over the fire, and head home Sunday morning. All experience levels welcome — we\'ll have experienced campers who can help first-timers with tent setup and fire-building. Gear list will be shared upon registration. This is about unplugging, getting outdoors, and creating memories that will last a lifetime.',
      type: EventType.IN_PERSON,
      location: 'Lost Maples State Natural Area, 37221 FM 187, Vanderpool, TX 78885',
      startDate: new Date('2026-03-07T16:00:00Z'),
      endDate: new Date('2026-03-09T11:00:00Z'),
      maxAttendees: 20,
      createdBy: alex.id,
    },
  });

  console.log('  Created 3 events.\n');

  // ═══════════════════════════════════════════════════════════
  // 13. EVENT REGISTRATIONS (3-8 per event)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating event registrations...');

  const eventRegistrations = [
    // Park Meetup
    { eventId: eventPark.id, userId: john.id },
    { eventId: eventPark.id, userId: carlos.id },
    { eventId: eventPark.id, userId: david.id },
    { eventId: eventPark.id, userId: raj.id },
    { eventId: eventPark.id, userId: alex.id },
    { eventId: eventPark.id, userId: marcus.id },
    // Online Support Group
    { eventId: eventOnline.id, userId: john.id },
    { eventId: eventOnline.id, userId: tom.id },
    { eventId: eventOnline.id, userId: carlos.id },
    { eventId: eventOnline.id, userId: david.id },
    { eventId: eventOnline.id, userId: raj.id },
    { eventId: eventOnline.id, userId: marcus.id },
    { eventId: eventOnline.id, userId: alex.id },
    { eventId: eventOnline.id, userId: moderator.id },
    // Camping Weekend
    { eventId: eventCamping.id, userId: alex.id },
    { eventId: eventCamping.id, userId: marcus.id },
    { eventId: eventCamping.id, userId: raj.id },
    { eventId: eventCamping.id, userId: john.id },
    { eventId: eventCamping.id, userId: david.id },
  ];

  for (const reg of eventRegistrations) {
    await prisma.eventRegistration.create({ data: reg });
  }

  console.log(`  Created ${eventRegistrations.length} event registrations.\n`);

  // ═══════════════════════════════════════════════════════════
  // 14. CONVERSATIONS & MESSAGES
  // ═══════════════════════════════════════════════════════════
  console.log('Creating conversations and messages...');

  // --- Conversation 1: John & David (1-on-1) ---
  const convo1 = await prisma.conversation.create({
    data: {
      isGroup: false,
      participants: {
        create: [
          { userId: john.id },
          { userId: david.id },
        ],
      },
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: convo1.id,
        senderId: john.id,
        body: 'Hey David, I saw your comment about bath time bonding. Do you have any tips for a baby who screams the entire time? My daughter hates the water so far.',
        createdAt: new Date('2026-02-06T14:00:00Z'),
        readAt: new Date('2026-02-06T14:05:00Z'),
      },
      {
        conversationId: convo1.id,
        senderId: david.id,
        body: 'Oh man, we went through that phase too! A few things that helped: make sure the water is warm enough (not just lukewarm), try getting in the tub WITH her for skin-to-skin, and start with sponge baths until she adjusts. Also, singing helps distract them.',
        createdAt: new Date('2026-02-06T14:10:00Z'),
        readAt: new Date('2026-02-06T14:12:00Z'),
      },
      {
        conversationId: convo1.id,
        senderId: john.id,
        body: 'Getting in with her is a great idea. I hadn\'t thought of that. What temperature do you keep the water at?',
        createdAt: new Date('2026-02-06T14:15:00Z'),
        readAt: new Date('2026-02-06T14:20:00Z'),
      },
      {
        conversationId: convo1.id,
        senderId: david.id,
        body: 'Around 98-100 degrees F. Get a bath thermometer if you don\'t have one — total game-changer. Also, we put a warm washcloth on his belly during the bath so he doesn\'t get cold. Babies lose heat fast in water.',
        createdAt: new Date('2026-02-06T14:25:00Z'),
        readAt: new Date('2026-02-06T14:30:00Z'),
      },
      {
        conversationId: convo1.id,
        senderId: john.id,
        body: 'Ordering a bath thermometer right now. Thanks so much, David. This community is seriously the best thing I\'ve found since becoming a dad.',
        createdAt: new Date('2026-02-06T14:35:00Z'),
        readAt: new Date('2026-02-06T15:00:00Z'),
      },
    ],
  });

  // --- Conversation 2: Marcus & Raj (1-on-1) ---
  const convo2 = await prisma.conversation.create({
    data: {
      isGroup: false,
      participants: {
        create: [
          { userId: marcus.id },
          { userId: raj.id },
        ],
      },
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: convo2.id,
        senderId: marcus.id,
        body: 'Hey Raj, saw your post about working from home with a toddler. I\'m about to start a remote position and I\'m nervous about managing it as a single dad. Any advice?',
        createdAt: new Date('2026-02-08T10:00:00Z'),
        readAt: new Date('2026-02-08T10:15:00Z'),
      },
      {
        conversationId: convo2.id,
        senderId: raj.id,
        body: 'Congrats on the new gig! Biggest advice: establish a routine immediately. Kids thrive on predictability. Map out your day in blocks — work blocks, kid blocks, overlap blocks. And be honest with your manager about your situation. Most employers are more understanding than you\'d expect.',
        createdAt: new Date('2026-02-08T10:20:00Z'),
        readAt: new Date('2026-02-08T10:25:00Z'),
      },
      {
        conversationId: convo2.id,
        senderId: marcus.id,
        body: 'That\'s reassuring. My kids are school-age so it\'s mostly the after-school hours I\'m worried about. Do you use any kind of childcare or after-school program?',
        createdAt: new Date('2026-02-08T10:30:00Z'),
        readAt: new Date('2026-02-08T10:45:00Z'),
      },
      {
        conversationId: convo2.id,
        senderId: raj.id,
        body: 'We do an after-school program three days a week, which gives me focused work time until 5:30. The other two days I wrap up early and make up hours after bedtime. It\'s not perfect but it works. Also, check if your company has a childcare benefit — mine covers part of the cost and I didn\'t even know about it for the first six months.',
        createdAt: new Date('2026-02-08T11:00:00Z'),
        readAt: new Date('2026-02-08T11:10:00Z'),
      },
    ],
  });

  // --- Conversation 3: Group Chat "Dad Fitness Crew" ---
  const convo3 = await prisma.conversation.create({
    data: {
      isGroup: true,
      name: 'Dad Fitness Crew',
      participants: {
        create: [
          { userId: alex.id },
          { userId: raj.id },
          { userId: marcus.id },
        ],
      },
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: convo3.id,
        senderId: alex.id,
        body: 'Alright guys, who\'s in for the February pushup challenge? 100 a day, broken into sets throughout the day.',
        createdAt: new Date('2026-02-01T07:00:00Z'),
        readAt: new Date('2026-02-01T07:30:00Z'),
      },
      {
        conversationId: convo3.id,
        senderId: raj.id,
        body: 'I\'m in! Starting with sets of 20. Should we post daily check-ins here?',
        createdAt: new Date('2026-02-01T07:15:00Z'),
        readAt: new Date('2026-02-01T07:30:00Z'),
      },
      {
        conversationId: convo3.id,
        senderId: marcus.id,
        body: 'Count me in too. Fair warning though, I might be doing knee pushups for week one. Haven\'t done a real pushup since... actually I don\'t remember. But let\'s go!',
        createdAt: new Date('2026-02-01T07:30:00Z'),
        readAt: new Date('2026-02-01T08:00:00Z'),
      },
      {
        conversationId: convo3.id,
        senderId: alex.id,
        body: 'Modified pushups totally count! The goal is consistency, not perfection. Let\'s post our daily count each evening. Day 1 starts tomorrow.',
        createdAt: new Date('2026-02-01T07:45:00Z'),
        readAt: new Date('2026-02-01T08:00:00Z'),
      },
      {
        conversationId: convo3.id,
        senderId: raj.id,
        body: 'Day 1 done! 5 sets of 20 spread throughout the day. Did a set during my son\'s bath time and he tried to copy me. Cutest workout partner ever.',
        createdAt: new Date('2026-02-02T20:00:00Z'),
        readAt: new Date('2026-02-02T20:30:00Z'),
      },
      {
        conversationId: convo3.id,
        senderId: marcus.id,
        body: 'Day 1 complete! 10 sets of 10 because my arms turned to jelly after the first set of 20. But 100 is 100. My kids thought I was doing a weird exercise game and joined in. They each did about 3 before getting distracted.',
        createdAt: new Date('2026-02-02T21:00:00Z'),
      },
    ],
  });

  console.log('  Created 3 conversations with 15 messages.\n');

  // ═══════════════════════════════════════════════════════════
  // 15. NOTIFICATIONS (8)
  // ═══════════════════════════════════════════════════════════
  console.log('Creating notifications...');

  await prisma.notification.createMany({
    data: [
      {
        userId: john.id,
        type: NotificationType.COMMENT_REPLY,
        title: 'New reply to your post',
        body: 'Alex Thompson replied to your post "First night home - I\'m terrified and amazed"',
        linkUrl: `/forum/posts/${postNewDad1.id}`,
        isRead: true,
        createdAt: new Date('2026-01-15T10:00:00Z'),
      },
      {
        userId: john.id,
        type: NotificationType.POST_UPVOTE,
        title: 'Your post is trending!',
        body: 'Your post "First night home - I\'m terrified and amazed" has reached 40 upvotes!',
        linkUrl: `/forum/posts/${postNewDad1.id}`,
        isRead: true,
        createdAt: new Date('2026-01-20T08:00:00Z'),
      },
      {
        userId: tom.id,
        type: NotificationType.EVENT_REMINDER,
        title: 'Event reminder',
        body: 'New Dad Support Group - Online Session is happening tomorrow at 8:00 PM EST.',
        linkUrl: `/events/${eventOnline.id}`,
        isRead: false,
        createdAt: new Date('2026-02-17T09:00:00Z'),
      },
      {
        userId: marcus.id,
        type: NotificationType.GROUP_INVITE,
        title: 'You were added to a group',
        body: 'You\'ve been added to the "Dad Fitness Challenge" group. Welcome!',
        linkUrl: `/groups/${groupFitness.id}`,
        isRead: true,
        createdAt: new Date('2026-01-28T12:00:00Z'),
      },
      {
        userId: raj.id,
        type: NotificationType.MESSAGE,
        title: 'New message from Marcus Johnson',
        body: 'Marcus Johnson sent you a message about working from home.',
        linkUrl: `/messages/${convo2.id}`,
        isRead: true,
        createdAt: new Date('2026-02-08T10:00:00Z'),
      },
      {
        userId: david.id,
        type: NotificationType.COMMENT_REPLY,
        title: 'New reply to your comment',
        body: 'John Smith replied to your comment on "First night home - I\'m terrified and amazed"',
        linkUrl: `/forum/posts/${postNewDad1.id}`,
        isRead: false,
        createdAt: new Date('2026-01-15T12:00:00Z'),
      },
      {
        userId: alex.id,
        type: NotificationType.EVENT_REMINDER,
        title: 'Your event is coming up',
        body: 'Father-Son Camping Weekend starts in one week! Make sure you have your gear ready.',
        linkUrl: `/events/${eventCamping.id}`,
        isRead: false,
        createdAt: new Date('2026-02-28T09:00:00Z'),
      },
      {
        userId: carlos.id,
        type: NotificationType.SYSTEM,
        title: 'Welcome to DiaperDad!',
        body: 'Welcome to the DiaperDad community! Start by completing your profile and joining a group that matches your interests.',
        linkUrl: '/profile',
        isRead: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
    ],
  });

  console.log('  Created 8 notifications.\n');

  // ═══════════════════════════════════════════════════════════
  // 16. VOTES & BOOKMARKS
  // ═══════════════════════════════════════════════════════════
  console.log('Creating votes and bookmarks...');

  // Votes on posts
  const votes = [
    // Votes on popular posts
    { userId: alex.id, postId: postNewDad1.id, type: VoteType.UP },
    { userId: david.id, postId: postNewDad1.id, type: VoteType.UP },
    { userId: marcus.id, postId: postNewDad1.id, type: VoteType.UP },
    { userId: raj.id, postId: postNewDad1.id, type: VoteType.UP },
    { userId: carlos.id, postId: postNewDad1.id, type: VoteType.UP },
    { userId: tom.id, postId: postNewDad1.id, type: VoteType.UP },

    { userId: john.id, postId: postHealth1.id, type: VoteType.UP },
    { userId: david.id, postId: postHealth1.id, type: VoteType.UP },
    { userId: alex.id, postId: postHealth1.id, type: VoteType.UP },
    { userId: carlos.id, postId: postHealth1.id, type: VoteType.UP },
    { userId: raj.id, postId: postHealth1.id, type: VoteType.UP },

    { userId: john.id, postId: postWork3.id, type: VoteType.UP },
    { userId: david.id, postId: postWork3.id, type: VoteType.UP },
    { userId: marcus.id, postId: postWork3.id, type: VoteType.UP },
    { userId: alex.id, postId: postWork3.id, type: VoteType.UP },
    { userId: carlos.id, postId: postWork3.id, type: VoteType.UP },

    { userId: john.id, postId: postJoke1.id, type: VoteType.UP },
    { userId: raj.id, postId: postJoke1.id, type: VoteType.UP },
    { userId: david.id, postId: postJoke1.id, type: VoteType.UP },
    { userId: alex.id, postId: postJoke1.id, type: VoteType.UP },

    { userId: john.id, postId: postRel3.id, type: VoteType.UP },
    { userId: david.id, postId: postRel3.id, type: VoteType.UP },
    { userId: marcus.id, postId: postRel3.id, type: VoteType.UP },
    { userId: raj.id, postId: postRel3.id, type: VoteType.UP },

    { userId: marcus.id, postId: postWork1.id, type: VoteType.UP },
    { userId: alex.id, postId: postWork1.id, type: VoteType.UP },
    { userId: john.id, postId: postWork1.id, type: VoteType.UP },
  ];

  // Votes on comments
  const commentVotes = [
    { userId: john.id, commentId: comment1.id, type: VoteType.UP },
    { userId: carlos.id, commentId: comment1.id, type: VoteType.UP },
    { userId: raj.id, commentId: comment15.id, type: VoteType.UP },
    { userId: marcus.id, commentId: comment15.id, type: VoteType.UP },
    { userId: john.id, commentId: comment16.id, type: VoteType.UP },
    { userId: david.id, commentId: comment16.id, type: VoteType.UP },
    { userId: alex.id, commentId: comment13.id, type: VoteType.UP },
    { userId: carlos.id, commentId: comment13.id, type: VoteType.UP },
  ];

  for (const vote of votes) {
    await prisma.vote.create({ data: vote });
  }
  for (const vote of commentVotes) {
    await prisma.vote.create({ data: vote });
  }

  console.log(`  Created ${votes.length} post votes and ${commentVotes.length} comment votes.`);

  // Bookmarks
  const bookmarks = [
    { userId: john.id, postId: postParenting1.id },
    { userId: john.id, postId: postHealth1.id },
    { userId: john.id, postId: postRel3.id },
    { userId: tom.id, postId: postNewDad1.id },
    { userId: tom.id, postId: postNewDad2.id },
    { userId: tom.id, postId: postHealth1.id },
    { userId: david.id, postId: postWork1.id },
    { userId: david.id, postId: postParenting3.id },
    { userId: raj.id, postId: postHealth2.id },
    { userId: raj.id, postId: postWork2.id },
    { userId: marcus.id, postId: postRel2.id },
    { userId: carlos.id, postId: postNewDad2.id },
    { userId: alex.id, postId: postHealth3.id },
  ];

  for (const bookmark of bookmarks) {
    await prisma.bookmark.create({ data: bookmark });
  }

  console.log(`  Created ${bookmarks.length} bookmarks.\n`);

  // ═══════════════════════════════════════════════════════════
  // DONE
  // ═══════════════════════════════════════════════════════════
  console.log('========================================');
  console.log('Seed completed successfully!');
  console.log('========================================');
  console.log('');
  console.log('Summary:');
  console.log('  - 10 Users (1 admin, 1 moderator, 1 author, 7 members)');
  console.log('  - 6 Forum Categories');
  console.log('  - 18 Forum Posts');
  console.log('  - 31 Comments (including nested replies)');
  console.log('  - 4 Groups');
  console.log(`  - ${allMemberships.length} Group Memberships`);
  console.log('  - 7 Group Announcements');
  console.log('  - 4 Article Categories');
  console.log('  - 8 Articles');
  console.log('  - 4 Review Categories');
  console.log('  - 10 Reviews');
  console.log('  - 3 Events');
  console.log(`  - ${eventRegistrations.length} Event Registrations`);
  console.log('  - 3 Conversations with 15 Messages');
  console.log('  - 8 Notifications');
  console.log(`  - ${votes.length} Post Votes + ${commentVotes.length} Comment Votes`);
  console.log(`  - ${bookmarks.length} Bookmarks`);
  console.log('');
  console.log('Login credentials:');
  console.log('  Admin:     admin@diaperdad.com / password123');
  console.log('  Moderator: mod@diaperdad.com / password123');
  console.log('  Author:    author@diaperdad.com / password123');
  console.log('  Members:   john@example.com / password123');
  console.log('             david@example.com / password123');
  console.log('             marcus@example.com / password123');
  console.log('             raj@example.com / password123');
  console.log('             tom@example.com / password123');
  console.log('             carlos@example.com / password123');
  console.log('             alex@example.com / password123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Seed failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });

// ─────────────────────────────────────────────────────────────
// To run this seed:
//   npx prisma db seed
//
// Make sure your package.json has:
//   "prisma": {
//     "seed": "ts-node prisma/seed.ts"
//   }
//
// DEV WORKFLOW NOTE:
// If the DB runs inside a Docker volume, seed changes (e.g. memberCount
// tweaks) will NOT take effect until the volume is reset and reseeded:
//
//   docker compose down -v        # remove volumes
//   docker compose up -d          # recreate containers
//   npx prisma migrate deploy     # apply migrations
//   npx prisma db seed            # reseed
//
// The seed is idempotent-by-skip (checks for existing users), so it
// will NOT re-run on an already-populated database. To force a reseed
// you must drop / recreate the volume first.
// ─────────────────────────────────────────────────────────────
