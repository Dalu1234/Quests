/**
 * Achievement System
 * Defines achievements, badges, and unlockable content
 */

import { UserStats } from './questStorage';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: 'streak' | 'completion' | 'category' | 'time' | 'special';
  requirement: number;
  badge: string;
  unlockedAt?: Date;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const ACHIEVEMENTS: Achievement[] = [
  // Streak Achievements
  {
    id: 'first_quest',
    title: 'First Steps',
    description: 'Complete your first quest',
    icon: '🎯',
    type: 'completion',
    requirement: 1,
    badge: 'Beginner',
  },
  {
    id: 'streak_3',
    title: 'Getting Started',
    description: 'Complete quests for 3 days in a row',
    icon: '🔥',
    type: 'streak',
    requirement: 3,
    badge: 'Consistent',
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: 'Complete quests for 7 days in a row',
    icon: '⚡',
    type: 'streak',
    requirement: 7,
    badge: 'Dedicated',
  },
  {
    id: 'streak_30',
    title: 'Month Master',
    description: 'Complete quests for 30 days in a row',
    icon: '👑',
    type: 'streak',
    requirement: 30,
    badge: 'Legend',
  },
  
  // Completion Achievements
  {
    id: 'quests_10',
    title: 'Adventurer',
    description: 'Complete 10 quests',
    icon: '🗺️',
    type: 'completion',
    requirement: 10,
    badge: 'Explorer',
  },
  {
    id: 'quests_25',
    title: 'Quest Hunter',
    description: 'Complete 25 quests',
    icon: '🏹',
    type: 'completion',
    requirement: 25,
    badge: 'Hunter',
  },
  {
    id: 'quests_50',
    title: 'Hero',
    description: 'Complete 50 quests',
    icon: '⚔️',
    type: 'completion',
    requirement: 50,
    badge: 'Hero',
  },
  {
    id: 'quests_100',
    title: 'Champion',
    description: 'Complete 100 quests',
    icon: '🏆',
    type: 'completion',
    requirement: 100,
    badge: 'Champion',
  },

  // Category Achievements
  {
    id: 'fitness_master',
    title: 'Fitness Master',
    description: 'Complete 10 fitness quests',
    icon: '💪',
    type: 'category',
    requirement: 10,
    badge: 'Athlete',
  },
  {
    id: 'creative_genius',
    title: 'Creative Genius',
    description: 'Complete 10 creative quests',
    icon: '🎨',
    type: 'category',
    requirement: 10,
    badge: 'Artist',
  },
  {
    id: 'scholar',
    title: 'Scholar',
    description: 'Complete 10 learning quests',
    icon: '📚',
    type: 'category',
    requirement: 10,
    badge: 'Scholar',
  },

  // Time Achievements
  {
    id: 'active_10h',
    title: 'Time Warrior',
    description: 'Spend 10 hours on quests',
    icon: '⏰',
    type: 'time',
    requirement: 600, // 10 hours in minutes
    badge: 'Persistent',
  },
];

export const BADGES: Record<string, Badge> = {
  Beginner: {
    id: 'beginner',
    name: 'Beginner',
    icon: '🌱',
    color: '#82E082',
    description: 'Started the journey',
    rarity: 'common',
  },
  Consistent: {
    id: 'consistent',
    name: 'Consistent',
    icon: '🔥',
    color: '#FF6B47',
    description: 'Building good habits',
    rarity: 'common',
  },
  Dedicated: {
    id: 'dedicated',
    name: 'Dedicated',
    icon: '⚡',
    color: '#4ECDC4',
    description: 'Truly committed',
    rarity: 'rare',
  },
  Legend: {
    id: 'legend',
    name: 'Legend',
    icon: '👑',
    color: '#FFD93D',
    description: 'Legendary dedication',
    rarity: 'legendary',
  },
  Explorer: {
    id: 'explorer',
    name: 'Explorer',
    icon: '🗺️',
    color: '#6BCF7F',
    description: 'Loves new challenges',
    rarity: 'common',
  },
  Hunter: {
    id: 'hunter',
    name: 'Hunter',
    icon: '🏹',
    color: '#4D96FF',
    description: 'Seeks out quests',
    rarity: 'rare',
  },
  Hero: {
    id: 'hero',
    name: 'Hero',
    icon: '⚔️',
    color: '#9B59B6',
    description: 'A true hero',
    rarity: 'epic',
  },
  Champion: {
    id: 'champion',
    name: 'Champion',
    icon: '🏆',
    color: '#F39C12',
    description: 'Ultimate achiever',
    rarity: 'legendary',
  },
  Athlete: {
    id: 'athlete',
    name: 'Athlete',
    icon: '💪',
    color: '#E74C3C',
    description: 'Fitness focused',
    rarity: 'rare',
  },
  Artist: {
    id: 'artist',
    name: 'Artist',
    icon: '🎨',
    color: '#FF69B4',
    description: 'Creative spirit',
    rarity: 'rare',
  },
  Scholar: {
    id: 'scholar',
    name: 'Scholar',
    icon: '📚',
    color: '#3498DB',
    description: 'Knowledge seeker',
    rarity: 'rare',
  },
  Persistent: {
    id: 'persistent',
    name: 'Persistent',
    icon: '⏰',
    color: '#95A5A6',
    description: 'Never gives up',
    rarity: 'epic',
  },
};

export class AchievementService {
  
  /**
   * Check if any new achievements have been unlocked
   */
  static checkAchievements(stats: UserStats, categoryStats?: Record<string, number>): Achievement[] {
    const newAchievements: Achievement[] = [];
    
    for (const achievement of ACHIEVEMENTS) {
      if (achievement.unlockedAt) continue; // Already unlocked
      
      let isUnlocked = false;
      
      switch (achievement.type) {
        case 'completion':
          isUnlocked = stats.totalCompleted >= achievement.requirement;
          break;
          
        case 'streak':
          isUnlocked = stats.currentStreak >= achievement.requirement || 
                      stats.longestStreak >= achievement.requirement;
          break;
          
        case 'time':
          isUnlocked = stats.totalActiveTime >= achievement.requirement;
          break;
          
        case 'category':
          if (categoryStats) {
            const categoryName = this.getCategoryFromAchievement(achievement.id);
            isUnlocked = (categoryStats[categoryName] || 0) >= achievement.requirement;
          }
          break;
      }
      
      if (isUnlocked) {
        achievement.unlockedAt = new Date();
        newAchievements.push(achievement);
      }
    }
    
    return newAchievements;
  }
  
  /**
   * Get category name from achievement ID
   */
  private static getCategoryFromAchievement(achievementId: string): string {
    if (achievementId.includes('fitness')) return 'fitness';
    if (achievementId.includes('creative')) return 'creative';
    if (achievementId.includes('scholar')) return 'learning';
    return 'adventure';
  }
  
  /**
   * Get all unlocked achievements
   */
  static getUnlockedAchievements(): Achievement[] {
    return ACHIEVEMENTS.filter(a => a.unlockedAt);
  }
  
  /**
   * Get progress towards next achievement
   */
  static getNextAchievements(stats: UserStats): Achievement[] {
    return ACHIEVEMENTS
      .filter(a => !a.unlockedAt)
      .sort((a, b) => a.requirement - b.requirement)
      .slice(0, 3);
  }
  
  /**
   * Calculate achievement progress percentage
   */
  static getAchievementProgress(achievement: Achievement, stats: UserStats): number {
    let current = 0;
    
    switch (achievement.type) {
      case 'completion':
        current = stats.totalCompleted;
        break;
      case 'streak':
        current = Math.max(stats.currentStreak, stats.longestStreak);
        break;
      case 'time':
        current = stats.totalActiveTime;
        break;
    }
    
    return Math.min(100, (current / achievement.requirement) * 100);
  }
}