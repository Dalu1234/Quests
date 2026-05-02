# Quest Swiper App - Complete Guide for Beginners

## 🎯 What This App Does

This is a React Native app that lets users swipe through "quests" (like tasks or challenges) in a Tinder-like interface. Users can swipe left to reject, right to accept, up to favorite, or down to save for later.

## 🏗️ Project Structure Overview

```
react_native/
├── app/                    # Main app screens (Expo Router)
│   ├── (tabs)/            # Tab navigation screens
│   │   ├── index.tsx      # Home screen (currently empty)
│   │   └── swipe-quests.tsx # Main quest swiping screen
│   └── _layout.tsx        # Root app layout
├── components/            # Reusable UI components
│   ├── SwipeableQuestCard.tsx    # Individual swipeable card
│   └── SwipeableQuestDeck.tsx    # Container for all cards
├── data/                  # Sample data
│   └── sampleQuests.ts    # Example quest data
├── types/                 # TypeScript type definitions
│   └── Quest.ts           # Quest data structure
├── utils/                 # Helper functions
│   └── questUtils.ts      # Quest-related utility functions
├── constants/             # App constants
│   └── Colors.ts          # Color schemes
└── hooks/                 # Custom React hooks
    ├── useColorScheme.ts  # Theme management
    └── useThemeColor.ts   # Color utilities
```

## 📚 Key Concepts You Need to Know

### 1. **React Native Basics**
- **Components**: Reusable pieces of UI (like functions that return JSX)
- **Props**: Data passed from parent to child components
- **State**: Data that can change and causes the UI to update
- **JSX**: HTML-like syntax inside JavaScript

### 2. **TypeScript Basics**
- **Types**: Define what kind of data something can hold
- **Interfaces**: Define the structure of objects
- **Generics**: Reusable types that work with different data types

### 3. **Expo Router**
- **File-based routing**: File names become URLs/routes
- **Layouts**: Wrapper components that apply to multiple screens
- **Tabs**: Bottom navigation between different screens

## 🔍 Detailed Code Walkthrough

### 1. **Data Structure (types/Quest.ts)**

```typescript
export interface Quest {
  id: string;                    // Unique identifier
  title: string;                 // Quest name
  description: string;           // Quest details
  category: string;              // Type of quest
  difficulty: 'beginner' | 'easy' | 'medium' | 'hard' | 'expert' | 'legendary';
  status: 'available' | 'active' | 'completed';
  progress: number;              // Current progress (0 to maxProgress)
  maxProgress: number;           // Total needed to complete
  rewards: Reward[];             // What you get for completing
  tags: string[];                // Keywords for filtering
  createdAt: Date;               // When quest was created
  completedAt?: Date;            // When quest was finished (optional)
  timeLimit?: number;            // Time limit in hours (optional)
  location?: Location;           // GPS coordinates (optional)
}
```

**What this means**: This defines what a "quest" looks like in our app. Every quest must have these properties, and some are optional (marked with `?`).

### 2. **Sample Data (data/sampleQuests.ts)**

```typescript
export const sampleQuests: Quest[] = [
  {
    id: '1',
    title: 'First Steps',
    description: 'Complete your first quest and begin your adventure!',
    category: 'adventure',
    difficulty: 'beginner',
    status: 'available',
    progress: 0,
    maxProgress: 1,
    rewards: [
      { type: 'experience', amount: 100, name: 'XP' },
      { type: 'coins', amount: 50, name: 'Gold Coins' }
    ],
    tags: ['tutorial', 'beginner'],
    createdAt: new Date('2024-01-01')
  },
  // ... more quests
];
```

**What this means**: This is our test data - fake quests that we use to test the app. In a real app, this would come from a database.

### 3. **Main Screen (app/(tabs)/swipe-quests.tsx)**

This is the main screen users see. Let's break it down:

#### **Imports and Setup**
```typescript
import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import SwipeableQuestDeck from '../../components/SwipeableQuestDeck';
import { sampleQuests } from '../../data/sampleQuests';
```

**What this means**:
- `React`: The main library for building user interfaces
- `useState`: A "hook" that lets us store data that can change
- `SafeAreaView`: Ensures content doesn't overlap with phone's notch/camera
- `SwipeableQuestDeck`: Our custom component for the card stack

#### **State Management**
```typescript
const [quests, setQuests] = useState(sampleQuests);
```

**What this means**: 
- `quests` is the current list of quests
- `setQuests` is a function to update the quests list
- `useState(sampleQuests)` starts with our sample data

#### **Event Handlers**
```typescript
const handleQuestStart = (quest: Quest) => {
  const updatedQuests = quests.map(q => 
    q.id === quest.id 
      ? { ...q, status: 'active' as const, progress: 0 }
      : q
  );
  setQuests(updatedQuests);
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};
```

**What this means**:
- When a quest starts, we update its status to 'active'
- `quests.map()` goes through each quest and updates the matching one
- `...q` spreads all existing properties, then we override specific ones
- `Haptics` provides vibration feedback on the phone

#### **UI Structure**
```typescript
return (
  <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
    {/* Header */}
    <LinearGradient colors={[colors.tint, colors.tint + '80']} style={styles.header}>
      <Text style={styles.headerTitle}>🗺️ Quest Swiper</Text>
    </LinearGradient>

    {/* Stats Cards */}
    <View style={styles.statsContainer}>
      {/* Shows total, active, completed, available quests */}
    </View>

    {/* Quest Deck */}
    <View style={styles.deckContainer}>
      <SwipeableQuestDeck quests={quests} />
    </View>
  </SafeAreaView>
);
```

**What this means**:
- The screen has three main parts: header, stats, and card deck
- `LinearGradient` creates a gradient background
- `SwipeableQuestDeck` contains all the swipeable cards

### 4. **Card Deck Component (components/SwipeableQuestDeck.tsx)**

This manages the stack of cards and handles swipe logic.

#### **Props Interface**
```typescript
interface SwipeableQuestDeckProps {
  quests: Quest[];
  onQuestPress?: (quest: Quest) => void;
  onQuestStart?: (quest: Quest) => void;
  onQuestComplete?: (quest: Quest) => void;
  onDeckEmpty?: () => void;
}
```

**What this means**: This defines what data the component needs to work. The `?` means these are optional.

#### **State Management**
```typescript
const [currentIndex, setCurrentIndex] = useState(0);
const [swipedQuests, setSwipedQuests] = useState<{
  quest: Quest;
  direction: 'left' | 'right' | 'up' | 'down';
}[]>([]);
```

**What this means**:
- `currentIndex`: Which card is currently on top (0 = first card)
- `swipedQuests`: History of all swiped cards and their directions

#### **Swipe Handlers**
```typescript
const handleSwipeLeft = (quest: Quest) => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  setSwipedQuests(prev => [...prev, { quest, direction: 'left' }]);
  setCurrentIndex(prev => prev + 1);
};
```

**What this means**:
- When user swipes left, we add the quest to history
- Move to the next card by incrementing the index
- Provide haptic feedback

#### **Card Rendering**
```typescript
{quests.slice(currentIndex, currentIndex + 3).map((quest, index) => (
  <SwipeableQuestCard
    key={quest.id}
    quest={quest}
    onSwipeLeft={handleSwipeLeft}
    onSwipeRight={handleSwipeRight}
    onSwipeUp={handleSwipeUp}
    onSwipeDown={handleSwipeDown}
    index={index}
    totalCards={3}
  />
))}
```

**What this means**:
- `slice(currentIndex, currentIndex + 3)`: Show only 3 cards at a time
- `map()`: Create a component for each quest
- `index={index}`: Tell each card its position in the stack
- Pass swipe handlers to each card

### 5. **Individual Card Component (components/SwipeableQuestCard.tsx)**

This is the most complex component - it handles the actual swipe gestures.

#### **Gesture Handling**
```typescript
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';

const translateX = useSharedValue(0);
const translateY = useSharedValue(0);
const rotate = useSharedValue(0);
const scale = useSharedValue(1);
const opacity = useSharedValue(1);
```

**What this means**:
- `PanGestureHandler`: Detects finger drag gestures
- `useSharedValue`: Creates values that can be animated smoothly
- These values track the card's position, rotation, size, and transparency

#### **Gesture Event Handler**
```typescript
const onHandlerStateChange = (event: any) => {
  const { state, translationX, translationY } = event.nativeEvent;

  if (state === State.ACTIVE) {
    // User is actively dragging
    const rotation = (translationX / width) * ROTATION_ANGLE;
    rotate.setValue(rotation);
  }

  if (state === State.END) {
    // User finished dragging
    const absX = Math.abs(translationX);
    const absY = Math.abs(translationY);
    
    if (absX > SWIPE_THRESHOLD || absY > SWIPE_THRESHOLD) {
      // Swipe was far enough - trigger action
      let direction: 'left' | 'right' | 'up' | 'down';
      if (absX > absY) {
        direction = translationX > 0 ? 'right' : 'left';
      } else {
        direction = translationY > 0 ? 'down' : 'up';
      }
      handleSwipe(direction);
    } else {
      // Swipe wasn't far enough - snap back
      // Reset card to original position
    }
  }
};
```

**What this means**:
- When user drags, we calculate rotation based on horizontal movement
- When user releases, we check if they dragged far enough
- If yes, we determine the direction and trigger the swipe action
- If no, we animate the card back to center

#### **Card Positioning**
```typescript
const cardScale = index === 0 ? 1 : Math.max(0.9 - (index * 0.05), 0.8);
const cardTranslateY = index === 0 ? 0 : index * 8;
const cardOpacity = index === 0 ? 1 : Math.max(0.8 - (index * 0.1), 0.6);
```

**What this means**:
- Top card (index 0): Full size, no offset, fully visible
- Second card: 90% size, 8px down, 80% opacity
- Third card: 85% size, 16px down, 70% opacity
- This creates a stacked card effect

### 6. **Utility Functions (utils/questUtils.ts)**

```typescript
export const formatReward = (reward: Reward): string => {
  switch (reward.type) {
    case 'experience':
      return `${reward.amount} ${reward.name}`;
    case 'coins':
      return `${reward.amount} ${reward.name}`;
    case 'badges':
      return `${reward.icon || '🏆'} ${reward.name}`;
    default:
      return reward.name;
  }
};
```

**What this means**: This function takes a reward object and formats it into a readable string for display.

### 7. **Color Management (constants/Colors.ts)**

```typescript
export const Colors = {
  light: {
    text: '#000',
    background: '#fff',
    tint: '#2f95dc',
    icon: '#687076',
  },
  dark: {
    text: '#fff',
    background: '#000',
    tint: '#fff',
    icon: '#9BA1A6',
  },
};
```

**What this means**: Defines colors for light and dark themes. The app automatically switches based on the user's phone settings.

## 🚀 How to Run the App

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npx expo start
   ```

3. **Run on your phone**:
   - Install Expo Go app on your phone
   - Scan the QR code that appears in the terminal

## 🔧 Key Technologies Used

- **React Native**: Framework for building mobile apps with JavaScript
- **Expo**: Platform that simplifies React Native development
- **TypeScript**: Adds type safety to JavaScript
- **React Native Gesture Handler**: Handles touch gestures
- **React Native Reanimated**: Provides smooth animations
- **Expo Haptics**: Provides vibration feedback

## 📱 How the App Works

1. **App starts** → Shows the main screen with quest cards
2. **User swipes a card** → Card animates off screen
3. **Swipe direction determines action**:
   - Left: Reject quest
   - Right: Accept quest
   - Up: Favorite quest
   - Down: Save for later
4. **Next card appears** → User can continue swiping
5. **When all cards are swiped** → App shows completion state

## 🎨 Customization Ideas

- **Add more quest categories**: Adventure, fitness, learning, etc.
- **Implement quest completion**: Track progress and show rewards
- **Add user profiles**: Save favorite quests and progress
- **Add social features**: Share quests with friends
- **Add location-based quests**: Quests that require being at specific places

## 🐛 Common Issues and Solutions

1. **Cards not swiping**: Make sure you're swiping on the top card only
2. **App crashes**: Check that all dependencies are installed
3. **Animations choppy**: Try on a physical device instead of simulator
4. **Gestures not working**: Ensure GestureHandlerRootView wraps the app

## 📚 Learning Resources

- [React Native Documentation](https://reactnative.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Expo Documentation](https://docs.expo.dev/)
- [React Native Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/)

This app demonstrates many fundamental concepts in modern mobile development. Take your time to understand each part, and don't hesitate to experiment with the code! 