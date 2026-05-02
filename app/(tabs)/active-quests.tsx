import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    FlatList,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { QuestStorageService } from '../../services/questStorage';
import { Quest } from '../../types/Quest';

export default function ActiveQuestsScreen() {
  const colors = Colors;
  const [activeQuests, setActiveQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadActiveQuests = useCallback(async () => {
    try {
      const allQuests = await QuestStorageService.loadQuests();
      const active = allQuests.filter(quest => quest.status === 'active');
      setActiveQuests(active);
    } catch (error) {
      console.error('Failed to load active quests:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadActiveQuests();
  }, [loadActiveQuests]);

  // Refresh active quests when the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadActiveQuests();
    }, [loadActiveQuests])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadActiveQuests();
  }, [loadActiveQuests]);

  const handleQuestPress = (quest: Quest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to quest detail page
    router.push({
      pathname: '/quest-detail',
      params: { questId: quest.id }
    });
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
      return `${timeLimit}m`;
    } else if (timeLimit < 1440) {
      return `${Math.floor(timeLimit / 60)}h${timeLimit % 60 > 0 ? ` ${timeLimit % 60}m` : ''}`;
    } else {
      return `${Math.floor(timeLimit / 1440)}d`;
    }
  };

  const renderQuestItem = ({ item: quest }: { item: Quest }) => {
    const progressPercentage = (quest.progress / quest.maxProgress) * 100;
    
    return (
      <TouchableOpacity
        style={[styles.questCard, { backgroundColor: colors.card }]}
        onPress={() => handleQuestPress(quest)}
        activeOpacity={0.7}
      >
        <View style={styles.questHeader}>
          <View style={styles.questTitleSection}>
            <View style={styles.questIconContainer}>
              <Ionicons 
                name={getCategoryIcon(quest.category) as any} 
                size={20} 
                color={colors.tint} 
              />
            </View>
            <View style={styles.questTitleText}>
              <Text style={[styles.questTitle, { color: colors.text }]} numberOfLines={2}>
                {quest.title}
              </Text>
              <View style={styles.questMeta}>
                <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(quest.difficulty) }]}>
                  <Text style={styles.difficultyText}>{quest.difficulty}</Text>
                </View>
                <Text style={[styles.timeLimit, { color: colors.textSecondary }]}>
                  {formatTimeLimit(quest.timeLimit || 30)}
                </Text>
              </View>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </View>

        <Text style={[styles.questDescription, { color: colors.textSecondary }]} numberOfLines={2}>
          {quest.description}
        </Text>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: colors.text }]}>Progress</Text>
            <Text style={[styles.progressText, { color: colors.tint }]}>
              {quest.progress}/{quest.maxProgress}
            </Text>
          </View>
          <View style={[styles.progressBarBackground, { backgroundColor: colors.border }]}>
            <View 
              style={[
                styles.progressBarFill, 
                { 
                  backgroundColor: colors.tint,
                  width: `${progressPercentage}%` 
                }
              ]} 
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="checkmark-circle-outline" size={64} color={colors.textSecondary} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No Active Quests</Text>
      <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
        Start some quests from the main screen to track your progress here!
      </Text>
      <TouchableOpacity
        style={[styles.emptyButton, { backgroundColor: colors.tint }]}
        onPress={() => router.push('/(tabs)/swipe-quests')}
      >
        <Text style={styles.emptyButtonText}>Browse Quests</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Active Quests</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {activeQuests.length} quest{activeQuests.length !== 1 ? 's' : ''} in progress
        </Text>
      </View>

      <FlatList
        data={activeQuests}
        renderItem={renderQuestItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContainer,
          activeQuests.length === 0 && styles.emptyListContainer
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
        ListEmptyComponent={renderEmptyState}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    opacity: 0.8,
  },
  listContainer: {
    padding: 16,
    paddingTop: 8,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  questCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  questHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  questTitleSection: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  questIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(139, 69, 19, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  questTitleText: {
    flex: 1,
  },
  questTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  questMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
  },
  difficultyText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  timeLimit: {
    fontSize: 12,
    fontWeight: '500',
  },
  questDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  progressSection: {
    marginTop: 4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  emptyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});