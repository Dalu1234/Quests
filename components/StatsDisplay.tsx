/**
 * Stats Display Component
 * Shows user statistics like streak, completed quests, and achievements
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/Colors';
import { UserStats } from '../services/questStorage';

interface StatsDisplayProps {
  stats: UserStats | null;
  isLoading?: boolean;
}

export default function StatsDisplay({ stats, isLoading = false }: StatsDisplayProps) {
  const colors = Colors;

  if (isLoading || !stats) {
    return (
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading stats...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={styles.row}>
        {/* Current Streak */}
        <View style={[styles.statCard, { backgroundColor: colors.cardElevated }]}>
          <Text style={[styles.statValue, { color: colors.accent }]}>
            {stats.currentStreak}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            🔥 Streak
          </Text>
        </View>

        {/* Total Completed */}
        <View style={[styles.statCard, { backgroundColor: colors.cardElevated }]}>
          <Text style={[styles.statValue, { color: colors.tint }]}>
            {stats.totalCompleted}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            ✅ Completed
          </Text>
        </View>

        {/* Best Streak */}
        <View style={[styles.statCard, { backgroundColor: colors.cardElevated }]}>
          <Text style={[styles.statValue, { color: colors.tertiary }]}>
            {stats.longestStreak}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            🏆 Best
          </Text>
        </View>
      </View>

      {/* Active Time */}
      {stats.totalActiveTime > 0 && (
        <View style={[styles.timeCard, { backgroundColor: colors.cardElevated }]}>
          <Text style={[styles.timeValue, { color: colors.text }]}>
            {Math.round(stats.totalActiveTime)} minutes active
          </Text>
          <Text style={[styles.timeLabel, { color: colors.textMuted }]}>
            ⏰ Total quest time
          </Text>
        </View>
      )}

      {/* Category Progress */}
      {Object.keys(stats.categoriesCompleted).length > 0 && (
        <View style={styles.categoriesSection}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Categories Mastered
          </Text>
          <View style={styles.categoriesRow}>
            {Object.entries(stats.categoriesCompleted)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 4)
              .map(([category, count]) => (
                <View key={category} style={[styles.categoryBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.categoryCount, { color: colors.text }]}>
                    {count}
                  </Text>
                  <Text style={[styles.categoryName, { color: colors.textSecondary }]}>
                    {category}
                  </Text>
                </View>
              ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 14,
    padding: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 4,
    borderRadius: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  timeCard: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  timeLabel: {
    fontSize: 12,
  },
  categoriesSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  categoriesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  categoryBadge: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    minWidth: 60,
  },
  categoryCount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  categoryName: {
    fontSize: 10,
    textTransform: 'capitalize',
  },
});