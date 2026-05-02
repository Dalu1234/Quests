// This component manages a stack of swipeable quest cards
// Think of it as the "container" that holds all the cards and handles the swipe logic

// Import the libraries and tools we need
import * as Haptics from 'expo-haptics'; // For vibration feedback
import React, { useState } from 'react'; // React library and useState hook
import {
    Dimensions, // To get screen dimensions
    StyleSheet, // For styling
    Text, // For displaying text
    TouchableOpacity, // For buttons
    View
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler'; // Required for gesture handling

// Import our custom components and utilities
import { Colors } from '../constants/Colors'; // Color schemes
import { Quest } from '../types/Quest'; // Quest data structure
import SwipeableQuestCard from './SwipeableQuestCard'; // Individual card component

// Get the screen dimensions for responsive design
const { width, height } = Dimensions.get('window');

// Define what data this component needs to work (called "props")
interface SwipeableQuestDeckProps {
  quests: Quest[];  // The list of quests to display
  onQuestPress?: (quest: Quest) => void;  // What to do when a quest is tapped (optional)
  onQuestStart?: (quest: Quest) => void;  // What to do when a quest is started (optional)
  onQuestComplete?: (quest: Quest) => void;  // What to do when a quest is completed (optional)
  onDeckEmpty?: () => void;  // What to do when all quests are swiped (optional)
}

// The main component function
export default function SwipeableQuestDeck({
  quests,  // Destructure the props we need
  onQuestPress,
  onQuestStart,
  onQuestComplete,
  onDeckEmpty,
}: SwipeableQuestDeckProps) {
  // Use the single color scheme
  const colors = Colors;
  
  // State management - data that can change and causes UI updates
  const [currentIndex, setCurrentIndex] = useState(0);  // Which card is currently on top (0 = first card)
  const [deckQuests, setDeckQuests] = useState<Quest[]>(quests);  // The actual quests in the deck (can be reordered)
  const [swipedQuests, setSwipedQuests] = useState<{
    quest: Quest;
    direction: 'left' | 'right' | 'up' | 'down';  // Which way the user swiped
  }[]>([]);  // History of all swiped quests

  // Event handler for when user swipes left (ignore quest - move to back of deck)
  const handleSwipeLeft = (quest: Quest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); // Medium vibration feedback (non-blocking)
    
    // Move the quest to the back of the deck
    setDeckQuests(prevQuests => {
      const newQuests = [...prevQuests];
      // Remove the quest from its current position
      newQuests.splice(currentIndex, 1);
      // Add it to the end of the deck
      newQuests.push(quest);
      return newQuests;
    });
    
    // Add to swipe history
    setSwipedQuests(prev => [...prev, { quest, direction: 'left' }]);
    
    // Don't increment currentIndex since we're just reordering
    // The next quest will automatically be at the current index
  };

  // Event handler for when user swipes right (accept quest - remove from deck)
  const handleSwipeRight = (quest: Quest) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);  // Success vibration
    
    // Call the onQuestStart callback to mark the quest as active
    onQuestStart?.(quest);
    
    // Remove the quest from the deck
    setDeckQuests(prevQuests => {
      const newQuests = [...prevQuests];
      newQuests.splice(currentIndex, 1);
      return newQuests;
    });
    
    // Add to swipe history
    setSwipedQuests(prev => [...prev, { quest, direction: 'right' }]);
    
    // Move to next card (or stay at current index if deck is now empty)
    setCurrentIndex(prev => Math.min(prev, deckQuests.length - 2));
  };

  // Event handler for when user clicks "Start Quest" button - same as swipe right
  const handleStartQuest = (quest: Quest) => {
    // Only accept if it's the current top card
    if (deckQuests[currentIndex]?.id === quest.id) {
      handleSwipeRight(quest);
    } else {
      // Fallback: just call the onQuestStart callback
      onQuestStart?.(quest);
    }
  };

  // Event handler for when user swipes up (favorite quest - remove from deck)
  const handleSwipeUp = (quest: Quest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); // Light vibration (non-blocking)
    
    // Remove the quest from the deck (same as accept)
    setDeckQuests(prevQuests => {
      const newQuests = [...prevQuests];
      newQuests.splice(currentIndex, 1);
      return newQuests;
    });
    
    // Add to swipe history
    setSwipedQuests(prev => [...prev, { quest, direction: 'up' }]);
    
    // Move to next card
    setCurrentIndex(prev => Math.min(prev, deckQuests.length - 2));
  };

  // Event handler for when user swipes down (save for later - move to back of deck)
  const handleSwipeDown = (quest: Quest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); // Heavy vibration (non-blocking)
    
    // Move the quest to the back of the deck (same as ignore)
    setDeckQuests(prevQuests => {
      const newQuests = [...prevQuests];
      newQuests.splice(currentIndex, 1);
      newQuests.push(quest);
      return newQuests;
    });
    
    // Add to swipe history
    setSwipedQuests(prev => [...prev, { quest, direction: 'down' }]);
    
    // Don't increment currentIndex since we're just reordering
  };

  // Event handler for undoing the last swipe
  const handleUndo = () => {
    if (swipedQuests.length > 0) {  // Only if there are swiped quests to undo
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); // Light vibration (non-blocking)
      
      const lastSwipe = swipedQuests[swipedQuests.length - 1];
      const { quest, direction } = lastSwipe;
      
      // Undo the last action based on direction
      if (direction === 'left' || direction === 'down') {
        // Quest was moved to back, so move it back to front
        setDeckQuests(prevQuests => {
          const newQuests = [...prevQuests];
          // Remove from end
          newQuests.pop();
          // Insert at current position
          newQuests.splice(currentIndex, 0, quest);
          return newQuests;
        });
      } else {
        // Quest was removed, so add it back
        setDeckQuests(prevQuests => {
          const newQuests = [...prevQuests];
          newQuests.splice(currentIndex, 0, quest);
          return newQuests;
        });
        setCurrentIndex(prev => prev - 1);
      }
      
      // Remove from history
      setSwipedQuests(prev => prev.slice(0, -1));
    }
  };

  // Event handler for resetting the entire deck
  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); // Medium vibration (non-blocking)
    setDeckQuests(quests);  // Reset to original quest order
    setSwipedQuests([]);  // Clear all swiped quests
    setCurrentIndex(0);  // Go back to the first card
  };

  // Check if the deck is empty (all quests have been accepted/removed)
  // This runs whenever currentIndex or deckQuests.length changes
  React.useEffect(() => {
    if (deckQuests.length === 0) {
      onDeckEmpty?.();  // Call the callback if provided
    }
  }, [deckQuests.length, onDeckEmpty]);

  // If there are no quests, show an empty state
  if (deckQuests.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          🎉 All Quests Accepted!
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.icon }]}>
          You've accepted all available quests
        </Text>
      </View>
    );
  }

  // Get the current quest and calculate how many are remaining
  const currentQuest = deckQuests[currentIndex];
  const remainingQuests = deckQuests.length - currentIndex;

  // This is what gets displayed on screen
  return (
    // GestureHandlerRootView is required for gesture handling to work
    <GestureHandlerRootView style={styles.gestureRoot}>
      <View style={styles.container}>
        
        {/* Card Stack - This is where the magic happens */}
        <View style={styles.cardStack}>
          {/* Show the next 3 cards in the stack (current + 2 behind it) */}
          {deckQuests.slice(currentIndex, currentIndex + 3).map((quest, index) => (
            <SwipeableQuestCard
              key={`${quest.id}-${currentIndex + index}`}  // Use unique key combining quest ID and position
              quest={quest}  // Pass the quest data
              onSwipeLeft={handleSwipeLeft}  // What to do on left swipe (ignore - move to back)
              onSwipeRight={handleSwipeRight}  // What to do on right swipe (accept - remove)
              onSwipeUp={handleSwipeUp}  // What to do on up swipe (favorite - remove)
              onSwipeDown={handleSwipeDown}  // What to do on down swipe (save - move to back)
              onPress={onQuestPress}  // What to do when tapped
              onStart={handleStartQuest}  // What to do when "Start Quest" button is clicked (same as swipe right)
              onComplete={onQuestComplete}  // What to do when completed
              index={index}  // Position in the stack (0 = top, 1 = second, etc.)
              totalCards={3}  // Total cards to show
            />
          ))}
        </View>

        {/* Control Buttons - Undo */}
        <View style={styles.controlButtons}>
          {/* Undo Button - Go back to previous card */}
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.icon + '20' }]}
            onPress={handleUndo}
            disabled={swipedQuests.length === 0}  // Disable if no quests to undo
          >
            <Text style={[styles.controlButtonText, { color: colors.text }]}>↶ Undo</Text>
          </TouchableOpacity>
        </View>
      </View>
    </GestureHandlerRootView>
  );
}

// Styles define how our components look
const styles = StyleSheet.create({
  // Root container for gesture handling
  gestureRoot: {
    flex: 1,  // Take up all available space
  },
  
  // Main container
  container: {
    flex: 1,  // Take up all available space
    padding: 8,  // Small padding around the edges
  },
  
  // Area where the cards are displayed
  cardStack: {
    flex: 1,  // Take up most of the space
    alignItems: 'center',  // Center cards horizontally
    justifyContent: 'center',  // Center cards vertically
    position: 'relative',  // Allow cards to be positioned absolutely
  },
  
  // Empty state when no quests are available
  emptyContainer: {
    flex: 1,  // Take up all space
    alignItems: 'center',  // Center content horizontally
    justifyContent: 'center',  // Center content vertically
    padding: 16,  // Space around content
  },
  emptyTitle: {
    fontSize: 20,  // Large text
    fontWeight: 'bold',  // Bold text
    marginBottom: 8,  // Space below title
    textAlign: 'center',  // Center text
  },
  emptySubtitle: {
    fontSize: 14,  // Medium text
    textAlign: 'center',  // Center text
    marginBottom: 16,  // Space below subtitle
  },
  resetButton: {
    paddingHorizontal: 20,  // Space inside button
    paddingVertical: 10,  // Space inside button
    borderRadius: 6,  // Rounded corners
  },
  resetButtonText: {
    color: '#fff',  // White text
    fontSize: 14,  // Text size
    fontWeight: '600',  // Semi-bold
  },
  
  // Control buttons at the bottom
  controlButtons: {
    flexDirection: 'row',  // Arrange buttons horizontally
    justifyContent: 'space-around',  // Space buttons evenly
    marginBottom: 12,  // Space below buttons
  },
  controlButton: {
    paddingHorizontal: 16,  // Space inside buttons
    paddingVertical: 8,  // Space inside buttons
    borderRadius: 6,  // Rounded corners
  },
  controlButtonText: {
    fontSize: 12,  // Text size
    fontWeight: '600',  // Semi-bold
  },
}); 