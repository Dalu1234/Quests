/**
 * Quest History Screen
 * Shows completed quests, achievements, and detailed statistics
 */

import { useEffect, useState } from 'react';
import {
    SafeAreaView,
    ScrollView,
    SectionList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import LoadingAnimation from '../../components/LoadingAnimation';
import StatsDisplay from '../../components/StatsDisplay';
import { Colors } from '../../constants/Colors';
import { Achievement, AchievementService, BADGES } from '../../services/achievementService';
import { CompletedQuest, QuestStorageService, UserStats } from '../../services/questStorage';
import { Quest } from '../../types/Quest';

export default function QuestHistoryScreen() {
  const colors = Colors;
  
  const [completedQuests, setCompletedQuests] = useState<CompletedQuest[]>([]);
  const [currentQuests, setCurrentQuests] = useState<Quest[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'completed' | 'achievements' | 'stats'>('completed');

  useEffect(() => {
    loadHistoryData();
  }, []);

  const loadHistoryData = async () => {
    try {
      setIsLoading(true);
      
      const [completed, current, stats] = await Promise.all([
        QuestStorageService.loadCompletedQuests(),
        QuestStorageService.loadQuests(),
        QuestStorageService.getUserStats(),
      ]);
      
      setCompletedQuests(completed);
      setCurrentQuests(current);
      setUserStats(stats);
      
      // Get unlocked achievements
      const unlockedAchievements = AchievementService.getUnlockedAchievements();
      setAchievements(unlockedAchievements);
      
    } catch (error) {
      console.error('Failed to load history data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingAnimation message="Loading your quest history..." />;
  }

  const groupQuestsByDate = (quests: CompletedQuest[]) => {
    const grouped: { [key: string]: CompletedQuest[] } = {};
    
    quests.forEach(quest => {
      const date = new Date(quest.completedAt).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(quest);
    });
    
    return Object.entries(grouped)
      .map(([date, quests]) => ({
        title: formatDate(date),
        data: quests,
      }))
      .sort((a, b) => new Date(b.data[0].completedAt).getTime() - new Date(a.data[0].completedAt).getTime());
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date().toDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayString = yesterday.toDateString();
    
    if (dateString === today) return 'Today';
    if (dateString === yesterdayString) return 'Yesterday';
    
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const renderCompletedQuest = ({ item }: { item: CompletedQuest }) => (
    <View style={[styles.questCard, { backgroundColor: colors.card }]}>
      <View style={styles.questHeader}>
        <Text style={[styles.questTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <View style={[styles.categoryBadge, { backgroundColor: colors.accent }]}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
      </View>
      
      <Text style={[styles.questDescription, { color: colors.textSecondary }]}>
        {item.description}
      </Text>
      
      <View style={styles.questFooter}>
        <Text style={[styles.difficultyText, { color: colors.tertiary }]}>
          {item.difficulty.toUpperCase()}
        </Text>
        {item.timeSpent && (
          <Text style={[styles.timeText, { color: colors.textMuted }]}>
            {item.timeSpent} min
          </Text>
        )}
        <Text style={[styles.completedTime, { color: colors.textMuted }]}>
          {new Date(item.completedAt).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    </View>
  );

  const renderAchievement = (achievement: Achievement) => {
    const badge = BADGES[achievement.badge];
    
    return (
      <View style={[styles.achievementCard, { backgroundColor: colors.card }]}>
        <View style={[styles.achievementIcon, { backgroundColor: badge?.color || colors.accent }]}>
          <Text style={styles.achievementEmoji}>{achievement.icon}</Text>
        </View>
        
        <View style={styles.achievementContent}>
          <Text style={[styles.achievementTitle, { color: colors.text }]}>
            {achievement.title}
          </Text>
          <Text style={[styles.achievementDescription, { color: colors.textSecondary }]}>
            {achievement.description}
          </Text>
          {badge && (
            <Text style={[styles.achievementBadge, { color: colors.tint }]}>
              {badge.icon} {badge.name}
            </Text>
          )}
        </View>
        
        {achievement.unlockedAt && (
          <Text style={[styles.achievementDate, { color: colors.textMuted }]}>
            {new Date(achievement.unlockedAt).toLocaleDateString()}
          </Text>
        )}
      </View>
    );
  };

  const renderStats = () => {
    if (!userStats) return null;

    const categoryEntries = Object.entries(userStats.categoriesCompleted)
      .sort(([,a], [,b]) => b - a);

    return (
      <ScrollView style={styles.statsContainer}>
        {/* User Progress Stats Display */}
        <StatsDisplay stats={userStats} isLoading={isLoading} />
        
        {/* Current Quest Status */}
        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Current Quest Status</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.accent }]}>
                {currentQuests.filter(q => q.status === 'available').length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Available
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.warning }]}>
                {currentQuests.filter(q => q.status === 'active').length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Active
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.success }]}>
                {currentQuests.filter(q => q.status === 'completed').length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Completed
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.tint }]}>
                {currentQuests.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Total Quests
              </Text>
            </View>
          </View>
        </View>

        {/* Overall Stats */}
        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Overall Progress</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.accent }]}>
                {userStats.totalCompleted}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Total Completed
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.tint }]}>
                {userStats.currentStreak}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Current Streak
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.tertiary }]}>
                {userStats.longestStreak}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Best Streak
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.success }]}>
                {Math.round(userStats.totalActiveTime)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Minutes Active
              </Text>
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        {categoryEntries.length > 0 && (
          <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statsTitle, { color: colors.text }]}>
              Quest Categories
            </Text>
            
            {categoryEntries.map(([category, count], index) => (
              <View key={`category-${category}-${index}`} style={styles.categoryRow}>
                <Text style={[styles.categoryName, { color: colors.textSecondary }]}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </Text>
                <View style={styles.categoryProgress}>
                  <View 
                    style={[
                      styles.categoryProgressBar, 
                      { backgroundColor: colors.cardElevated }
                    ]}
                  >
                    <View 
                      style={[
                        styles.categoryProgressFill,
                        { 
                          backgroundColor: colors.accent,
                          width: `${Math.min(100, (count / Math.max(...categoryEntries.map(([,c]) => c))) * 100)}%`
                        }
                      ]} 
                    />
                  </View>
                  <Text style={[styles.categoryCount, { color: colors.text }]}>
                    {count}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
        {[
          { key: 'completed', icon: '✅' },
          { key: 'achievements', icon: '🏆' },
          { key: 'stats', icon: '📊' },
        ].map((tab, index) => (
          <TouchableOpacity
            key={`tab-${tab.key}-${index}`}
            style={[
              styles.tabButton,
              activeTab === tab.key && { backgroundColor: colors.tint }
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'completed' && (
        completedQuests.length > 0 ? (
          <SectionList
            sections={groupQuestsByDate(completedQuests)}
            keyExtractor={(item, index) => `${item.id}-${item.completedAt}-${index}`}
            renderItem={renderCompletedQuest}
            renderSectionHeader={({ section: { title } }) => (
              <View style={[styles.sectionHeader, { backgroundColor: colors.cardElevated }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {title}
                </Text>
              </View>
            )}
            style={styles.list}
            contentContainerStyle={styles.listContent}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No Completed Quests Yet
            </Text>
            <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
              Start completing quests to see your history here!
            </Text>
          </View>
        )
      )}

      {activeTab === 'achievements' && (
        achievements.length > 0 ? (
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {achievements.map((achievement, index) => (
              <View key={`${achievement.id}-${index}`}>
                {renderAchievement(achievement)}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏆</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No Achievements Yet
            </Text>
            <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
              Complete more quests to unlock achievements!
            </Text>
          </View>
        )
      )}

      {activeTab === 'stats' && renderStats()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  tabIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  questCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  questHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  questTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    textTransform: 'capitalize',
  },
  questDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  questFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeText: {
    fontSize: 12,
  },
  completedTime: {
    fontSize: 12,
  },
  achievementCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementContent: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 14,
    marginBottom: 4,
  },
  achievementBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  achievementDate: {
    fontSize: 12,
  },
  statsContainer: {
    flex: 1,
    padding: 16,
  },
  statsCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statItem: {
    width: '50%',
    alignItems: 'center',
    marginBottom: 16,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    textAlign: 'center',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '500',
    width: 100,
  },
  categoryProgress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryProgressBar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  categoryProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 30,
    textAlign: 'right',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});