// This is the most complex component - it handles individual swipeable quest cards
// It manages gesture detection, animations, and visual feedback when users swipe
// Import the libraries and tools we need
import * as Haptics from 'expo-haptics'; // For vibration feedback when users interact
import { useRef, useState } from 'react'; // React library and hooks for state management
import {
    Animated, // For smooth animations
    Dimensions, // To get screen dimensions for responsive design
    Modal, // For showing popup dialogs
    StyleSheet, // For styling components
    Text, // For displaying text
    TouchableOpacity, // For buttons that respond to taps
    TouchableWithoutFeedback, // For handling taps without visual feedback
    View // Basic container component
} from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler'; // For detecting swipe gestures
// Import our utilities and types
import { Colors } from '../constants/Colors'; // Color schemes
import { Quest } from '../types/Quest'; // TypeScript interface for quest data
import {
    formatRemainingTime,
    getCategoryIcon,
    getDifficultyColor,
    getProgressPercentage,
    getStatusColor,
    getStatusText
} from '../utils/questUtils';
// Get screen dimensions for responsive design
const { width, height } = Dimensions.get('window');
// Constants for swipe behavior
const SWIPE_THRESHOLD = width * 0.25;  // How far user must swipe to trigger action (25% of screen width)
const ROTATION_ANGLE = 10;  // Maximum rotation angle in degrees during swipe
const LONG_PRESS_DURATION = 500;  // How long to hold for long press (in milliseconds)
// Define what data this component needs to work (called "props")
interface SwipeableQuestCardProps {
  quest: Quest;  // The quest data to display
  onSwipeLeft?: (quest: Quest) => void;  // What to do on left swipe (optional)
  onSwipeRight?: (quest: Quest) => void;  // What to do on right swipe (optional)
  onSwipeUp?: (quest: Quest) => void;  // What to do on up swipe (optional)
  onSwipeDown?: (quest: Quest) => void;  // What to do on down swipe (optional)
  onPress?: (quest: Quest) => void;  // What to do when quest is tapped (optional)
  onStart?: (quest: Quest) => void;  // What to do when quest is started (optional)
  onComplete?: (quest: Quest) => void;  // What to do when quest is completed (optional)
  index?: number;  // Position in the stack (0 = top card)
  totalCards?: number;  // Total number of cards to show
}
// This is the actual quest card content - the visual part users see
// It's a separate component to keep the code organized and reusable
function QuestCard({ quest, onPress, onStart, onComplete, glowIntensity = 0 }: { 
  quest: Quest;  // The quest data to display
  onPress?: (quest: Quest) => void;  // What to do when card is tapped (optional)
  onStart?: (quest: Quest) => void;  // What to do when quest is started (optional)
  onComplete?: (quest: Quest) => void;  // What to do when quest is completed (optional)
  glowIntensity?: Animated.Value | number;  // Glow intensity for visual feedback (0-1)
}) {
  // Use the single color scheme
  const colors = Colors;
  // Calculate various display values using our utility functions
  const progressPercentage = getProgressPercentage(quest);  // Progress as percentage (0-100)
  const difficultyColor = getDifficultyColor(quest.difficulty);  // Color for difficulty badge
  const categoryIcon = getCategoryIcon(quest.category);  // Emoji icon for category
  const statusColor = getStatusColor(quest.status);  // Color for status text
  const statusText = getStatusText(quest.status);  // Human-readable status
  const timeRemaining = formatRemainingTime(quest);  // Formatted time remaining
  // Calculate glow colors based on intensity
  const glowColor = glowIntensity instanceof Animated.Value 
    ? glowIntensity.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: ['#ff4444', '#000000', '#44ff44'],
      })
    : glowIntensity > 0 ? '#44ff44' : glowIntensity < 0 ? '#ff4444' : '#000000';
  const glowOpacity = glowIntensity instanceof Animated.Value
    ? glowIntensity.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [0.8, 0, 0.8],
      })
    : Math.abs(glowIntensity as number) * 0.8;
  const shadowRadius = glowIntensity instanceof Animated.Value
    ? glowIntensity.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [20, 8, 20],
      })
    : 8 + Math.abs(glowIntensity as number) * 12;
  // This is what the quest card looks like
  return (
    <Animated.View
      style={[
        styles.questCard, 
        { 
          backgroundColor: colors.card,
          shadowColor: glowColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: glowOpacity,
          shadowRadius: shadowRadius,
          elevation: glowIntensity instanceof Animated.Value
            ? glowIntensity.interpolate({
                inputRange: [-1, 0, 1],
                outputRange: [12, 4, 12],
              })
            : 4 + Math.abs(glowIntensity as number) * 8,
        }
      ]} 
    >
      <TouchableOpacity 
        style={styles.questCardContent}
        onPress={() => onPress?.(quest)}  // Call the press handler if provided
        activeOpacity={0.9}  // Slightly dim when pressed for visual feedback
      >
        {/* Card Header - Shows category and difficulty */}
        <View style={styles.cardHeader}>
          <View style={styles.categoryContainer}>
            <Text style={styles.categoryIcon}>{categoryIcon}</Text>
            <Text style={[styles.categoryText, { color: colors.text }]}>{quest.category}</Text>
          </View>
          <View style={[styles.difficultyBadge, { backgroundColor: difficultyColor }]}>
            <Text style={styles.difficultyText}>{quest.difficulty}</Text>
          </View>
        </View>
        {/* Quest Title - The main quest name */}
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {quest.title}
        </Text>
        {/* Quest Description - What the quest is about */}
        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={3}>
          {quest.description}
        </Text>
        {/* Progress Bar - Shows how much of the quest is completed */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              Progress: {progressPercentage}%
            </Text>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {statusText}
            </Text>
          </View>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${progressPercentage}%`,  // Fill based on progress percentage
                  backgroundColor: statusColor  // Color based on quest status
                }
              ]} 
            />
          </View>
        </View>
        {/* Rewards Section - What you get for completing the quest */}
        <View style={styles.rewardsContainer}>
          <Text style={[styles.rewardsTitle, { color: colors.text }]}>Rewards:</Text>
          <View style={styles.rewardsList}>
            {quest.rewards.map((reward, index) => (
              <View key={index} style={styles.rewardItem}>
                <Text style={styles.rewardIcon}>{reward.icon}</Text>
                <Text style={[styles.rewardText, { color: colors.textSecondary }]}>
                  {reward.amount} {reward.type}
                </Text>
              </View>
            ))}
          </View>
        </View>
        {/* Time Remaining - Shows time limit if the quest has one */}
        {timeRemaining && (
          <View style={styles.timeContainer}>
            <Text style={[styles.timeText, { color: colors.textSecondary }]}>
              ⏰ {timeRemaining}
            </Text>
          </View>
        )}
        {/* Action Buttons - Start or complete the quest */}
        <View style={styles.actionButtons}>
          {quest.status === 'available' && (
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: colors.tint }]}
              onPress={() => onStart?.(quest)}  // Start the quest
            >
              <Text style={styles.actionButtonText}>Start Quest</Text>
            </TouchableOpacity>
          )}
          {quest.status === 'active' && (
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: colors.tint }]}
              onPress={() => onComplete?.(quest)}  // Complete the quest
            >
              <Text style={styles.actionButtonText}>Complete Quest</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
// This is a new component that shows expanded quest details in a modal
// It appears when the user long presses on a card
function QuestDetailModal({ quest, visible, onClose, onStart, onComplete }: {
  quest: Quest;  // The quest data to display
  visible: boolean;  // Whether the modal is shown or hidden
  onClose: () => void;  // Function to call when modal should close
  onStart?: (quest: Quest) => void;  // What to do when quest is started (optional)
  onComplete?: (quest: Quest) => void;  // What to do when quest is completed (optional)
}) {
  // Use the single color scheme
  const colors = Colors;
  // Calculate various display values using our utility functions
  const progressPercentage = getProgressPercentage(quest);  // Progress as percentage (0-100)
  const difficultyColor = getDifficultyColor(quest.difficulty);  // Color for difficulty badge
  const categoryIcon = getCategoryIcon(quest.category);  // Emoji icon for category
  const statusColor = getStatusColor(quest.status);  // Color for status text
  const statusText = getStatusText(quest.status);  // Human-readable status
  const timeRemaining = formatRemainingTime(quest);  // Formatted time remaining
  // This is what the expanded quest detail modal looks like
  return (
    <Modal
      visible={visible}  // Show or hide the modal
      transparent={true}  // Make background transparent
      animationType="fade"  // Fade in/out animation
      onRequestClose={onClose}  // Handle back button on Android
    >
      {/* Backdrop - Dark overlay behind the modal */}
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalBackdrop}>
          {/* Modal Content - The actual detail card */}
          <TouchableWithoutFeedback>
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              {/* Close Button - X button to close the modal */}
              <TouchableOpacity 
                style={styles.closeButton} 
                onPress={onClose}
              >
                <Text style={[styles.closeButtonText, { color: colors.text }]}>✕</Text>
              </TouchableOpacity>
              {/* Quest Header - Category, difficulty, and status */}
              <View style={styles.modalHeader}>
                <View style={styles.modalCategoryContainer}>
                  <Text style={styles.modalCategoryIcon}>{categoryIcon}</Text>
                  <Text style={[styles.modalCategoryText, { color: colors.text }]}>
                    {quest.category}
                  </Text>
                </View>
                <View style={[styles.modalDifficultyBadge, { backgroundColor: difficultyColor }]}>
                  <Text style={styles.modalDifficultyText}>{quest.difficulty}</Text>
                </View>
              </View>
              {/* Quest Title - The main quest name (full text, no line limit) */}
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {quest.title}
              </Text>
              {/* Quest Description - Full description (no line limit) */}
              <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
                {quest.description}
              </Text>
              {/* Progress Section - Detailed progress information */}
              <View style={styles.modalProgressContainer}>
                <View style={styles.modalProgressHeader}>
                  <Text style={[styles.modalProgressText, { color: colors.textSecondary }]}>
                    Progress: {progressPercentage}%
                  </Text>
                  <Text style={[styles.modalStatusText, { color: statusColor }]}>
                    {statusText}
                  </Text>
                </View>
                <View style={[styles.modalProgressBar, { backgroundColor: colors.border }]}>
                  <View 
                    style={[
                      styles.modalProgressFill, 
                      { 
                        width: `${progressPercentage}%`,  // Fill based on progress percentage
                        backgroundColor: statusColor  // Color based on quest status
                      }
                    ]} 
                  />
                </View>
                <Text style={[styles.modalProgressDetail, { color: colors.textSecondary }]}>
                  {quest.progress} / {quest.maxProgress} steps completed
                </Text>
              </View>
              {/* Rewards Section - Detailed rewards information */}
              <View style={styles.modalRewardsContainer}>
                <Text style={[styles.modalRewardsTitle, { color: colors.text }]}>Rewards:</Text>
                <View style={styles.modalRewardsList}>
                  {quest.rewards.map((reward, index) => (
                    <View key={index} style={styles.modalRewardItem}>
                      <Text style={styles.modalRewardIcon}>{reward.icon}</Text>
                      <Text style={[styles.modalRewardText, { color: colors.textSecondary }]}>
                        {reward.amount} {reward.type}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              {/* Time Remaining - Shows time limit if the quest has one */}
              {timeRemaining && (
                <View style={styles.modalTimeContainer}>
                  <Text style={[styles.modalTimeText, { color: colors.textSecondary }]}>
                    ⏰ Time Remaining: {timeRemaining}
                  </Text>
                </View>
              )}
              {/* Quest Metadata - Additional information about the quest */}
              <View style={styles.modalMetadata}>
                <Text style={[styles.modalMetadataText, { color: colors.textSecondary }]}>
                  🆔 Quest ID: {quest.id}
                </Text>
                {quest.createdAt && (
                  <Text style={[styles.modalMetadataText, { color: colors.textSecondary }]}>
                    📅 Created: {(() => {
                      try {
                        const date = quest.createdAt instanceof Date ? quest.createdAt : new Date(quest.createdAt);
                        return date.toLocaleDateString();
                      } catch (error) {
                        return 'Invalid date';
                      }
                    })()}
                  </Text>
                )}
                {quest.completedAt && (
                  <Text style={[styles.modalMetadataText, { color: colors.textSecondary }]}>
                    ✅ Completed: {(() => {
                      try {
                        const date = quest.completedAt instanceof Date ? quest.completedAt : new Date(quest.completedAt);
                        return date.toLocaleDateString();
                      } catch (error) {
                        return 'Invalid date';
                      }
                    })()}
                  </Text>
                )}
              </View>
              {/* Action Buttons - Start or complete the quest */}
              <View style={styles.modalActionButtons}>
                {quest.status === 'available' && (
                  <TouchableOpacity 
                    style={[styles.modalActionButton, { backgroundColor: colors.tint }]}
                    onPress={() => {
                      onStart?.(quest);  // Start the quest
                      onClose();  // Close the modal
                    }}
                  >
                    <Text style={styles.modalActionButtonText}>Start Quest</Text>
                  </TouchableOpacity>
                )}
                {quest.status === 'active' && (
                  <TouchableOpacity 
                    style={[styles.modalActionButton, { backgroundColor: colors.tint }]}
                    onPress={() => {
                      onComplete?.(quest);  // Complete the quest
                      onClose();  // Close the modal
                    }}
                  >
                    <Text style={styles.modalActionButtonText}>Complete Quest</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
export default function SwipeableQuestCard({
  quest,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onPress,
  onStart,
  onComplete,
  index = 0,
  totalCards = 1,
}: SwipeableQuestCardProps) {
  // Use the single color scheme
  const colors = Colors;
  // State management - these are variables that can change and cause the UI to update
  const [isSwiping, setIsSwiping] = useState(false);  // Whether user is currently swiping
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | 'up' | 'down' | null>(null);  // Which direction they're swiping
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);  // Whether the detail modal is shown
  // Animated values - these control smooth animations
  const translateX = useRef(new Animated.Value(0)).current;  // Horizontal movement
  const translateY = useRef(new Animated.Value(0)).current;  // Vertical movement
  const rotate = useRef(new Animated.Value(0)).current;  // Rotation
  const scale = useRef(new Animated.Value(1)).current;  // Size scaling
  const opacity = useRef(new Animated.Value(1)).current;  // Transparency
  const glowIntensity = useRef(new Animated.Value(0)).current;  // Glow effect intensity
  // Ref to store the long press timer
  const longPressTimerRef = useRef<number | null>(null);
  // Calculate various display values using our utility functions
  const progressPercentage = getProgressPercentage(quest);  // Progress as percentage (0-100)
  const difficultyColor = getDifficultyColor(quest.difficulty);  // Color for difficulty badge
  const categoryIcon = getCategoryIcon(quest.category);  // Emoji icon for category
  const statusColor = getStatusColor(quest.status);  // Color for status text
  const statusText = getStatusText(quest.status);  // Human-readable status
  const timeRemaining = formatRemainingTime(quest);  // Formatted time remaining
  // Function to handle when user swipes the card
  const handleSwipe = (direction: 'left' | 'right' | 'up' | 'down') => {
    setIsSwiping(true);  // Mark that we're swiping
    setSwipeDirection(direction);  // Remember which direction
    // Provide haptic feedback (vibration) to the user (non-blocking)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {
      // Ignore haptic errors - device might not support haptics
    });
    // Check if this is a "move to back" action (left or down swipe)
    const isMoveToBack = direction === 'left' || direction === 'down';
    if (isMoveToBack) {
      // For move to back actions, don't animate off screen
      // Call the callback in the next frame to avoid blocking
      requestAnimationFrame(() => {
        switch (direction) {
          case 'left':
            onSwipeLeft?.(quest);  // Call left swipe handler
            break;
          case 'down':
            onSwipeDown?.(quest);  // Call down swipe handler
            break;
        }
      });
      // Reset the card position immediately
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,  // Back to center
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,  // Back to center
          useNativeDriver: true,
        }),
        Animated.spring(rotate, {
          toValue: 0,  // No rotation
          useNativeDriver: true,
        }),
        Animated.spring(glowIntensity, {
          toValue: 0,  // No glow
          useNativeDriver: false,
        }),
      ]).start();
      setSwipeDirection(null);  // Clear swipe direction
      setIsSwiping(false);  // Mark that we're done swiping
    } else {
      // For remove actions (right or up), animate off screen
      const targetX = direction === 'right' ? width * 1.5 : 0;
      const targetY = direction === 'up' ? -height * 1.5 : 0;
      const targetRotate = direction === 'right' ? ROTATION_ANGLE : 0;
      // Animate the card moving off screen
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: targetX,  // Move horizontally
          duration: 300,  // Take 300 milliseconds
          useNativeDriver: true,  // Use native animation for better performance
        }),
        Animated.timing(translateY, {
          toValue: targetY,  // Move vertically
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(rotate, {
          toValue: targetRotate,  // Rotate the card
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,  // Fade out
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // After animation completes, call the appropriate callback function
        // Use requestAnimationFrame to ensure smooth execution
        requestAnimationFrame(() => {
          switch (direction) {
            case 'right':
              onSwipeRight?.(quest);  // Call right swipe handler
              break;
            case 'up':
              onSwipeUp?.(quest);  // Call up swipe handler
              break;
          }
        });
      });
    }
  };
  // Function to handle when user long presses the card
  const handleLongPress = () => {
    // Provide haptic feedback (non-blocking)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {
      // Ignore haptic errors - device might not support haptics
    });
    // Show the detail modal
    setIsDetailModalVisible(true);
  };
  // Function to close the detail modal
  const handleCloseModal = () => {
    setIsDetailModalVisible(false);
  };
  // This creates an animated event that updates our animated values based on gesture movement
  const onGestureEvent = Animated.event(
    [
      {
        nativeEvent: {
          translationX: translateX,  // Update horizontal position
          translationY: translateY,  // Update vertical position
        },
      },
    ],
    { 
      useNativeDriver: true  // Use native driver for better performance
    }
  );
  // Function to handle gesture state changes (when user starts/stops touching)
  const onHandlerStateChange = (event: any) => {
    const { state, translationX, translationY } = event.nativeEvent;
    if (state === State.BEGAN) {
      // User just started touching - start a timer for long press
      longPressTimerRef.current = setTimeout(() => {
        handleLongPress();  // Handle long press after 500ms
      }, LONG_PRESS_DURATION);
    }
    if (state === State.ACTIVE) {
      // User is actively touching and moving
      // Cancel long press timer if user is moving
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      // Calculate rotation based on horizontal movement
      const rotation = (translationX / width) * ROTATION_ANGLE;
      rotate.setValue(rotation);
      // Calculate glow intensity based on horizontal movement
      const glowValue = translationX / (width * 0.5); // Normalize to -1 to 1 range
      glowIntensity.setValue(glowValue);
      // Determine swipe direction for visual feedback
      if (Math.abs(translationX) > Math.abs(translationY)) {
        setSwipeDirection(translationX > 0 ? 'right' : 'left');
      } else {
        setSwipeDirection(translationY > 0 ? 'down' : 'up');
      }
    }
    if (state === State.END) {
      // User stopped touching
      // Cancel long press timer if it's still running
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      const absX = Math.abs(translationX);
      const absY = Math.abs(translationY);
      if (absX > SWIPE_THRESHOLD || absY > SWIPE_THRESHOLD) {
        // User swiped far enough to trigger an action
        // Determine final swipe direction
        let direction: 'left' | 'right' | 'up' | 'down';
        if (absX > absY) {
          direction = translationX > 0 ? 'right' : 'left';
        } else {
          direction = translationY > 0 ? 'down' : 'up';
        }
        handleSwipe(direction);  // Handle the swipe
      } else {
        // User didn't swipe far enough, reset card to original position
        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,  // Back to center
            useNativeDriver: true,
          }),
          Animated.spring(translateY, {
            toValue: 0,  // Back to center
            useNativeDriver: true,
          }),
          Animated.spring(rotate, {
            toValue: 0,  // No rotation
            useNativeDriver: true,
          }),
          Animated.spring(glowIntensity, {
            toValue: 0,  // No glow
            useNativeDriver: false, // Glow affects shadow which doesn't support native driver
          }),
        ]).start();
        setSwipeDirection(null);  // Clear swipe direction
      }
    }
  };
  // Function to create the swipe overlay (colored circle that appears during swipe)
  const getSwipeOverlay = () => {
    if (!swipeDirection) return null;  // Don't show overlay if not swiping
    const circleColors = {
      left: '#ff4444',   // Red for left swipe
      right: '#44ff44',  // Green for right swipe
      up: '#4444ff',     // Blue for up swipe
      down: '#ffaa44',   // Orange for down swipe
    };
    return (
      <Animated.View style={styles.swipeOverlay}>
        <View
          style={[
            styles.swipeCircle,
            {
              backgroundColor: circleColors[swipeDirection] + '40', // 40 = 25% opacity
            },
          ]}
        />
      </Animated.View>
    );
  };
  // Calculate card positioning and scaling based on index (for stacked cards)
  const cardScale = index === 0 ? 1 : Math.max(0.9 - (index * 0.05), 0.8);  // Smaller cards behind
  const cardTranslateY = index === 0 ? 0 : index * 8;  // Offset cards behind
  const cardOpacity = index === 0 ? 1 : Math.max(0.8 - (index * 0.1), 0.6);  // More transparent cards behind
  // Combine all the animated styles for the card
  const cardStyle = {
    transform: [
      { translateX: index === 0 ? translateX : 0 },  // Only top card moves horizontally
      { translateY: index === 0 ? translateY : cardTranslateY },  // Only top card moves vertically
      { 
        rotate: index === 0 
          ? rotate.interpolate({
              inputRange: [-ROTATION_ANGLE, 0, ROTATION_ANGLE],
              outputRange: [`-${ROTATION_ANGLE}deg`, '0deg', `${ROTATION_ANGLE}deg`],
            })
          : '0deg'  // Only top card rotates
      },
      { scale: index === 0 ? scale : cardScale },  // Only top card can scale
    ],
    opacity: index === 0 ? opacity : cardOpacity,  // Only top card can fade
    zIndex: totalCards - index,  // Higher cards appear on top
  };
  // Only render gesture handler for the top card (index 0)
  // This prevents gesture conflicts between multiple cards
  if (index === 0) {
    return (
      <>
        {/* The main card with swipe and long press gestures */}
        <Animated.View style={[styles.container, cardStyle]}>
          {/* Swipe Overlay - Colored circle that appears during swipe */}
          {getSwipeOverlay()}
          {/* Quest Card with gesture handlers */}
          <PanGestureHandler
            onGestureEvent={onGestureEvent}
            onHandlerStateChange={onHandlerStateChange}
          >
            <Animated.View style={styles.cardContainer}>
              <QuestCard
                quest={quest}
                onPress={onPress}
                onStart={onStart}
                onComplete={onComplete}
                glowIntensity={glowIntensity}
              />
            </Animated.View>
          </PanGestureHandler>
        </Animated.View>
        {/* Detail Modal - Shows expanded quest information */}
        <QuestDetailModal
          quest={quest}
          visible={isDetailModalVisible}
          onClose={handleCloseModal}
          onStart={onStart}
          onComplete={onComplete}
        />
      </>
    );
  }
  // Render background cards without gesture handlers
  // These are just visual and don't respond to touch
  return (
    <Animated.View style={[styles.container, cardStyle]}>
      <View style={styles.cardContainer}>
        <QuestCard
          quest={quest}
          onPress={onPress}
          onStart={onStart}
          onComplete={onComplete}
          glowIntensity={0}  // No glow for background cards
        />
      </View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: width - 32,
    height: height * 0.7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContainer: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    overflow: 'hidden',
  },
  // QuestCard styles
  questCard: {
    flex: 1,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  questCardContent: {
    flex: 1,
    padding: 20,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.08)',
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  difficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  difficultyText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 12,
    lineHeight: 28,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    opacity: 0.8,
  },
  progressContainer: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderRadius: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  progressBar: {
    height: 8,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  rewardsContainer: {
    marginBottom: 20,
  },
  rewardsTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  rewardsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 6,
  },
  rewardIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  rewardText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeContainer: {
    marginBottom: 12,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  actionButtons: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  actionButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  swipeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',  // Semi-transparent black background
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  modalCategoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalCategoryIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  modalCategoryText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalDifficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  modalDifficultyText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 28,
  },
  modalDescription: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 20,
  },
  modalProgressContainer: {
    marginBottom: 20,
  },
  modalProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalProgressText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalProgressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  modalProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  modalProgressDetail: {
    fontSize: 12,
    textAlign: 'center',
  },
  modalRewardsContainer: {
    marginBottom: 20,
  },
  modalRewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalRewardsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  modalRewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 6,
  },
  modalRewardIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  modalRewardText: {
    fontSize: 14,
  },
  modalTimeContainer: {
    marginBottom: 20,
  },
  modalTimeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalMetadata: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
  },
  modalMetadataText: {
    fontSize: 12,
    marginBottom: 4,
  },
  modalActionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  modalActionButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 120,
  },
  modalActionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
}); 
