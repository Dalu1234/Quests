/**
 * Quest Storage Service
 * Handles saving and loading quest data from local storage
 * Tracks completion dates, streaks, and user progress
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Quest } from '../types/Quest';

// Storage keys
const STORAGE_KEYS = {
  QUESTS: 'user_quests',
  COMPLETED_QUESTS: 'completed_quests', 
  USER_STATS: 'user_stats',
  QUEST_STREAK: 'quest_streak',
} as const;

// User statistics interface
export interface UserStats {
  totalCompleted: number;
  currentStreak: number;
  longestStreak: number;
  categoriesCompleted: Record<string, number>;
  lastCompletionDate?: string;
  totalActiveTime: number; // in minutes
}

// Completed quest with metadata
export interface CompletedQuest extends Quest {
  completedAt: Date;
  timeSpent?: number; // in minutes
}

export class QuestStorageService {
  
  /**
   * Save current quests to storage
   */
  static async saveQuests(quests: Quest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.QUESTS, JSON.stringify(quests));
    } catch (error) {
      console.error('Failed to save quests:', error);
    }
  }

  /**
   * Load quests from storage
   */
  static async loadQuests(): Promise<Quest[]> {
    try {
      const questsJson = await AsyncStorage.getItem(STORAGE_KEYS.QUESTS);
      if (!questsJson) return [];
      
      const parsedQuests = JSON.parse(questsJson);
      // Convert date strings back to Date objects
      return parsedQuests.map((quest: any) => ({
        ...quest,
        createdAt: quest.createdAt ? new Date(quest.createdAt) : quest.createdAt,
        completedAt: quest.completedAt ? new Date(quest.completedAt) : quest.completedAt,
      }));
    } catch (error) {
      console.error('Failed to load quests:', error);
      return [];
    }
  }

  /**
   * Mark a quest as completed and update statistics
   */
  static async completeQuest(quest: Quest, timeSpent?: number): Promise<void> {
    try {
      // Load current completed quests
      const completedQuests = await this.loadCompletedQuests();
      
      // Create completed quest object
      const completedQuest: CompletedQuest = {
        ...quest,
        completedAt: new Date(),
        timeSpent,
      };
      
      // Add to completed quests
      completedQuests.push(completedQuest);
      await AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_QUESTS, JSON.stringify(completedQuests));
      
      // Update user statistics
      await this.updateUserStats(quest, timeSpent);
      
    } catch (error) {
      console.error('Failed to complete quest:', error);
    }
  }

  /**
   * Load completed quests
   */
  static async loadCompletedQuests(): Promise<CompletedQuest[]> {
    try {
      const completedJson = await AsyncStorage.getItem(STORAGE_KEYS.COMPLETED_QUESTS);
      if (!completedJson) return [];
      
      const parsedQuests = JSON.parse(completedJson);
      // Convert date strings back to Date objects
      return parsedQuests.map((quest: any) => ({
        ...quest,
        createdAt: quest.createdAt ? new Date(quest.createdAt) : quest.createdAt,
        completedAt: quest.completedAt ? new Date(quest.completedAt) : quest.completedAt,
      }));
    } catch (error) {
      console.error('Failed to load completed quests:', error);
      return [];
    }
  }

  /**
   * Get user statistics
   */
  static async getUserStats(): Promise<UserStats> {
    try {
      const statsJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_STATS);
      if (statsJson) {
        return JSON.parse(statsJson);
      }
      
      // Return default stats if none exist
      return {
        totalCompleted: 0,
        currentStreak: 0,
        longestStreak: 0,
        categoriesCompleted: {},
        totalActiveTime: 0,
      };
    } catch (error) {
      console.error('Failed to load user stats:', error);
      return {
        totalCompleted: 0,
        currentStreak: 0,
        longestStreak: 0,
        categoriesCompleted: {},
        totalActiveTime: 0,
      };
    }
  }

  /**
   * Update user statistics when a quest is completed
   */
  private static async updateUserStats(quest: Quest, timeSpent?: number): Promise<void> {
    try {
      const stats = await this.getUserStats();
      const today = new Date().toDateString();
      
      // Update basic stats
      stats.totalCompleted += 1;
      stats.totalActiveTime += timeSpent || 0;
      
      // Update category stats
      stats.categoriesCompleted[quest.category] = (stats.categoriesCompleted[quest.category] || 0) + 1;
      
      // Update streak
      const lastCompletionDate = stats.lastCompletionDate ? new Date(stats.lastCompletionDate).toDateString() : null;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = yesterday.toDateString();
      
      if (lastCompletionDate === today) {
        // Already completed something today, don't change streak
      } else if (lastCompletionDate === yesterdayString || !lastCompletionDate) {
        // Completed yesterday or first completion - extend streak
        stats.currentStreak += 1;
        stats.longestStreak = Math.max(stats.longestStreak, stats.currentStreak);
      } else {
        // Missed a day - reset streak
        stats.currentStreak = 1;
      }
      
      stats.lastCompletionDate = new Date().toISOString();
      
      // Save updated stats
      await AsyncStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(stats));
      
    } catch (error) {
      console.error('Failed to update user stats:', error);
    }
  }

  /**
   * Get quests completed today
   */
  static async getQuestsCompletedToday(): Promise<CompletedQuest[]> {
    try {
      const completedQuests = await this.loadCompletedQuests();
      const today = new Date().toDateString();
      
      return completedQuests.filter(quest => {
        const completedDate = new Date(quest.completedAt).toDateString();
        return completedDate === today;
      });
    } catch (error) {
      console.error('Failed to get today\'s completed quests:', error);
      return [];
    }
  }

  /**
   * Clear all data (for testing/reset purposes)
   */
  static async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    } catch (error) {
      console.error('Failed to clear data:', error);
    }
  }
}