// This is the main screen of our app - it shows the quest swiping interface
// Think of this as the "home page" where users spend most of their time

// Import the libraries and tools we need
import * as Haptics from 'expo-haptics'; // For vibration feedback when users interact
import { useFocusEffect } from 'expo-router'; // To reload data when screen comes into focus
import { useCallback, useEffect, useState } from 'react'; // React library and hooks for managing data
import {
    Modal,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import AchievementNotification from '../../components/AchievementNotification';

import LoadingAnimation from '../../components/LoadingAnimation';
import QuestGenerator from '../../components/QuestGenerator';
import SwipeableQuestDeck from '../../components/SwipeableQuestDeck';
import { Colors } from '../../constants/Colors';
import { sampleQuests } from '../../data/sampleQuests';
import { Achievement, AchievementService } from '../../services/achievementService';
import { QuestStorageService, UserStats } from '../../services/questStorage';
import { Quest } from '../../types/Quest';

// This is our main component - it's like a function that returns the UI
export default function SwipeQuestsScreen() {
  // Use the single color scheme
  const colors = Colors;
  
  // State management - this is how we store data that can change
  // useState is a "hook" that lets us create variables that, when changed, cause the UI to update
  const [quests, setQuests] = useState<Quest[]>([]);
  const [viewMode, setViewMode] = useState<'deck' | 'list'>('deck');
  const [showQuestGenerator, setShowQuestGenerator] = useState(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unlockedAchievement, setUnlockedAchievement] = useState<Achievement | null>(null);
  const [showAchievement, setShowAchievement] = useState(false);


  // Load data when component mounts
  useEffect(() => {
    loadQuestData();
  }, []);

  // Reload quests when screen comes into focus (to show newly generated quests)
  useFocusEffect(
    useCallback(() => {
      loadQuestData();
    }, [])
  );

  // Load quests and user stats from storage
  const loadQuestData = async () => {
    try {
      setIsLoading(true);
      
      // Load saved quests
      const savedQuests = await QuestStorageService.loadQuests();
      
      // If no saved quests, use sample quests as defaults
      if (savedQuests.length === 0) {
        setQuests(sampleQuests);
        await QuestStorageService.saveQuests(sampleQuests);
        console.log('Loaded sample quests:', sampleQuests.length);
      } else {
        setQuests(savedQuests);
        console.log('Loaded saved quests:', savedQuests.length);
        const availableQuests = savedQuests.filter(q => q.status === 'available');
        console.log('Available quests for swiping:', availableQuests.length);
        availableQuests.forEach(q => console.log(`- ${q.title} (${q.id})`));
      }
      
      // Load user stats
      const stats = await QuestStorageService.getUserStats();
      setUserStats(stats);
      
    } catch (error) {
      console.error('Failed to load quest data:', error);
      // Fallback to sample quests
      setQuests(sampleQuests);
    } finally {
      setIsLoading(false);
    }
  };

  // Save quests whenever they change
  const saveQuests = async (updatedQuests: Quest[]) => {
    try {
      await QuestStorageService.saveQuests(updatedQuests);
      setQuests(updatedQuests);
    } catch (error) {
      console.error('Failed to save quests:', error);
    }
  };

  // Event handler for when a user taps on a quest card
  const handleQuestPress = (quest: Quest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  // Provide tactile feedback
    // Removed alert - just log for now
    console.log('Quest pressed:', quest.title);
  };

  // Event handler for when a user starts a quest
  const handleQuestStart = (quest: Quest) => {
    // Update the quests list by mapping through each quest
    const updatedQuests = quests.map(q => 
      q.id === quest.id  // If this is the quest we're updating
        ? { ...q, status: 'active' as const, progress: 0 }  // Change status to active and reset progress
        : q  // Keep other quests unchanged
    );
    
    // Update UI immediately
    setQuests(updatedQuests);
    
    // Save to storage in background (non-blocking)
    saveQuests(updatedQuests).catch(error => {
      console.error('Failed to save quest start:', error);
      // Could revert UI state here if needed
    });
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);  // Success vibration
    // Removed alert notification
  };

  // Event handler for when a user completes a quest
  const handleQuestComplete = (quest: Quest) => {
    // Update the quests list immediately for responsive UI
    const updatedQuests = quests.map(q => 
      q.id === quest.id  // If this is the quest we're updating
        ? { 
            ...q, 
            status: 'completed' as const,  // Mark as completed
            progress: q.maxProgress,  // Set progress to maximum
            completedAt: new Date()  // Record when it was completed
          }
        : q  // Keep other quests unchanged
    );
    
    // Update UI immediately
    setQuests(updatedQuests);
    
    // Provide immediate haptic feedback
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    // Handle storage and achievements in background (non-blocking)
    (async () => {
      try {
        // Save to storage and complete the quest in our tracking system
        await saveQuests(updatedQuests);
        await QuestStorageService.completeQuest(quest);
        
        // Refresh user stats
        const stats = await QuestStorageService.getUserStats();
        setUserStats(stats);
        
        // Check for new achievements
        const newAchievements = AchievementService.checkAchievements(stats, stats.categoriesCompleted);
        if (newAchievements.length > 0) {
          setUnlockedAchievement(newAchievements[0]); // Show first new achievement
          setShowAchievement(true);
        }
      } catch (error) {
        console.error('Failed to complete quest:', error);
        // Could show error notification to user here
      }
    })();
  };

  // Event handler for when all quests have been swiped
  const handleDeckEmpty = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);  // Success vibration
    // Removed alert notification
  };

  // Event handler for adding new quests using AI
  const handleAddNewQuests = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);  // Medium vibration
    setShowQuestGenerator(true);
  };



  // Event handler for when AI generates new quests
  const handleQuestsGenerated = async (newQuests: Quest[]) => {
    console.log('handleQuestsGenerated called with', newQuests.length, 'new quests');
    newQuests.forEach(q => console.log(`- Generated: ${q.title} (status: ${q.status})`));
    
    const updatedQuests = [...newQuests, ...quests];  // Add new quests to the beginning
    setQuests(updatedQuests);
    
    console.log('Updated quest list now has', updatedQuests.length, 'quests total');
    
    // Save the updated quests to storage
    try {
      await saveQuests(updatedQuests);
      console.log('Successfully saved generated quests to storage');
    } catch (error) {
      console.error('Failed to save generated quests:', error);
    }
    
    setShowQuestGenerator(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // This is what gets displayed on screen - the UI structure
  // Show loading animation while data is loading
  if (isLoading) {
    return <LoadingAnimation message="Loading your epic quests..." />;
  }

  return (
    // SafeAreaView ensures content doesn't overlap with phone's notch or camera
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* Header Section */}
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <View style={styles.titleSection}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Quests
            </Text>
          </View>
          
          <View style={styles.headerButtons}>

            <TouchableOpacity
              style={[styles.aiButton, { 
                backgroundColor: colors.tint,
                shadowColor: colors.tint 
              }]}
              onPress={handleAddNewQuests}
            >
              <View style={styles.aiButtonContent}>
                <Text style={styles.aiButtonIcon}>🤖</Text>
                <Text style={styles.aiButtonText}>Smart Generate</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
      {/* Quest Deck Section - The main area where users swipe cards */}
      <View style={styles.deckContainer}>
        <SwipeableQuestDeck
          quests={quests.filter(quest => quest.status === 'available')}  // Only show available quests for swiping
          onQuestPress={handleQuestPress}  // What to do when a quest is tapped
          onQuestStart={handleQuestStart}  // What to do when a quest is started
          onQuestComplete={handleQuestComplete}  // What to do when a quest is completed
          onDeckEmpty={handleDeckEmpty}  // What to do when all quests are swiped
        />
        
        {/* Swipe Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={[styles.instructionsText, { color: colors.textSecondary }]}>
            Swipe ← to skip • Swipe → to accept • Long press for details
          </Text>
        </View>
      </View>

      {/* AI Quest Generator Modal */}
      <Modal
        visible={showQuestGenerator}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <QuestGenerator
          onQuestsGenerated={handleQuestsGenerated}
          onClose={() => setShowQuestGenerator(false)}
        />
      </Modal>



      {/* Achievement Notification */}
      <AchievementNotification
        achievement={unlockedAchievement}
        visible={showAchievement}
        onClose={() => {
          setShowAchievement(false);
          setUnlockedAchievement(null);
        }}
      />
    </SafeAreaView>
  );
}

// Styles define how our components look
// StyleSheet.create is more efficient than inline styles
const styles = StyleSheet.create({
  // Main container - takes up the full screen
  container: {
    flex: 1,  // Take up all available space
  },
  
  // Header section
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  
  titleSection: {
    flex: 1,
    marginRight: 16,
  },
  
  welcomeText: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 34,
  },
  
  // Header buttons container
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  

  // Improved AI Quest Generator button
  aiButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  
  aiButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  aiButtonIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  
  aiButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Quest Deck Section - The main area where users swipe cards
  deckContainer: {
    flex: 1,  // Take up all available space
    justifyContent: 'center',  // Center content vertically
    alignItems: 'center',  // Center content horizontally
    paddingHorizontal: 16,  // Space on left and right
    paddingTop: 20,
  },
  
  // Instructions at bottom
  instructionsContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  
  instructionsText: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
}); 