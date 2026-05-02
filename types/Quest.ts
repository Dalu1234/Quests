// This file defines the structure of a "Quest" - think of it as a blueprint
// that tells TypeScript exactly what data a quest must contain

// Define what a reward looks like when you complete a quest
export interface Reward {
  type: 'experience' | 'coins' | 'badges' | 'items';  // What kind of reward
  amount: number;                                      // How much you get
  name: string;                                        // Display name (e.g., "Gold Coins")
  icon?: string;                                       // Optional emoji icon (e.g., "🏆")
}

// Define what location data looks like (for location-based quests)
export interface Location {
  latitude: number;    // GPS coordinates - how far north/south
  longitude: number;   // GPS coordinates - how far east/west
  name: string;        // Human-readable location name
}

// Define what requirements look like (for quests that need certain conditions)
export interface Requirement {
  type: 'level' | 'item' | 'quest';  // What kind of requirement
  value: number | string;             // The specific requirement value
  description: string;                // Human-readable description
}

// This is the main Quest interface - it defines what every quest in our app must contain
export interface Quest {
  // Basic identification
  id: string;                    // Unique identifier (like a serial number)
  title: string;                 // The quest name (e.g., "First Steps")
  description: string;           // What the quest is about
  
  // Categorization
  category: string;              // Type of quest (e.g., "adventure", "fitness")
  difficulty: 'beginner' | 'easy' | 'medium' | 'hard' | 'expert' | 'legendary';  // How hard it is
  tags: string[];                // Keywords for searching/filtering (e.g., ["tutorial", "beginner"])
  
  // Progress tracking
  status: 'available' | 'active' | 'completed';  // Current state of the quest
  progress: number;              // How much is done (0 to maxProgress)
  maxProgress: number;           // Total amount needed to complete
  
  // Rewards and requirements
  rewards: Reward[];             // What you get when you finish
  requirements?: Requirement[];  // What you need before you can start (optional)
  
  // Timing
  createdAt: Date;               // When the quest was created
  completedAt?: Date;            // When it was finished (optional - only if completed)
  timeLimit?: number;            // Time limit in hours (optional)
  
  // Location (for location-based quests)
  location?: Location;           // GPS coordinates (optional)
  
  // Media
  imageUrl?: string;             // Optional image for the quest
}

export interface QuestReward {
  type: 'experience' | 'coins' | 'items' | 'badges';
  amount: number;
  name?: string;
  icon?: string;
}

export interface QuestRequirement {
  type: 'level' | 'item' | 'quest' | 'location';
  value: string | number;
  description: string;
}

export type QuestCategory = 
  | 'adventure'
  | 'collection'
  | 'exploration'
  | 'social'
  | 'creative'
  | 'challenge'
  | 'daily'
  | 'weekly'
  | 'special';

export type QuestDifficulty = 
  | 'beginner'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'expert'
  | 'legendary';

export type QuestStatus = 
  | 'available'
  | 'active'
  | 'completed'
  | 'failed'
  | 'expired';

export interface QuestProgress {
  questId: string;
  currentProgress: number;
  maxProgress: number;
  status: QuestStatus;
  startedAt: Date;
  completedAt?: Date;
}

export interface QuestFilters {
  category?: QuestCategory;
  difficulty?: QuestDifficulty;
  status?: QuestStatus;
  search?: string;
} 