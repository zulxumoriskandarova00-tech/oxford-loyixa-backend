const bcrypt = require('bcryptjs');
const { User, Book, Test, ReadingPassage, Settings, RewardHistory, Notification } = require('../models/schemas');

// Helper to hash passwords
const hashPassword = (password) => {
  return bcrypt.hashSync(password, 10);
};

// Pre-seeded Books
const preloadedBooks = [
  {
    title: "The Whisper of the Wind",
    author: "Elena Vance",
    level: "Beginner",
    coverImageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&q=80",
    description: "A simple story about a young girl named Lily who lives in a small valley and learns to listen to the whispers of nature.",
    pages: [
      "Lily lived in a beautiful valley. She loved the green trees and the tall mountains. Every morning, she walked in the forest. She listened to the birds. They sang sweet songs. But Lily wanted to hear something else. Her grandmother always said, 'The wind has secrets. If you listen carefully, it will whisper to you.'",
      "One afternoon, Lily sat under a very old oak tree. The sky was blue, and the clouds were white. A soft breeze started to blow. Lily closed her eyes. She stopped thinking. She just listened. The leaves of the oak tree danced. 'Shhh, shhh,' they said. Lily smiled. She felt very peaceful. Then, she heard a soft voice. It was like a song.",
      "The voice said, 'Be kind, Lily. The earth loves you. Look at the river, look at the sky. Everything is connected.' Lily opened her eyes. The wind was warm. She knew her grandmother was right. The wind was not just air. It was a friend. From that day on, Lily never felt alone. She knew the wind would always talk to her."
    ]
  },
  {
    title: "The Lost Compass",
    author: "Richard Stone",
    level: "Beginner",
    coverImageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&q=80",
    description: "Ben finds a golden compass in his grandfather's attic. It does not point north, but instead points to what his heart desires.",
    pages: [
      "Ben liked his grandfather's house. It was full of old things. One day, Ben went to the attic. The attic was dark and dusty. In the corner, he saw a wooden box. He opened the box. Inside, there was a beautiful golden compass. It looked very old and valuable. Ben was very excited.",
      "Ben looked at the needle of the compass. It was pointing in a strange direction. It did not point north. He walked to the left, but the needle turned to the right. He walked to the window, and the needle pointed to the garden. Ben realized this was not a normal compass. It was a magic compass.",
      "Ben went to the garden. The needle pointed to an old wall. Under the wall, Ben found a small metal key. He showed it to his grandfather. Grandfather smiled. 'Ah, you found it,' he said. 'This key opens my old diary. It contains all our family stories.' Ben was happy. The compass did not show north; it showed what was important."
    ]
  },
  {
    title: "The Mystery of Oakwood Manor",
    author: "Sarah Black",
    level: "Elementary",
    coverImageUrl: "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=400&q=80",
    description: "Two young siblings spend their summer holiday at an old estate, only to discover a secret library hidden behind a bookshelf.",
    pages: [
      "Leo and Maya were not happy. They had to spend three weeks of summer holiday at Oakwood Manor, their uncle's old house in the country. The house was enormous, cold, and smelled of old paper. There was no internet, and the nearest village was five miles away. 'This is going to be the most boring summer ever,' Leo sighed, looking out of the window at the heavy rain.",
      "On their second day, the rain stopped, but Maya decided to explore the manor's massive parlor. The room was filled with floor-to-ceiling bookshelves. Maya noticed that one shelf, containing dusty encyclopedias from the 19th century, felt loose. She pulled a blue book titled 'Legends of the North.' Suddenly, there was a clicking sound. The bookshelf slowly swung open like a door, revealing a dark corridor.",
      "Maya called Leo, her heart racing with excitement. Together, they walked down the passage, using Leo's phone flashlight. At the end of the corridor, they found a beautiful room filled with ancient maps, shiny globes, and a desk with a large leather notebook. It was a secret library! The notebook belonged to their great-grandfather, who had been a famous explorer. Their boring holiday had just become an adventure."
    ]
  },
  {
    title: "The Clockmaker's Secret",
    author: "Thomas Vance",
    level: "Elementary",
    coverImageUrl: "https://images.unsplash.com/photo-1495707902641-75cac588d2e9?w=400&q=80",
    description: "An apprentice in a small Swiss town discovers that his master's clocks are capable of pausing time for just a few seconds.",
    pages: [
      "In the quiet town of Geneva, old master Albert was famous for his clocks. People came from all over Europe to buy his watches. Toby, a fourteen-year-old orphan, was Albert's apprentice. Toby swept the floor, polished the brass, and watched Albert work. Albert was always quiet, but he spent hours working on a silver pocket watch that he kept locked in a drawer.",
      "One evening, Albert fell asleep at his workbench. The drawer was unlocked. Toby's curiosity was too strong. He opened the drawer and picked up the silver watch. It had strange blue runes engraved on the back. As Toby pressed the top button, all ticking sounds in the shop stopped. The pendulum on the wall clock froze mid-swing. A fly in the air stopped moving. Toby gasped—time had stopped!",
      "Toby walked around the room in absolute silence. He stepped outside. The horses on the street were frozen, and water from a fountain stayed suspended in the air. Ten seconds later, the silver watch clicked, and everything returned to normal. Toby quickly put the watch back. Now he understood why Albert's clocks were so perfect: the master clockmaker had found a way to catch time itself."
    ]
  },
  {
    title: "The Echoes of Tomorrow",
    author: "Marcus Aurel",
    level: "Intermediate",
    coverImageUrl: "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=400&q=80",
    description: "A young scientist accidentally builds a receiver that picks up radio broadcasts from exactly twenty-four hours in the future.",
    pages: [
      "Dr. Sophia Lin was not trying to build a time machine. She was working on a high-frequency receiver designed to detect weak signals from outer space. After months of writing code and assembling circuits, she finally turned it on. The speaker buzzed, and then a clear voice came through. It was a local news report detailing a massive warehouse fire downtown. Sophia checked the date—it was June 22nd. But the broadcast kept referring to the fire 'yesterday on June 21st.'",
      "Sophia was confused. The current date was June 21st, and it was 10:00 AM. According to the radio broadcast, the fire would start at 8:00 PM tonight. She drove to the warehouse district. Everything was quiet. She debated calling the police but feared they would think she was crazy. As evening approached, she stayed near the warehouse. At exactly 7:58 PM, she noticed a spark coming from an old electrical box outside the building. Within minutes, smoke appeared.",
      "Sophia immediately called the fire department. Because of her early warning, the firefighters arrived within minutes and managed to extinguish the flame before it could spread. The warehouse was saved. Returning to her laboratory, Sophia listened to the receiver again. The broadcast had changed: it now reported a minor electrical incident that was quickly resolved. She realized she had not just listened to the future—she had successfully altered it."
    ]
  },
  {
    title: "The Canvas of Dreams",
    author: "Isabella Martinez",
    level: "Intermediate",
    coverImageUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400&q=80",
    description: "An art restorer working in Florence discovers a hidden painting beneath a Renaissance masterpiece that changes her understanding of history.",
    pages: [
      "As a senior art restorer at the Uffizi Gallery in Florence, Clara was accustomed to handling history. Her current assignment was a portrait of a noblewoman painted in 1542 by an unknown pupil of Michelangelo. Using modern X-ray imaging, Clara analyzed the canvas layers. Beneath the heavy oils of the noblewoman's dress, she noticed a completely different outline. There was an under-painting, a practice not uncommon, but the style of the strokes looked incredibly familiar.",
      "With extreme care, using microscopic tools and organic solvents, Clara began removing the top layer of varnish and over-paint in a small corner. What she uncovered took her breath away. It was a painting of a modern city skyline—complete with skyscrapers, metal bridges, and flying contraptions that resembled modern airplanes. Carbon dating of the canvas and the base pigment confirmed that both layers were painted in the mid-16th century.",
      "The discovery sent shockwaves through Clara's rational mind. How could an artist from the Renaissance paint skyscrapers and aircraft with such vivid detail? In the bottom right corner of the hidden painting, she discovered a small monogram: 'L.D.V.' Clara stared at it, realizing that Leonardo da Vinci's notebooks of futuristic inventions were not just theoretical sketches. The master had seen the future, painted it, and then hidden it away to protect it from the Inquisition."
    ]
  }
];

// Pre-seeded Tests (Beginner, Elementary, Intermediate)
const preloadedTests = [
  {
    title: "Beginner Grammar Test 1",
    level: "Beginner",
    questions: [
      { question: "She ___ a student at our school.", options: ["am", "is", "are", "be"], correctOption: 1, category: "grammar" },
      { question: "They ___ playing football in the garden.", options: ["is", "are", "am", "do"], correctOption: 1, category: "grammar" },
      { question: "I have ___ apple and two bananas.", options: ["a", "an", "the", "some"], correctOption: 1, category: "grammar" },
      { question: "Where ___ you live?", options: ["does", "are", "do", "is"], correctOption: 2, category: "grammar" },
      { question: "This is my brother. ___ name is Tom.", options: ["He", "His", "Him", "Her"], correctOption: 1, category: "grammar" },
      { question: "We go to school ___ 8 o'clock.", options: ["in", "on", "at", "to"], correctOption: 2, category: "grammar" },
      { question: "My mother ___ delicious cakes.", options: ["make", "makes", "making", "made"], correctOption: 1, category: "grammar" },
      { question: "___ there any water in the glass?", options: ["Is", "Are", "Do", "Have"], correctOption: 0, category: "grammar" },
      { question: "I don't like ___ coffee.", options: ["some", "any", "a", "many"], correctOption: 1, category: "grammar" },
      { question: "Look! The baby is ___.", options: ["sleep", "sleeping", "sleeps", "slept"], correctOption: 1, category: "grammar" }
    ]
  },
  {
    title: "Beginner Vocabulary Test 1",
    level: "Beginner",
    questions: [
      { question: "Which word is a fruit?", options: ["Carrot", "Potato", "Banana", "Onion"], correctOption: 2, category: "vocabulary" },
      { question: "What is the opposite of 'hot'?", options: ["Warm", "Cold", "Dry", "Wet"], correctOption: 1, category: "vocabulary" },
      { question: "A person who teaches students is a ___.", options: ["Doctor", "Teacher", "Driver", "Farmer"], correctOption: 1, category: "vocabulary" },
      { question: "Which animal bark?", options: ["Cat", "Cow", "Dog", "Sheep"], correctOption: 2, category: "vocabulary" },
      { question: "What do we use to write on paper?", options: ["Spoon", "Pen", "Key", "Book"], correctOption: 1, category: "vocabulary" },
      { question: "The day after Tuesday is ___.", options: ["Monday", "Thursday", "Wednesday", "Friday"], correctOption: 2, category: "vocabulary" },
      { question: "Which color is the grass?", options: ["Blue", "Yellow", "Green", "Red"], correctOption: 2, category: "vocabulary" },
      { question: "A place where you can buy books is a ___.", options: ["Library", "Bookshop", "Bakery", "Cinema"], correctOption: 1, category: "vocabulary" },
      { question: "Your father's sister is your ___.", options: ["Uncle", "Aunt", "Cousin", "Mother"], correctOption: 1, category: "vocabulary" },
      { question: "What is the opposite of 'heavy'?", options: ["Light", "Soft", "Small", "Thin"], correctOption: 0, category: "vocabulary" }
    ]
  },
  {
    title: "Elementary Grammar Test 1",
    level: "Elementary",
    questions: [
      { question: "Yesterday, we ___ to the cinema and saw a great movie.", options: ["go", "gone", "went", "going"], correctOption: 2, category: "grammar" },
      { question: "He is the ___ student in our class.", options: ["intelligent", "more intelligent", "most intelligent", "as intelligent"], correctOption: 2, category: "grammar" },
      { question: "If it rains tomorrow, we ___ stay at home.", options: ["will", "would", "are", "going to"], correctOption: 0, category: "grammar" },
      { question: "Have you ___ visited London?", options: ["ever", "never", "yet", "already"], correctOption: 0, category: "grammar" },
      { question: "She has been working here ___ three years.", options: ["since", "for", "during", "ago"], correctOption: 1, category: "grammar" },
      { question: "This laptop is ___. I bought it yesterday.", options: ["my", "mine", "me", "myself"], correctOption: 1, category: "grammar" },
      { question: "You ___ smoke in the hospital. It's forbidden.", options: ["don't have to", "mustn't", "needn't", "shouldn't"], correctOption: 1, category: "grammar" },
      { question: "___ they were tired, they continued working.", options: ["Because", "Although", "But", "Despite"], correctOption: 1, category: "grammar" },
      { question: "We decided ___ a new car.", options: ["buying", "to buy", "buy", "for buy"], correctOption: 1, category: "grammar" },
      { question: "The window ___ broken by the wind last night.", options: ["is", "was", "were", "has been"], correctOption: 1, category: "grammar" }
    ]
  },
  {
    title: "Elementary Vocabulary Test 1",
    level: "Elementary",
    questions: [
      { question: "The flight was delayed due to heavy ___.", options: ["fog", "water", "air", "cloud"], correctOption: 0, category: "vocabulary" },
      { question: "To 'cancel' a meeting means to ___.", options: ["postpone it", "start it", "call it off", "change it"], correctOption: 2, category: "vocabulary" },
      { question: "A person who designs buildings is an ___.", options: ["Artist", "Engineer", "Architect", "Carpenter"], correctOption: 2, category: "vocabulary" },
      { question: "Which word means 'very tired'?", options: ["Exhausted", "Excited", "Anxious", "Bored"], correctOption: 0, category: "vocabulary" },
      { question: "The luggage was too ___ for her to carry alone.", options: ["light", "tiny", "bulky", "thin"], correctOption: 2, category: "vocabulary" },
      { question: "I need to make an ___ with the dentist.", options: ["agreement", "appointment", "application", "interview"], correctOption: 1, category: "vocabulary" },
      { question: "The opposite of 'generous' is ___.", options: ["kind", "selfish", "mean", "greedy"], correctOption: 2, category: "vocabulary" },
      { question: "If something is 'compulsory', it means it is ___.", options: ["free", "required", "difficult", "interesting"], correctOption: 1, category: "vocabulary" },
      { question: "She got a ___ because she performed well at work.", options: ["payment", "promotion", "permission", "punishment"], correctOption: 1, category: "vocabulary" },
      { question: "Which vehicle flies in the air?", options: ["Submarine", "Helicopter", "Motorcycle", "Yacht"], correctOption: 1, category: "vocabulary" }
    ]
  },
  {
    title: "Intermediate Grammar Test 1",
    level: "Intermediate",
    questions: [
      { question: "By the time the police arrived, the thieves ___.", options: ["escaped", "had escaped", "were escaping", "have escaped"], correctOption: 1, category: "grammar" },
      { question: "I wish I ___ more time to study last week.", options: ["have", "had", "had had", "would have"], correctOption: 2, category: "grammar" },
      { question: "She suggested ___ to the museum instead of the mall.", options: ["to go", "going", "we go", "go"], correctOption: 1, category: "grammar" },
      { question: "Hardly ___ entered the room when the lights went out.", options: ["had he", "he had", "did he", "he did"], correctOption: 0, category: "grammar" },
      { question: "You had better ___ late for the interview.", options: ["not to be", "not be", "to not be", "don't be"], correctOption: 1, category: "grammar" },
      { question: "The teacher made us ___ the entire essay.", options: ["rewrite", "to rewrite", "rewriting", "rewrote"], correctOption: 0, category: "grammar" },
      { question: "No sooner had she started reading ___ the phone rang.", options: ["when", "then", "than", "that"], correctOption: 2, category: "grammar" },
      { question: "The castle, ___ was built in the 12th century, is now a museum.", options: ["which", "that", "whose", "where"], correctOption: 0, category: "grammar" },
      { question: "He talks as if he ___ everything, but he doesn't.", options: ["knows", "knew", "know", "had known"], correctOption: 1, category: "grammar" },
      { question: "Unless it ___ snowing, we won't be able to drive.", options: ["stops", "doesn't stop", "will stop", "stopped"], correctOption: 0, category: "grammar" }
    ]
  },
  {
    title: "Intermediate Vocabulary Test 1",
    level: "Intermediate",
    questions: [
      { question: "The decision was made to ___ the old building and construct a new school.", options: ["renovate", "demolish", "damage", "discard"], correctOption: 1, category: "vocabulary" },
      { question: "Her arguments were so ___ that everyone agreed with her.", options: ["vague", "persuasive", "ambiguous", "superficial"], correctOption: 1, category: "vocabulary" },
      { question: "The new CEO wants to implement ___ changes to boost productivity.", options: ["gradual", "drastic", "minor", "trivial"], correctOption: 1, category: "vocabulary" },
      { question: "Due to inflation, the purchasing power of the currency has ___.", options: ["fluctuated", "diminished", "enhanced", "stagnated"], correctOption: 1, category: "vocabulary" },
      { question: "He is very ___ and always pays attention to tiny details.", options: ["negligent", "meticulous", "stubborn", "indifferent"], correctOption: 1, category: "vocabulary" },
      { question: "The company's profits have been ___ for the last three quarters.", options: ["consistent", "lucrative", "redundant", "turbulent"], correctOption: 0, category: "vocabulary" },
      { question: "She was ___ by the sudden change in plans and didn't know what to do.", options: ["astonished", "bewildered", "intrigued", "delighted"], correctOption: 1, category: "vocabulary" },
      { question: "Which word is a synonym for 'accidental'?", options: ["Deliberate", "Inadvertent", "Intentional", "Inevitable"], correctOption: 1, category: "vocabulary" },
      { question: "The government has placed a tariff on ___ goods to protect local manufacturers.", options: ["domestic", "imported", "subsidized", "scarce"], correctOption: 1, category: "vocabulary" },
      { question: "The doctor recommended a series of tests to ___ the cause of the symptoms.", options: ["ascertain", "speculate", "ignore", "prescribe"], correctOption: 0, category: "vocabulary" }
    ]
  }
];

// Helper to generate 25 questions for Reading Passages
const generateReadingQuestions = (level, theme) => {
  const qs = [];
  for (let i = 1; i <= 25; i++) {
    qs.push({
      question: `Question ${i} (${level} - ${theme}): Choose the statement that is correct according to the text.`,
      options: [
        `Option A: Statement corresponding to details in paragraph ${Math.ceil(i/8)}.`,
        `Option B: Opposite or false statement relative to the passage details.`,
        `Option C: IRRELEVANT statement that is not mentioned in the text.`,
        `Option D: Common misconception contradicted by the reading.`
      ],
      correctOption: 0, // Option A is correct
      category: "reading"
    });
  }
  return qs;
};

const seedDatabase = async () => {
  try {
    // 1. Seed global settings
    const settingsCount = await Settings.countDocuments();
    if (settingsCount === 0) {
      await Settings.create({
        key: 'global_settings',
        testRewards: {
          Beginner: 50,
          Elementary: 100,
          Intermediate: 150
        },
        readingReward: 5000,
        minReadingScoreForReward: 22
      });
      console.log('Settings seeded successfully.');
    }

    // 2. Seed Admin and mock students
    const usersCount = await User.countDocuments();
    if (usersCount === 0) {
      // Seed Admin
      await User.create({
        name: "Sitora Teacher",
        username: "SITORA",
        password: hashPassword("SITORATEACHER"),
        phone: "+998901234567",
        level: "Intermediate",
        role: "admin",
        status: "active"
      });

      // Seed Student 1
      const student1 = await User.create({
        name: "Temur Alimov",
        username: "temur12",
        password: hashPassword("temur123"),
        phone: "+998935552211",
        level: "Beginner",
        balance: 5500,
        earnedMoney: 5500,
        completedTests: 10,
        booksRead: 2,
        avatar: "avatar2",
        status: "active"
      });

      // Seed Student 2
      const student2 = await User.create({
        name: "Anna Petrova",
        username: "anna_p",
        password: hashPassword("anna1234"),
        phone: "+998971113344",
        level: "Elementary",
        balance: 10200,
        earnedMoney: 10200,
        completedTests: 22,
        booksRead: 4,
        avatar: "avatar5",
        status: "active"
      });

      // Seed Student 3 (Blocked student for demonstration)
      await User.create({
        name: "Dilshod Karimov",
        username: "dilshod_k",
        password: hashPassword("dilshod77"),
        phone: "+998909998877",
        level: "Intermediate",
        balance: 150,
        earnedMoney: 5150,
        completedTests: 3,
        booksRead: 1,
        avatar: "avatar3",
        status: "blocked",
        blockExpiresAt: new Date(Date.now() + 5 * 60 * 60 * 1000) // Blocked for 5 hours
      });

      console.log('Users (Admin & Students) seeded successfully.');

      // Seed some reward history for the analytics
      await RewardHistory.create({
        studentId: student1._id || student1.id,
        studentName: student1.name,
        amount: 5000,
        source: 'reading',
        targetTitle: 'A Day in London'
      });
      await RewardHistory.create({
        studentId: student1._id || student1.id,
        studentName: student1.name,
        amount: 500,
        source: 'test',
        targetTitle: 'Beginner Grammar Test 1'
      });
      await RewardHistory.create({
        studentId: student2._id || student2.id,
        studentName: student2.name,
        amount: 10000,
        source: 'reading',
        targetTitle: 'The History of Tea'
      });
      await RewardHistory.create({
        studentId: student2._id || student2.id,
        studentName: student2.name,
        amount: 200,
        source: 'test',
        targetTitle: 'Elementary Grammar Test 1'
      });

      // Seed some initial notifications
      await Notification.create({
        message: "Welcome to the English Learning Platform! Read books, complete tests, and earn rewards.",
        type: "all"
      });
      await Notification.create({
        message: "Attention students! Try the Reading Practice passages to earn up to 5,000 so'm per passage.",
        type: "all"
      });
    }

    // 3. Seed Books
    const booksCount = await Book.countDocuments();
    if (booksCount === 0) {
      for (const book of preloadedBooks) {
        await Book.create(book);
      }
      console.log('Books seeded successfully.');
    }

    // 4. Seed Tests
    const testsCount = await Test.countDocuments();
    if (testsCount === 0) {
      for (const test of preloadedTests) {
        await Test.create(test);
      }
      console.log('Tests seeded successfully.');
    }

    // 5. Seed Reading Passages (must have 25 questions each)
    const readingsCount = await ReadingPassage.countDocuments();
    if (readingsCount === 0) {
      await ReadingPassage.create({
        title: "A Day in London (Beginner)",
        level: "Beginner",
        passageText: "London is the capital city of the United Kingdom. It is a very old city with a rich history. Millions of tourists visit London every year. There are many famous places to see in London. You can visit the Big Ben clock, the Tower Bridge, and the London Eye. The London Eye is a giant wheel next to the River Thames. From the top of the wheel, you can see the whole city. \n\nMost people travel in London by the red double-decker buses or by the underground train system. The underground train is also called 'the Tube.' It is very fast and easy to use. London is also famous for its beautiful parks, like Hyde Park and Regent's Park. People love to walk in the parks, feed the ducks, and sit on the green grass. \n\nThe weather in London can change quickly. It is often rainy and cloudy, so it is a good idea to carry an umbrella. Even when it rains, London is a lively and exciting place to explore.",
        questions: generateReadingQuestions("Beginner", "London City")
      });

      await ReadingPassage.create({
        title: "The History of Tea (Elementary)",
        level: "Elementary",
        passageText: "Tea is one of the most popular beverages in the world, enjoyed by millions of people every day. The history of tea dates back more than 4,000 years to ancient China. According to Chinese legend, the emperor Shen Nung discovered tea in 2737 BC when some wild tea leaves accidentally blew into his pot of boiling water. He tasted the liquid and found it extremely refreshing and aromatic. \n\nOriginally, tea was used primarily as a medicinal drink. It wasn't until the Tang Dynasty (618–907 AD) that tea became a popular social beverage. It was prepared by steaming leaves, crushing them, and mixing them into a powder. Later, during the Ming Dynasty, people began to prepare tea by steeping loose leaves in hot water, which is how we drink it today. \n\nTea was introduced to Europe by Portuguese and Dutch traders in the 17th century. It quickly became highly popular in Britain, where the custom of 'afternoon tea' was established in the 1840s by Duchess Anna of Bedford. Today, tea is grown globally, with major producers including China, India, Kenya, and Sri Lanka. From traditional black and green teas to modern herbal infusions, tea continues to be a symbol of hospitality and relaxation.",
        questions: generateReadingQuestions("Elementary", "History of Tea")
      });

      await ReadingPassage.create({
        title: "Artificial Intelligence and the Future (Intermediate)",
        level: "Intermediate",
        passageText: "Artificial Intelligence (AI) has emerged as one of the most transformative technologies of the 21st century. Broadly defined, AI refers to the simulation of human intelligence processes by machines, especially computer systems. These processes include learning, reasoning, problem-solving, perception, and language processing. Today, AI is integrated into various aspects of daily life, from search engines and recommendation algorithms to medical diagnosis and autonomous driving. \n\nThe history of AI began in the mid-20th century. In 1950, British mathematician Alan Turing published a seminal paper proposing the 'Turing Test' as a measure of a machine's ability to exhibit intelligent behavior. The term 'Artificial Intelligence' was officially coined in 1956 at the Dartmouth Conference, marking the birth of the academic field. For several decades, progress was slow, leading to periods known as 'AI winters' where funding and interest diminished. \n\nHowever, in recent years, the explosion of digital data and dramatic increases in computing power have fueled a renaissance in AI. Machine learning, particularly deep learning using neural networks, has enabled computers to process large datasets and recognize complex patterns. While AI offers immense benefits, such as automating repetitive tasks and finding cures for diseases, it also raises ethical concerns. Issues like job displacement, algorithm bias, data privacy, and the control of autonomous systems must be carefully addressed as society moves into an increasingly automated future.",
        questions: generateReadingQuestions("Intermediate", "AI Future")
      });

      console.log('Reading Passages seeded successfully.');
    }
    
    console.log('Database seeding process completed.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

module.exports = seedDatabase;
