import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../constants/Colors';
import { QuestStorageService } from '../services/questStorage';
import { Quest } from '../types/Quest';

export default function QuestDetailScreen() {
  const colors = Colors;
  const { questId } = useLocalSearchParams<{ questId: string }>();
  const [quest, setQuest] = useState<Quest | null>(null);
  const [loading, setLoading] = useState(true);

  const loadQuest = useCallback(async () => {
    if (!questId) return;
    
    try {
      const allQuests = await QuestStorageService.loadQuests();
      const foundQuest = allQuests.find(q => q.id === questId);
      setQuest(foundQuest || null);
    } catch (error) {
      console.error('Failed to load quest:', error);
    } finally {
      setLoading(false);
    }
  }, [questId]);

  useEffect(() => {
    loadQuest();
  }, [loadQuest]);

  const handleProgressUpdate = async (increment: number = 1) => {
    if (!quest) return;

    try {
      const newProgress = Math.min(quest.progress + increment, quest.maxProgress);
      const updatedQuest = { ...quest, progress: newProgress };
      
      // If quest is completed
      if (newProgress >= quest.maxProgress) {
        updatedQuest.status = 'completed' as const;
        updatedQuest.completedAt = new Date();
        
        // Complete quest in storage
        await QuestStorageService.completeQuest(updatedQuest);
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        Alert.alert(
          'Quest Completed! 🎉',
          `Congratulations! You've completed "${quest.title}".`,
          [
            {
              text: 'View Rewards',
              onPress: () => router.push('/(tabs)/history')
            },
            {
              text: 'Continue',
              style: 'default'
            }
          ]
        );
      } else {
        // Update progress
        const allQuests = await QuestStorageService.loadQuests();
        const updatedQuests = allQuests.map(q => 
          q.id === quest.id ? updatedQuest : q
        );
        await QuestStorageService.saveQuests(updatedQuests);
        
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      
      setQuest(updatedQuest);
    } catch (error) {
      console.error('Failed to update progress:', error);
      Alert.alert('Error', 'Failed to update progress. Please try again.');
    }
  };

  const handleAbandonQuest = () => {
    Alert.alert(
      'Abandon Quest',
      'Are you sure you want to abandon this quest? Your progress will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Abandon',
          style: 'destructive',
          onPress: async () => {
            if (!quest) return;
            
            try {
              const allQuests = await QuestStorageService.loadQuests();
              const updatedQuests = allQuests.map(q => 
                q.id === quest.id 
                  ? { ...q, status: 'available' as const, progress: 0 }
                  : q
              );
              await QuestStorageService.saveQuests(updatedQuests);
              
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              router.back();
            } catch (error) {
              console.error('Failed to abandon quest:', error);
              Alert.alert('Error', 'Failed to abandon quest. Please try again.');
            }
          }
        }
      ]
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'easy':
        return '#4CAF50';
      case 'medium':
        return '#FF9800';
      case 'hard':
        return '#F44336';
      default:
        return colors.tint;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'adventure':
        return 'compass';
      case 'learning':
        return 'book';
      case 'health':
        return 'fitness';
      case 'creative':
        return 'brush';
      case 'social':
        return 'people';
      default:
        return 'star';
    }
  };

  const formatTimeLimit = (timeLimit: number) => {
    if (timeLimit < 60) {
      return `${timeLimit} minutes`;
    } else if (timeLimit < 1440) {
      const hours = Math.floor(timeLimit / 60);
      const minutes = timeLimit % 60;
      return `${hours} hour${hours !== 1 ? 's' : ''}${minutes > 0 ? ` ${minutes} minutes` : ''}`;
    } else {
      const days = Math.floor(timeLimit / 1440);
      return `${days} day${days !== 1 ? 's' : ''}`;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: colors.text }]}>Loading quest...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!quest) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={colors.textSecondary} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>Quest Not Found</Text>
          <Text style={[styles.errorDescription, { color: colors.textSecondary }]}>
            The quest you're looking for doesn't exist or has been removed.
          </Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.tint }]}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const progressPercentage = (quest.progress / quest.maxProgress) * 100;
  const isCompleted = quest.status === 'completed';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Quest Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Quest Card */}
        <View style={[styles.questCard, { backgroundColor: colors.card }]}>
          <View style={styles.questHeader}>
            <View style={styles.questIconContainer}>
              <Ionicons 
                name={getCategoryIcon(quest.category) as any} 
                size={28} 
                color={colors.tint} 
              />
            </View>
            <View style={styles.questBadges}>
              <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(quest.difficulty) }]}>
                <Text style={styles.difficultyText}>{quest.difficulty}</Text>
              </View>
              <View style={[styles.categoryBadge, { backgroundColor: colors.tertiary }]}>
                <Text style={styles.categoryText}>{quest.category}</Text>
              </View>
            </View>
          </View>

          <Text style={[styles.questTitle, { color: colors.text }]}>
            {quest.title}
          </Text>

          <Text style={[styles.questDescription, { color: colors.textSecondary }]}>
            {quest.description}
          </Text>

          <View style={styles.questMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="time" size={16} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {formatTimeLimit(quest.timeLimit || 30)}
              </Text>
            </View>
            {quest.tags && quest.tags.length > 0 && (
              <View style={styles.metaItem}>
                <Ionicons name="pricetag" size={16} color={colors.textSecondary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {quest.tags.join(', ')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Progress Section */}
        <View style={[styles.progressCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Progress</Text>
          
          <View style={styles.progressHeader}>
            <Text style={[styles.progressText, { color: colors.tint }]}>
              {quest.progress}/{quest.maxProgress}
            </Text>
            <Text style={[styles.progressPercentage, { color: colors.textSecondary }]}>
              {Math.round(progressPercentage)}%
            </Text>
          </View>
          
          <View style={[styles.progressBarBackground, { backgroundColor: colors.border }]}>
            <View 
              style={[
                styles.progressBarFill, 
                { 
                  backgroundColor: isCompleted ? colors.success : colors.tint,
                  width: `${progressPercentage}%` 
                }
              ]} 
            />
          </View>

          {!isCompleted && (
            <TouchableOpacity
              style={[styles.progressButton, { backgroundColor: colors.tint }]}
              onPress={() => handleProgressUpdate(1)}
            >
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.progressButtonText}>Update Progress</Text>
            </TouchableOpacity>
          )}

          {isCompleted && (
            <View style={[styles.completedBadge, { backgroundColor: colors.success }]}>
              <Ionicons name="checkmark-circle" size={20} color="white" />
              <Text style={styles.completedText}>Quest Completed!</Text>
            </View>
          )}
        </View>

        {/* Rewards Section */}
        {quest.rewards && quest.rewards.length > 0 && (
          <View style={[styles.rewardsCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Rewards</Text>
            {quest.rewards.map((reward, index) => (
              <View key={index} style={styles.rewardItem}>
                <Text style={styles.rewardIcon}>{reward.icon}</Text>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardName, { color: colors.text }]}>
                    {reward.name}
                  </Text>
                  <Text style={[styles.rewardAmount, { color: colors.textSecondary }]}>
                    {reward.amount} {reward.type}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        {!isCompleted && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.abandonButton, { backgroundColor: colors.error }]}
              onPress={handleAbandonQuest}
            >
              <Ionicons name="close-circle" size={20} color="white" />
              <Text style={styles.abandonButtonText}>Abandon Quest</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  errorDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  questCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  questHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  questIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(139, 69, 19, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  questTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 30,
  },
  questDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  questMeta: {
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    flex: 1,
  },
  progressCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressText: {
    fontSize: 18,
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: '500',
  },
  progressBarBackground: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  progressButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  completedText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  rewardsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rewardIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  rewardAmount: {
    fontSize: 14,
  },
  actionsContainer: {
    marginTop: 8,
  },
  abandonButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  abandonButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 32,
  },
});