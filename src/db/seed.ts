import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env.local explicitly
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import * as schema from './schema';
import slugify from 'slugify';

// Simple slug generator for seed script
function generateSlug(text: string): string {
  return slugify(text, { lower: true, strict: true, trim: true }).substring(0, 50);
}

// Validate environment
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL not found. Make sure .env.local exists with DATABASE_URL set.');
  process.exit(1);
}

const client = postgres(process.env.DATABASE_URL, { prepare: false });
const db = drizzle(client, { schema });

// ============================================================================
// SEED DATA DEFINITIONS
// ============================================================================

const USERS = [
  {
    username: 'alex_macro',
    email: 'alex@example.com',
    fullName: 'Alex Thompson',
    bio: 'Macro analyst | Fed watcher | 15 years in fixed income',
    role: 'admin' as const,
  },
  {
    username: 'sarah_tech',
    email: 'sarah@example.com',
    fullName: 'Sarah Chen',
    bio: 'Tech investor | AI enthusiast | Building the future',
    role: 'user' as const,
  },
  {
    username: 'mike_geopolitics',
    email: 'mike@example.com',
    fullName: 'Michael Roberts',
    bio: 'Geopolitical risk analyst | Former State Dept',
    role: 'user' as const,
  },
  {
    username: 'emma_markets',
    email: 'emma@example.com',
    fullName: 'Emma Wilson',
    bio: 'Equity research | Growth stocks | Chart patterns',
    role: 'user' as const,
  },
  {
    username: 'david_crypto',
    email: 'david@example.com',
    fullName: 'David Kim',
    bio: 'Crypto trader | DeFi researcher | On-chain analysis',
    role: 'user' as const,
  },
];

const TAGS = [
  { name: 'Macro', slug: 'macro' },
  { name: 'Fed', slug: 'fed' },
  { name: 'Equity', slug: 'equity' },
  { name: 'Bonds', slug: 'bonds' },
  { name: 'Crypto', slug: 'crypto' },
  { name: 'AI', slug: 'ai' },
  { name: 'Startups', slug: 'startups' },
  { name: 'Geopolitics', slug: 'geopolitics' },
  { name: 'China', slug: 'china' },
  { name: 'India', slug: 'india' },
  { name: 'Gold', slug: 'gold' },
  { name: 'Oil', slug: 'oil' },
  { name: 'Investing', slug: 'investing' },
  { name: 'Tech', slug: 'tech' },
  { name: 'Europe', slug: 'europe' },
];

const COMMUNITIES = [
  { name: 'Macro Economics', slug: 'macro-economics', description: 'Discussion on global macro trends, central bank policy, and economic indicators', isModerated: false },
  { name: 'AI & Tech', slug: 'ai-tech', description: 'Latest in artificial intelligence, machine learning, and tech innovation', isModerated: false },
  { name: 'India Growth', slug: 'india-growth', description: 'Investment opportunities and economic analysis focused on India', isModerated: true },
  { name: 'Geopolitical Risk', slug: 'geopolitical-risk', description: 'Analysis of geopolitical events and their market impact', isModerated: false },
  { name: 'Precious Metals', slug: 'precious-metals', description: 'Gold, silver, and commodities discussion', isModerated: false },
];

// Sample posts with different media types
const POSTS = [
  // Image posts
  {
    title: 'Gold price could hit $5,000 in H1 2026, says HSBC',
    contentText: 'CITI SAYS ITS BASE CASE 0-3 MONTH TARGET IS NOW $5,000/OZ FOR GOLD, AND $100/OZ FOR SILVER\n\n"We upgrade our near-term price forecasts across the precious metals complex as investment momentum remains strong and the multitude of bullish drivers are now likely to remain intact."',
    primaryUrl: 'https://www.hsbc.com/gold-forecast',
    mediaMetadata: [{ type: 'image', url: 'https://api.dicebear.com/7.x/shapes/svg?seed=gold-chart', width: 800, height: 600, blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj' }],
    tags: ['Gold', 'Macro'],
  },
  {
    title: "Stack Overflow's forum traffic decline started 2 years ago",
    contentText: 'The Theory of Evolution | The irony for Stack Overflow is that they are being paid by the very companies (OpenAI/Google) whose products are destroying their public traffic.',
    primaryUrl: 'https://stackoverflow.blog/stats',
    mediaMetadata: [{ type: 'image', url: 'https://api.dicebear.com/7.x/shapes/svg?seed=stackoverflow', width: 800, height: 500, blurhash: 'LGF5?xYk^6#M@-5c,1J5@[or[Q6.' }],
    tags: ['AI', 'Tech'],
  },
  {
    title: "BoJ's Policy Dilemma: Yen vs Japanese Economy",
    contentText: 'If they keep rates low: The Yen will continue to crash against the US Dollar (currently near 160), destroying the purchasing power of Japanese households.\n\nIf they raise rates: Risk triggering a recession in an already fragile economy.',
    primaryUrl: null,
    mediaMetadata: [{ type: 'image', url: 'https://api.dicebear.com/7.x/shapes/svg?seed=boj-yen', width: 700, height: 500, blurhash: 'L6PZfSjE.AyE_3t7t7R**0o#DgR4' }],
    tags: ['Macro', 'Fed'],
  },
  // Tweet posts
  {
    title: 'Google is the internet - Arin Verma on tech monopolies',
    contentText: 'Google owns 14% of Anthropic and 8% of SpaceX. Runs Gemini. Powers Claude with TPU chips. Handles 90% of searches. Runs YouTube. Tracks the world through Maps. Owns Android. Powers 3B devices. Dominates ads, email, cloud, browser.\n\n(+ Waymo) | Pretty nice moats to have :)',
    primaryUrl: 'https://x.com/ArinVerma1910/status/example',
    mediaMetadata: [{ type: 'tweet', id: '1876543210987654321', fallbackUrl: 'https://x.com/ArinVerma1910/status/example' }],
    tags: ['Tech', 'AI'],
  },
  {
    title: 'Claude Code built in ~1.5 weeks - Alex Volkov',
    contentText: 'How much of it did Claude Code write? All of it. All in ~1.5 weeks. That sounds...impressive.',
    primaryUrl: 'https://x.com/altryne/status/example',
    mediaMetadata: [{ type: 'tweet', id: '1876543210987654322', fallbackUrl: 'https://x.com/altryne/status/example' }],
    tags: ['AI', 'Startups'],
  },
  // YouTube posts
  {
    title: 'Ray Dalio: The Changing World Order in 2026',
    contentText: 'Ray Dalio breaks down the current economic cycle and what it means for investors. Key takeaways on debt cycles, geopolitical shifts, and portfolio positioning.',
    primaryUrl: 'https://www.youtube.com/watch?v=example123',
    mediaMetadata: [{ type: 'youtube', videoId: 'xguam0TKMw8', title: 'Principles for Dealing with the Changing World Order', thumbnailUrl: 'https://img.youtube.com/vi/xguam0TKMw8/maxresdefault.jpg' }],
    tags: ['Macro', 'Investing'],
  },
  {
    title: 'How AI is Transforming Drug Discovery',
    contentText: 'Fascinating deep dive into how machine learning is accelerating pharmaceutical research and what it means for healthcare investing.',
    primaryUrl: 'https://www.youtube.com/watch?v=example456',
    mediaMetadata: [{ type: 'youtube', videoId: 'riXcZT2ICjA', title: 'AI in Drug Discovery', thumbnailUrl: 'https://img.youtube.com/vi/riXcZT2ICjA/maxresdefault.jpg' }],
    tags: ['AI', 'Tech'],
  },
  // Link preview posts
  {
    title: 'Major Japanese electronics store begs customers for old PCs',
    contentText: 'Hardware drought continues - "we\'ll pretty much buy any PC" pleads the Akihabara outlet. Old becomes gold in Akihabara Electric Town.',
    primaryUrl: 'https://asia.nikkei.com/example',
    mediaMetadata: [{ type: 'link', url: 'https://asia.nikkei.com/example', title: 'Japanese electronics store begs for PCs', description: 'Hardware shortage drives desperate measures', siteName: 'Nikkei Asia' }],
    tags: ['Tech', 'Geopolitics'],
  },
  {
    title: 'Fed signals potential rate cuts in Q2 2026',
    contentText: 'Federal Reserve Chair hints at possible policy pivot as inflation shows signs of cooling. Markets react positively to dovish tone.',
    primaryUrl: 'https://www.federalreserve.gov/example',
    mediaMetadata: [{ type: 'link', url: 'https://www.federalreserve.gov/example', title: 'Fed Policy Update', description: 'FOMC statement and economic projections', siteName: 'Federal Reserve' }],
    tags: ['Fed', 'Macro', 'Bonds'],
  },
  // Text-only posts
  {
    title: 'Thesis: India is the next China for manufacturing',
    contentText: 'Key factors:\n\n1. Labor cost arbitrage still significant\n2. Government incentives (PLI schemes) working\n3. Apple/Samsung already scaling production\n4. Demographics favor India for next 20 years\n5. Geopolitical de-risking from China accelerating\n\nMain risks: Infrastructure gaps, bureaucracy, skill development speed.',
    primaryUrl: null,
    mediaMetadata: [],
    tags: ['India', 'Geopolitics', 'Investing'],
  },
  {
    title: 'Why I\'m bullish on European defense stocks',
    contentText: 'NATO spending commitments + geopolitical tensions = structural tailwind for defense sector.\n\nTop picks: Rheinmetall, BAE Systems, Leonardo\n\nCatalysts: German rearmament, EU defense fund expansion, Eastern European orders.',
    primaryUrl: null,
    mediaMetadata: [],
    tags: ['Europe', 'Equity', 'Geopolitics'],
  },
  {
    title: 'Oil demand peak may come sooner than expected',
    contentText: 'EV adoption rates exceeding forecasts. China\'s EV penetration now at 45% of new car sales. IEA revising peak oil demand timeline from 2030 to 2027.\n\nImplications for energy sector positioning.',
    primaryUrl: null,
    mediaMetadata: [],
    tags: ['Oil', 'Macro'],
  },
];

// ============================================================================
// SEED FUNCTIONS
// ============================================================================

async function clearDatabase() {
  console.log('Clearing existing data...');

  // Delete in order to respect foreign keys
  await db.delete(schema.collectionItems);
  await db.delete(schema.collections);
  await db.delete(schema.likes);
  await db.delete(schema.bookmarks);
  await db.delete(schema.bookmarkFolders);
  await db.delete(schema.communityPosts);
  await db.delete(schema.postTags);
  await db.delete(schema.postStats);
  await db.delete(schema.posts);
  await db.delete(schema.communities);
  await db.delete(schema.tags);
  await db.delete(schema.userStats);
  await db.delete(schema.users);

  console.log('Database cleared.');
}

async function seedUsers() {
  console.log('Seeding users...');

  const createdUsers = [];

  for (const userData of USERS) {
    const userId = crypto.randomUUID();
    const slug = await generateSlug(userData.username);

    const [user] = await db.insert(schema.users).values({
      id: userId,
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      bio: userData.bio,
      slug,
      role: userData.role,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userData.username}`,
    }).returning();

    await db.insert(schema.userStats).values({
      userId: user.id,
    });

    await db.insert(schema.bookmarkFolders).values({
      userId: user.id,
      name: 'Quick Saves',
      isDefault: true,
    });

    createdUsers.push(user);
  }

  console.log(`Created ${createdUsers.length} users.`);
  return createdUsers;
}

async function seedTags() {
  console.log('Seeding tags...');

  const createdTags = await db.insert(schema.tags).values(TAGS).returning();

  console.log(`Created ${createdTags.length} tags.`);
  return createdTags;
}

async function seedCommunities() {
  console.log('Seeding communities...');

  const createdCommunities = await db.insert(schema.communities).values(COMMUNITIES).returning();

  console.log(`Created ${createdCommunities.length} communities.`);
  return createdCommunities;
}

async function seedPosts(users: typeof schema.users.$inferSelect[], tags: typeof schema.tags.$inferSelect[], communities: typeof schema.communities.$inferSelect[]) {
  console.log('Seeding posts...');

  const createdPosts = [];

  // Create base posts from definitions
  for (let i = 0; i < POSTS.length; i++) {
    const postData = POSTS[i];
    const user = users[i % users.length];
    const slug = generateSlug(postData.title) + '-' + crypto.randomUUID().slice(0, 4);

    // Random date within last 30 days
    const daysAgo = Math.floor(Math.random() * 30);
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);

    const [post] = await db.insert(schema.posts).values({
      userId: user.id,
      title: postData.title,
      contentText: postData.contentText,
      primaryUrl: postData.primaryUrl,
      slug,
      mediaMetadata: postData.mediaMetadata,
      status: 'published',
      visibility: 'public',
      createdAt,
    }).returning();

    // Update post stats (trigger already created the row)
    const likesCount = Math.floor(Math.random() * 50);
    const bookmarksCount = Math.floor(Math.random() * 20);
    const viewsCount = Math.floor(Math.random() * 500) + 50;

    await db.update(schema.postStats)
      .set({
        likesCount,
        bookmarksCount,
        viewsCount,
        hotScore: (likesCount + 1) / Math.pow((Date.now() - createdAt.getTime()) / 3600000 + 2, 1.8),
      })
      .where(eq(schema.postStats.postId, post.id));

    // Add tags
    const postTags = postData.tags || [];
    for (const tagName of postTags) {
      const tag = tags.find(t => t.name === tagName);
      if (tag) {
        await db.insert(schema.postTags).values({
          postId: post.id,
          tagId: tag.id,
        }).onConflictDoNothing();
      }
    }

    // Randomly assign to a community (40% chance)
    if (Math.random() < 0.4) {
      const community = communities[Math.floor(Math.random() * communities.length)];
      await db.insert(schema.communityPosts).values({
        postId: post.id,
        communityId: community.id,
        status: community.isModerated ? 'pending' : 'approved',
      }).onConflictDoNothing();
    }

    // Update user posts count
    await db.update(schema.userStats)
      .set({ postsCount: users.filter(u => u.id === user.id).length })
      .where(eq(schema.userStats.userId, user.id));

    createdPosts.push(post);
  }

  // Generate additional posts to reach 50
  const additionalTitles = [
    'Bitcoin ETF flows signal institutional shift',
    'Why copper is the new oil for the energy transition',
    'European banking sector consolidation accelerating',
    'TSMC earnings preview: AI demand surge continues',
    'Emerging market debt: Opportunities in frontier markets',
    'The case for Japanese equities in 2026',
    'Cloud infrastructure spending trends Q4',
    'Central bank gold purchases hit record highs',
    'Supply chain resilience: Lessons from 2025',
    'Semiconductor cycle turning point analysis',
    'Private credit market expansion implications',
    'Renewable energy capacity growth projections',
    'Dollar strength and EM currency pressures',
    'Consumer spending patterns post-pandemic',
    'Real estate market correction update',
    'Healthcare innovation investment thesis',
    'Defense spending multiplier effects',
    'Lithium supply/demand dynamics',
    'Banking sector NIM compression trends',
    'Agricultural commodities outlook',
    'Fintech disruption in payments',
    'Industrial automation adoption rates',
    'Climate tech funding landscape',
    'Luxury goods demand resilience',
    'Travel sector recovery analysis',
    'Cybersecurity spending growth',
    'Space economy investment opportunities',
    'Water scarcity as investment theme',
    'Nuclear energy renaissance',
    'Rare earth supply chain shifts',
    'Digital advertising market evolution',
    'Gaming industry consolidation',
    'Electric vehicle margin pressures',
    'Biotech pipeline valuations',
    'Insurance sector rate hardening',
    'Shipping industry disruptions',
    'Media streaming wars update',
    'Edge computing infrastructure',
  ];

  for (let i = 0; i < Math.min(additionalTitles.length, 50 - POSTS.length); i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const title = additionalTitles[i];
    const slug = generateSlug(title) + '-' + crypto.randomUUID().slice(0, 4);

    const daysAgo = Math.floor(Math.random() * 30);
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);

    const [post] = await db.insert(schema.posts).values({
      userId: user.id,
      title,
      contentText: `Analysis and insights on ${title.toLowerCase()}. Key factors to consider for investors and market participants.`,
      primaryUrl: null,
      slug,
      mediaMetadata: [],
      status: 'published',
      visibility: 'public',
      createdAt,
    }).returning();

    const likesCount = Math.floor(Math.random() * 30);

    await db.update(schema.postStats)
      .set({
        likesCount,
        bookmarksCount: Math.floor(Math.random() * 10),
        viewsCount: Math.floor(Math.random() * 300) + 20,
        hotScore: (likesCount + 1) / Math.pow((Date.now() - createdAt.getTime()) / 3600000 + 2, 1.8),
      })
      .where(eq(schema.postStats.postId, post.id));

    // Add random tags
    const numTags = Math.floor(Math.random() * 3) + 1;
    const shuffledTags = [...tags].sort(() => Math.random() - 0.5).slice(0, numTags);
    for (const tag of shuffledTags) {
      await db.insert(schema.postTags).values({
        postId: post.id,
        tagId: tag.id,
      }).onConflictDoNothing();
    }

    createdPosts.push(post);
  }

  console.log(`Created ${createdPosts.length} posts.`);
  return createdPosts;
}

async function seedInteractions(users: typeof schema.users.$inferSelect[], posts: typeof schema.posts.$inferSelect[]) {
  console.log('Seeding interactions (likes, bookmarks)...');

  let likesCount = 0;
  let bookmarksCount = 0;

  for (const post of posts) {
    // Random users like the post
    const numLikes = Math.floor(Math.random() * users.length);
    const likers = [...users].sort(() => Math.random() - 0.5).slice(0, numLikes);

    for (const user of likers) {
      try {
        await db.insert(schema.likes).values({
          userId: user.id,
          postId: post.id,
        }).onConflictDoNothing();
        likesCount++;
      } catch {
        // Ignore duplicates
      }
    }

    // Random users bookmark the post (20% of users)
    const numBookmarks = Math.floor(users.length * 0.2);
    const bookmarkers = [...users].sort(() => Math.random() - 0.5).slice(0, numBookmarks);

    for (const user of bookmarkers) {
      try {
        // Get user's default folder
        const folders = await db.query.bookmarkFolders.findMany({
          where: eq(schema.bookmarkFolders.userId, user.id),
        });

        if (folders.length > 0) {
          await db.insert(schema.bookmarks).values({
            userId: user.id,
            postId: post.id,
            folderId: folders[0].id,
          }).onConflictDoNothing();
          bookmarksCount++;
        }
      } catch {
        // Ignore duplicates
      }
    }
  }

  console.log(`Created ${likesCount} likes and ${bookmarksCount} bookmarks.`);
}

async function seedCollections(users: typeof schema.users.$inferSelect[], posts: typeof schema.posts.$inferSelect[]) {
  console.log('Seeding collections...');

  const collectionData = [
    { title: 'Best Macro Analysis', visibility: 'public' },
    { title: 'AI Investment Ideas', visibility: 'public' },
    { title: 'My Research Notes', visibility: 'private' },
  ];

  let collectionsCount = 0;

  for (const user of users.slice(0, 3)) {
    for (const collection of collectionData) {
      const slug = generateSlug(collection.title) + '-' + crypto.randomUUID().slice(0, 4);

      const [created] = await db.insert(schema.collections).values({
        userId: user.id,
        title: collection.title,
        slug,
        visibility: collection.visibility,
      }).returning();

      // Add random posts to collection
      const numItems = Math.floor(Math.random() * 5) + 3;
      const randomPosts = [...posts].sort(() => Math.random() - 0.5).slice(0, numItems);

      for (let i = 0; i < randomPosts.length; i++) {
        await db.insert(schema.collectionItems).values({
          collectionId: created.id,
          postId: randomPosts[i].id,
          sortOrder: i,
        }).onConflictDoNothing();
      }

      collectionsCount++;
    }
  }

  console.log(`Created ${collectionsCount} collections.`);
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  console.log('Starting database seed...\n');

  try {
    await clearDatabase();

    const users = await seedUsers();
    const tags = await seedTags();
    const communities = await seedCommunities();
    const posts = await seedPosts(users, tags, communities);
    await seedInteractions(users, posts);
    await seedCollections(users, posts);

    console.log('\n✅ Seed completed successfully!');
    console.log('\nSummary:');
    console.log(`- ${users.length} users`);
    console.log(`- ${tags.length} tags`);
    console.log(`- ${communities.length} communities`);
    console.log(`- ${posts.length} posts`);

  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
