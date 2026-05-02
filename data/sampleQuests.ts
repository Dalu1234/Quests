// This file contains sample quest data for testing the app
// In a real app, this data would come from a database or API

import { Quest } from '../types/Quest';

// Sample quests array - this is our test data
// Each object follows the Quest interface we defined in types/Quest.ts
export const sampleQuests: Quest[] = [
  {
    // Basic quest information
    id: '1',  // Unique identifier
    title: 'First Steps',
    description: 'Complete your first quest and begin your adventure!',
    category: 'adventure',
    difficulty: 'beginner',
    status: 'available',  // Quest is ready to be started
    progress: 0,          // Haven't started yet
    maxProgress: 1,       // Only need to do 1 thing to complete
    
    // Rewards you get for completing this quest
    rewards: [
      { type: 'experience', amount: 100, name: 'XP' },
      { type: 'coins', amount: 50, name: 'Gold Coins' }
    ],
    tags: ['tutorial', 'beginner'],  // Keywords for searching
    createdAt: new Date('2024-01-01'),  // When this quest was created
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400'  // Optional image
  },
  {
    id: '2',
    title: 'Photo Explorer',
    description: 'Take 5 photos of interesting landmarks in your city',
    category: 'exploration',
    difficulty: 'easy',
    status: 'active',     // Quest is currently in progress
    progress: 3,          // 3 out of 5 photos taken
    maxProgress: 5,       // Need 5 photos total
    rewards: [
      { type: 'experience', amount: 200, name: 'XP' },
      { type: 'badges', amount: 1, name: 'Photographer Badge', icon: '📸' }
    ],
    tags: ['photography', 'exploration'],
    createdAt: new Date('2024-01-02'),
    timeLimit: 24  // 24-hour time limit
  },
  {
    id: '3',
    title: 'Social Butterfly',
    description: 'Connect with 10 new friends in the app',
    category: 'social',
    difficulty: 'medium',
    status: 'available',
    progress: 0,
    maxProgress: 10,
    rewards: [
      { type: 'experience', amount: 300, name: 'XP' },
      { type: 'coins', amount: 100, name: 'Gold Coins' },
      { type: 'badges', amount: 1, name: 'Socialite Badge', icon: '🦋' }
    ],
    tags: ['social', 'networking'],
    createdAt: new Date('2024-01-03')
  },
  {
    id: '4',
    title: 'Creative Masterpiece',
    description: 'Create and share an original artwork or story',
    category: 'creative',
    difficulty: 'medium',
    status: 'completed',  // Quest has been finished
    progress: 1,          // Completed (1 out of 1)
    maxProgress: 1,
    rewards: [
      { type: 'experience', amount: 500, name: 'XP' },
      { type: 'badges', amount: 1, name: 'Artist Badge', icon: '🎨' }
    ],
    tags: ['creative', 'art'],
    createdAt: new Date('2024-01-01'),
    completedAt: new Date('2024-01-05')  // When it was completed
  },
  {
    id: '5',
    title: 'Daily Challenge',
    description: 'Complete 3 different activities today',
    category: 'daily',
    difficulty: 'easy',
    status: 'active',
    progress: 2,          // 2 out of 3 activities done
    maxProgress: 3,
    rewards: [
      { type: 'experience', amount: 150, name: 'XP' },
      { type: 'coins', amount: 75, name: 'Gold Coins' }
    ],
    tags: ['daily', 'routine'],
    createdAt: new Date('2024-01-06'),
    timeLimit: 24  // Must be completed within 24 hours
  },
  {
    id: '6',
    title: 'Legendary Collection',
    description: 'Collect 50 rare items from around the world',
    category: 'collection',
    difficulty: 'legendary',
    status: 'available',
    progress: 0,
    maxProgress: 50,
    // This quest has requirements - you need to be level 20 first
    requirements: [
      { type: 'level', value: 20, description: 'Must be level 20 or higher' }
    ],
    rewards: [
      { type: 'experience', amount: 2000, name: 'XP' },
      { type: 'badges', amount: 1, name: 'Legendary Collector', icon: '👑' },
      { type: 'items', amount: 1, name: 'Mystery Box' }
    ],
    tags: ['collection', 'legendary', 'long-term'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: '7',
    title: 'Mountain Climber',
    description: 'Reach the summit of a mountain and document your journey',
    category: 'adventure',
    difficulty: 'hard',
    status: 'available',
    progress: 0,
    maxProgress: 1,
    rewards: [
      { type: 'experience', amount: 800, name: 'XP' },
      { type: 'badges', amount: 1, name: 'Mountain Climber', icon: '⛰️' }
    ],
    tags: ['adventure', 'outdoors', 'challenge'],
    createdAt: new Date('2024-01-04'),
    // This quest has a specific location requirement
    location: {
      latitude: 40.7128,    // GPS coordinates
      longitude: -74.0060,
      name: 'Mountain Peak'
    }
  },
  {
    id: '8',
    title: 'Weekly Marathon',
    description: 'Run a total of 42.2 kilometers this week',
    category: 'challenge',
    difficulty: 'expert',
    status: 'active',
    progress: 28,          // 28 out of 42.2 kilometers completed
    maxProgress: 42.2,
    rewards: [
      { type: 'experience', amount: 1000, name: 'XP' },
      { type: 'badges', amount: 1, name: 'Marathon Runner', icon: '🏃' }
    ],
    tags: ['fitness', 'weekly', 'challenge'],
    createdAt: new Date('2024-01-01'),
    timeLimit: 168  // 7 days (168 hours)
  }
];

// Helper functions to filter quests by different criteria
// These functions take a list of quests and return only the ones that match

// Get all quests of a specific category (e.g., "adventure", "fitness")
export const getQuestsByCategory = (category: string) => {
  return sampleQuests.filter(quest => quest.category === category);
};

// Get all quests of a specific difficulty level
export const getQuestsByDifficulty = (difficulty: string) => {
  return sampleQuests.filter(quest => quest.difficulty === difficulty);
};

// Get all quests with a specific status (available, active, or completed)
export const getQuestsByStatus = (status: string) => {
  return sampleQuests.filter(quest => quest.status === status);
};

// Example usage of the AI Quest Planner Agent
// Import: import { questPlannerAgent, commonSituations } from '../services/questPlannerAgent';
// 
// Generate a single quest:
// const quest = await questPlannerAgent.generateQuest(commonSituations.walkMore);
//
// Generate multiple quests:
// const quests = await questPlannerAgent.generateMultipleQuests(commonSituations.walkMore, 3);
//
// Custom situation:
// const customSituation = {
//   goal: "learn to play piano",
//   currentLevel: "beginner", 
//   timeAvailable: "1 hour daily",
//   preferences: "classical music, structured lessons",
//   constraints: "limited budget, no piano yet"
// };
// const quest = await questPlannerAgent.generateQuest(customSituation); 