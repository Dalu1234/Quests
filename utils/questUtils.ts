// This file contains helper functions for working with quests
// These functions make it easier to format and display quest information

import { Quest, Reward } from '../types/Quest';

// Format a reward object into a readable string for display
// Example: { type: 'experience', amount: 100, name: 'XP' } becomes "100 XP"
export const formatReward = (reward: Reward): string => {
  switch (reward.type) {
    case 'experience':
      return `${reward.amount} ${reward.name}`;  // "100 XP"
    case 'coins':
      return `${reward.amount} ${reward.name}`;  // "50 Gold Coins"
    case 'badges':
      return `${reward.icon || '🏆'} ${reward.name}`;  // "🏆 Photographer Badge"
    default:
      return reward.name;  // Fallback for unknown reward types
  }
};

// Calculate the percentage of progress for a quest
// Example: progress 3, maxProgress 5 = 60%
export const getProgressPercentage = (quest: Quest): number => {
  if (quest.maxProgress === 0) return 0;  // Avoid division by zero
  return Math.round((quest.progress / quest.maxProgress) * 100);
};

// Get a color based on the quest difficulty
// Used for styling difficulty badges
export const getDifficultyColor = (difficulty: Quest['difficulty']): string => {
  switch (difficulty) {
    case 'beginner':
      return '#4CAF50';  // Green
    case 'easy':
      return '#8BC34A';  // Light green
    case 'medium':
      return '#FF9800';  // Orange
    case 'hard':
      return '#F44336';  // Red
    case 'expert':
      return '#9C27B0';  // Purple
    case 'legendary':
      return '#FFD700';  // Gold
    default:
      return '#757575';  // Gray (fallback)
  }
};

// Get an emoji icon based on the quest category
// Used for displaying category icons
export const getCategoryIcon = (category: string): string => {
  switch (category.toLowerCase()) {
    case 'adventure':
      return '🗺️';
    case 'exploration':
      return '🔍';
    case 'social':
      return '👥';
    case 'creative':
      return '🎨';
    case 'daily':
      return '📅';
    case 'collection':
      return '📦';
    case 'challenge':
      return '🏆';
    case 'fitness':
      return '💪';
    default:
      return '📋';  // Default icon
  }
};

export const getStatusColor = (status: Quest['status']): string => {
  const colors = {
    available: '#4CAF50',
    active: '#2196F3',
    completed: '#4CAF50',
    failed: '#F44336',
    expired: '#9E9E9E'
  };
  return colors[status];
};

export const getStatusText = (status: Quest['status']): string => {
  const texts = {
    available: 'Available',
    active: 'In Progress',
    completed: 'Completed',
    failed: 'Failed',
    expired: 'Expired'
  };
  return texts[status];
};

// Check if a quest is expired (past its time limit)
// Returns true if the quest has a time limit and it's been exceeded
export const isQuestExpired = (quest: Quest): boolean => {
  if (!quest.timeLimit || !quest.createdAt) return false;
  
  const now = new Date();
  const createdTime = quest.createdAt.getTime();
  const timeLimitMs = quest.timeLimit * 60 * 60 * 1000;  // Convert hours to milliseconds
  
  return now.getTime() > createdTime + timeLimitMs;
};

// Get the remaining time for a quest in hours
// Returns null if the quest has no time limit
export const getRemainingTime = (quest: Quest): number | null => {
  if (!quest.timeLimit || !quest.createdAt) return null;
  
  const now = new Date();
  const createdTime = quest.createdAt.getTime();
  const timeLimitMs = quest.timeLimit * 60 * 60 * 1000;
  const remainingMs = createdTime + timeLimitMs - now.getTime();
  
  return Math.max(0, Math.ceil(remainingMs / (60 * 60 * 1000)));  // Convert back to hours
};

// Format the remaining time as a human-readable string
// Example: "2 hours remaining" or "Expired"
export const formatRemainingTime = (quest: Quest): string => {
  const remaining = getRemainingTime(quest);
  
  if (remaining === null) return 'No time limit';
  if (remaining === 0) return 'Expired';
  if (remaining === 1) return '1 hour remaining';
  if (remaining < 24) return `${remaining} hours remaining`;
  
  const days = Math.ceil(remaining / 24);
  return `${days} day${days === 1 ? '' : 's'} remaining`;
};

// Check if a quest can be started (meets all requirements)
// In a real app, this would check user level, items, etc.
export const canStartQuest = (quest: Quest): boolean => {
  // For now, just check if it's available and not expired
  return quest.status === 'available' && !isQuestExpired(quest);
};

export const canCompleteQuest = (quest: Quest): boolean => {
  return quest.status === 'active' && getProgressPercentage(quest) >= 100;
};

export const getQuestPriority = (quest: Quest): number => {
  let priority = 0;
  
  // Higher priority for active quests
  if (quest.status === 'active') priority += 1000;
  
  // Higher priority for quests with time limits
  if (quest.timeLimit) priority += 500;
  
  // Higher priority for higher difficulty
  const difficultyPriority = {
    beginner: 1,
    easy: 2,
    medium: 3,
    hard: 4,
    expert: 5,
    legendary: 6
  };
  priority += difficultyPriority[quest.difficulty] * 10;
  
  // Higher priority for higher rewards
  const totalRewards = quest.rewards.reduce((sum, reward) => sum + reward.amount, 0);
  priority += totalRewards;
  
  return priority;
};

export const sortQuests = (quests: Quest[]): Quest[] => {
  return [...quests].sort((a, b) => {
    const priorityA = getQuestPriority(a);
    const priorityB = getQuestPriority(b);
    return priorityB - priorityA;
  });
};

export const filterQuests = (
  quests: Quest[],
  filters: {
    category?: string;
    difficulty?: Quest['difficulty'];
    status?: Quest['status'];
    search?: string;
  }
): Quest[] => {
  return quests.filter(quest => {
    if (filters.category && quest.category !== filters.category) return false;
    if (filters.difficulty && quest.difficulty !== filters.difficulty) return false;
    if (filters.status && quest.status !== filters.status) return false;
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesTitle = quest.title.toLowerCase().includes(searchLower);
      const matchesDescription = quest.description.toLowerCase().includes(searchLower);
      const matchesTags = quest.tags.some(tag => tag.toLowerCase().includes(searchLower));
      if (!matchesTitle && !matchesDescription && !matchesTags) return false;
    }
    return true;
  });
};

// Get all rewards as a formatted string
// Example: "100 XP, 50 Gold Coins, 🏆 Photographer Badge"
export const getAllRewardsText = (quest: Quest): string => {
  return quest.rewards.map(formatReward).join(', ');
}; 