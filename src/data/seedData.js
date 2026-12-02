// src/data/seedData.js
export const BLOG_POSTS = [
  {
    title: "The Day We Built a Birdhouse and Almost Lost a Finger",
    slug: "birdhouse-build-day",
    excerpt: "What started as a simple Saturday project turned into a three-hour adventure involving power tools, wood glue, and one very determined seven-year-old.",
    content: `It was supposed to be a quick project. Buy some wood, grab a few screws, done by noon. That's what I told myself as I pulled into Home Depot at 8am with my daughter Lily bouncing in the backseat asking if we could also build a treehouse, a robot, and a go-kart.

We started with the birdhouse. The plan was simple — four walls, a roof, a hole for the birds. What I didn't account for was my daughter's very strong opinions about interior design.

"Dad, birds don't want to live somewhere boring."

Fair point.

So we added a little porch. Then a tiny window. Then she decided the roof needed to be painted "sky blue so the birds feel like they're already outside." Two hours and one near-miss with a drill later, we had the most architecturally ambitious birdhouse in Dana Point.

That's a Daddurday. Not perfect. Not on schedule. But completely unforgettable.

**What you'll need:**
- 1x6 cedar board (8 feet)
- Wood screws
- Drill
- Sandpaper
- Non-toxic paint
- About 3 hours and zero expectations`,
    author_name: "Ben F.",
    author_bio: "Founder of Daddurday Fun Club. Dad to Emerson and Olivia. Dana Point local.",
    category: "Build Together",
    image_emoji: "🔨",
    image_bg: "#E8F8F0",
    published: true
  },
  {
    title: "We Tried Every Campsite Within 30 Miles of Dana Point. Here's the Truth.",
    slug: "best-campsites-dana-point",
    excerpt: "After six camping trips in one summer, I now have very strong opinions about which campsites are actually worth loading up the car for.",
    content: `I didn't plan to become a camping expert. It just kind of happened one Saturday when my daughter asked if we could sleep outside "like the bears do."

**Doheny State Beach Campground** — 1.2 miles from downtown Dana Point. This is the starter campsite. You're literally on the beach.

**O'Neill Regional Park** — 22 miles northeast. This is the real deal. Oak trees, hiking trails, a creek.

**Caspers Wilderness Park** — 26 miles northeast. Underrated. Rolling hills, wildlife, great sunsets.

**The honest truth about camping with kids:**
It will not go the way you planned. And you will want to do it again immediately.`,
    author_name: "Ben F.",
    author_bio: "Founder of Daddurday Fun Club. Dad to Emerson and Olivia. Dana Point local.",
    category: "Camping",
    image_emoji: "🏕️",
    image_bg: "#FFF3DC",
    published: true
  },
  {
    title: "How a Book, a Hike in Texas, and Two Daughters Created the Daddurday Fun Club",
    slug: "how-daddurday-started",
    excerpt: "The real story behind why this club exists — and why it started with a conversation on a trail in the Texas hill country.",
    content: `This story starts with a book I didn't read.

We were somewhere in the hill country, about two miles in, when Emerson said, "Dad, why don't we do stuff like this every Saturday?"

Olivia looked up at me and said, "But we could though. We just have to decide to."

That's it. That's the whole founding document of the Daddurday Fun Club. Eight words from a seven-year-old on a dusty trail in Texas.

Welcome to the club.`,
    author_name: "Ben F.",
    author_bio: "Founder of Daddurday Fun Club. Dad to Emerson and Olivia. Dana Point local.",
    category: "Our Story",
    image_emoji: "🌄",
    image_bg: "#F0EFFE",
    published: true
  }
]

export const EVENTS = [
  { title: "Trail Hike & Picnic — Whiting Ranch", description: "A beautiful 4-mile loop through Whiting Ranch Wilderness Park. Easy to moderate trail, great for kids 5 and up.", location: "Whiting Ranch Wilderness Park", address: "27901 Glenn Ranch Rd, Foothill Ranch, CA 92610", event_date: "2026-07-05T08:00:00", max_spots: 20, category: "Outdoors", age_min: 5, age_max: 16, image_emoji: "🥾", is_active: true },
  { title: "Birdhouse Build Workshop", description: "Dad and kid teams build their own birdhouse from scratch. All materials provided.", location: "San Juan Capistrano Community Center", address: "25925 Camino Del Avion, San Juan Capistrano, CA 92675", event_date: "2026-07-12T10:00:00", max_spots: 16, category: "Build", age_min: 5, age_max: 14, image_emoji: "🔨", is_active: true },
  { title: "Dad & Kid BBQ Cooking Battle", description: "Each dad + kid team gets the same ingredients and 45 minutes to create their best BBQ dish.", location: "Salt Creek Beach Park", address: "33333 Pacific Coast Hwy, Dana Point, CA 92629", event_date: "2026-07-19T11:00:00", max_spots: 24, category: "Cooking", age_min: 4, age_max: 16, image_emoji: "🍖", is_active: true },
  { title: "Overnight Camping — O'Neill Regional Park", description: "Our first Daddurday overnight! Friday evening setup, Saturday full day of hiking and activities.", location: "O'Neill Regional Park", address: "30892 Trabuco Canyon Rd, Trabuco Canyon, CA 92679", event_date: "2026-07-25T17:00:00", max_spots: 30, category: "Camping", age_min: 7, age_max: 16, image_emoji: "🏕️", is_active: true }
]

export const ACTIVITIES = [
  { title: "Doheny State Beach Campground", category: "Camping", description: "The most accessible campsite near Dana Point. Literally on the beach.", difficulty: "Easy", age_min: 2, age_max: 16, duration: "1-2 nights", cost_estimate: "$35-65/night",
    content: { overview: "Doheny is the perfect starter campsite. You're 50 feet from the ocean, the sound of waves puts kids to sleep, and the facilities are excellent for families.",
      sections: [
        { title: "📍 Getting There", items: ["Address: 25300 Dana Point Harbor Dr, Dana Point, CA 92629", "From Dana Point: 5 minutes", "Book at: reservecalifornia.com (book 6 months ahead)"] },
        { title: "🎒 Packing List", items: ["Tent (2+ person)", "Sleeping bags rated to 50°F", "Camp chairs x2", "Headlamps", "Sunscreen and bug spray", "Beach towels", "Cooler with ice"] },
        { title: "🍳 Camp Recipes", items: ["Campfire hot dogs: roast on sticks over fire, 3-5 min", "S'mores: roast marshmallow golden brown, sandwich with chocolate", "Foil packet potatoes: dice, butter, salt, wrap in foil, cook on coals 20 min"] }
      ] } },
  { title: "O'Neill Regional Park Camping", category: "Camping", description: "Oak trees, hiking trails, and a creek the kids will love.", difficulty: "Moderate", age_min: 5, age_max: 16, duration: "1-2 nights", cost_estimate: "$30-50/night",
    content: { overview: "O'Neill is where camping gets real. Oak canopy, wildlife sightings, night skies dark enough to actually see stars.",
      sections: [
        { title: "📍 Getting There", items: ["Address: 30892 Trabuco Canyon Rd, Trabuco Canyon, CA 92679", "From Dana Point: 25 minutes", "Book at: reservecalifornia.com"] },
        { title: "🎒 Packing List", items: ["Tent with rain fly", "Sleeping bags rated to 40°F", "Hiking boots for kids", "First aid kit", "Headlamps + extra batteries"] },
        { title: "🍳 Camp Recipes", items: ["One-pot pasta: boil water, cook pasta 8 min, drain, add sauce", "Trail mix: almonds, raisins, M&Ms, pretzels", "Dutch oven brownies: mix + eggs + oil, bake on coals 25 min"] }
      ] } },
  { title: "Backyard Birdhouse Build", category: "Building", description: "Build a real birdhouse from scratch. A classic first woodworking project.", difficulty: "Easy", age_min: 5, age_max: 14, duration: "2-3 hours", cost_estimate: "$15-25",
    content: { overview: "A birdhouse is the perfect first build project. Simple enough for beginners, satisfying enough that kids will point it out forever.",
      sections: [
        { title: "🛒 Materials List", items: ["1x6 cedar board (6 feet)", "1.5 inch wood screws", "Wood glue", "Sandpaper (80 and 120 grit)", "Non-toxic exterior paint", "1.5 inch hole saw drill bit"] },
        { title: "📋 Step by Step", items: ["Cut wood: front/back 8x10\", sides 6x8\", floor 6x6\", roof 8x8\"", "Drill 1.5\" entrance hole, centered, 6\" from bottom", "Sand all pieces smooth", "Assemble with wood glue + screws", "Paint together, hang outside"] }
      ] } },
  { title: "Dana Point Harbor Scavenger Hunt", category: "Scavenger Hunt", description: "An epic dad-and-kid scavenger hunt around Dana Point Harbor.", difficulty: "Easy", age_min: 4, age_max: 14, duration: "2-3 hours", cost_estimate: "$0-20",
    content: { overview: "Dana Point Harbor is the perfect scavenger hunt location — boats, sea life, restaurants.",
      sections: [
        { title: "🗺️ The Clues", items: ["Find a boat with a name starting with S", "Spot 3 different types of birds", "Find something red, blue, and yellow", "Find a pelican sitting still (photo proof)", "Spot a sea lion or seal"] },
        { title: "🏆 Prize Ideas", items: ["Ice cream at Scoops nearby", "Small trophy from Party City", "Let the winner pick dinner"] }
      ] } },
  { title: "Dad & Kid Taco Night Showdown", category: "Cooking", description: "Each person builds their own taco creation. A kid judge picks the winner.", difficulty: "Easy", age_min: 4, age_max: 16, duration: "1-2 hours", cost_estimate: "$20-30",
    content: { overview: "Taco night is perfect for kids because everyone builds their own. No wrong answers.",
      sections: [
        { title: "🛒 Shopping List", items: ["Ground beef or chicken (1 lb)", "Taco seasoning", "Small tortillas", "Shredded cheese", "Guacamole, salsa, lettuce, tomatoes", "Lime wedges"] },
        { title: "🌮 The Showdown Rules", items: ["Each person creates their signature taco", "Name your taco creation", "Kids vote on the winner", "Winner picks next cooking challenge"] }
      ] } },
  { title: "Concrete Planter Build", category: "Art", description: "Make your own concrete planters. Surprisingly easy, looks incredible.", difficulty: "Moderate", age_min: 6, age_max: 16, duration: "3-4 hours (plus drying)", cost_estimate: "$20-40",
    content: { overview: "Concrete planters are a genuinely impressive project that kids can contribute to.",
      sections: [
        { title: "🛒 Materials List", items: ["Quikrete Countertop Mix (1 bag)", "Two plastic containers", "Cooking spray", "Sandpaper (120 grit)", "Acrylic paint (optional)"] },
        { title: "📋 Instructions", items: ["Mix concrete to peanut butter consistency", "Spray containers with cooking spray", "Fill large container, press smaller one into center", "Let cure 24-48 hours", "Remove, sand, paint, plant"] }
      ] } }
]
