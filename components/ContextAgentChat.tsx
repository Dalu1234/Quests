/**
 * Context Agent Chat Component
 * Provides an intelligent chat interface with weather integration
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../constants/Colors';
import { contextAgent, WeatherData } from '../services/contextAgent';

interface AgentAction {
  type: string;
  label: string;
}

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  actions?: AgentAction[];
  weather?: WeatherData;
}

interface ContextAgentChatProps {
  onClose: () => void;
  initialMessage?: string;
}

export default function ContextAgentChat({ onClose, initialMessage }: ContextAgentChatProps) {
  const colors = Colors;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Initialize with welcome message
    const welcomeMessage: ChatMessage = {
      id: 'welcome',
      text: '👋 Hi! I\'m your context-aware assistant. I can help with weather information, quest suggestions, and more. What would you like to know?',
      isUser: false,
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);

    // Load weather data on startup
    loadWeatherData();

    // Send initial message if provided
    if (initialMessage) {
      handleSendMessage(initialMessage);
    }
  }, [initialMessage]);

  const loadWeatherData = async () => {
    try {
      const weather = await contextAgent.getWeatherData();
      setWeatherData(weather);
    } catch (error) {
      console.error('Failed to load weather:', error);
    }
  };

  const handleSendMessage = async (text?: string) => {
    const messageText = text || inputText.trim();
    if (!messageText || isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      text: messageText,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Get AI response
      const response: AgentResponse = await contextAgent.generateContextualResponse(messageText);
      
      // Add AI response message
      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        text: response.message,
        isUser: false,
        timestamp: new Date(),
        actions: response.actions,
        weather: weatherData || undefined
      };

      setMessages(prev => [...prev, aiMessage]);
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);

    } catch (error) {
      console.error('Failed to get AI response:', error);
      
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        text: 'Sorry, I\'m having trouble connecting right now. Please try again.',
        isUser: false,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActionPress = async (action: AgentAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (action.type) {
      case 'weather_check':
        await loadWeatherData();
        if (weatherData) {
          const weatherMessage: ChatMessage = {
            id: `weather-${Date.now()}`,
            text: `🌤️ Current weather in ${weatherData.location}:\n${weatherData.temperature}°C, ${weatherData.condition}\nHumidity: ${weatherData.humidity}%, Wind: ${weatherData.windSpeed} km/h`,
            isUser: false,
            timestamp: new Date(),
            weather: weatherData
          };
          setMessages(prev => [...prev, weatherMessage]);
        }
        break;

      case 'quest_suggestion':
        const suggestions = await contextAgent.getWeatherBasedSuggestions();
        if (suggestions.length > 0) {
          const suggestionMessage: ChatMessage = {
            id: `suggestions-${Date.now()}`,
            text: `🎯 Based on current conditions, here are some quest suggestions:\n\n${suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, suggestionMessage]);
        }
        break;

      default:
        Alert.alert('Feature Coming Soon', `The ${action.type} feature is not implemented yet.`);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <View style={[
      styles.messageContainer,
      item.isUser ? styles.userMessage : styles.aiMessage
    ]}>
      <View style={[
        styles.messageBubble,
        {
          backgroundColor: item.isUser ? colors.tint : colors.card,
          alignSelf: item.isUser ? 'flex-end' : 'flex-start'
        }
      ]}>
        <Text style={[
          styles.messageText,
          { color: item.isUser ? 'white' : colors.text }
        ]}>
          {item.text}
        </Text>
        
        {item.weather && !item.isUser && (
          <View style={[styles.weatherCard, { backgroundColor: colors.cardElevated }]}>
            <Text style={[styles.weatherText, { color: colors.text }]}>
              🌡️ {item.weather.temperature}°C • {item.weather.condition}
            </Text>
          </View>
        )}

        {item.actions && item.actions.length > 0 && (
          <View style={styles.actionsContainer}>
            {item.actions.map((action, index) => (
              <TouchableOpacity
                key={`${item.id}-action-${index}`}
                style={[styles.actionButton, { backgroundColor: colors.tertiary }]}
                onPress={() => handleActionPress(action)}
              >
                <Text style={styles.actionButtonText}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        <Text style={[
          styles.timestamp,
          { color: item.isUser ? 'rgba(255,255,255,0.7)' : colors.textMuted }
        ]}>
          {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );

  const quickActions = [
    { text: 'What\'s the weather?', icon: '🌤️' },
    { text: 'Suggest a quest', icon: '🎯' },
    { text: 'What should I do today?', icon: '📅' },
    { text: 'Weather-based activities', icon: '🌦️' }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.agentIcon, { backgroundColor: colors.tint }]}>
            <Text style={styles.agentIconText}>🤖</Text>
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Context Agent</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Powered by Nemotron-Nano-9B-v2
            </Text>
          </View>
        </View>
        
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Weather Bar */}
      {weatherData && (
        <View style={[styles.weatherBar, { backgroundColor: colors.cardElevated }]}>
          <Text style={[styles.weatherBarText, { color: colors.text }]}>
            📍 {weatherData.location} • {weatherData.temperature}°C • {weatherData.condition}
          </Text>
        </View>
      )}

      <KeyboardAvoidingView 
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        />

        {/* Quick Actions */}
        {messages.length <= 1 && (
          <View style={styles.quickActionsContainer}>
            <Text style={[styles.quickActionsTitle, { color: colors.textSecondary }]}>
              Quick actions:
            </Text>
            <View style={styles.quickActions}>
              {quickActions.map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.quickActionButton, { backgroundColor: colors.card }]}
                  onPress={() => handleSendMessage(action.text)}
                >
                  <Text style={styles.quickActionIcon}>{action.icon}</Text>
                  <Text style={[styles.quickActionText, { color: colors.text }]}>
                    {action.text}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Input Area */}
        <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
          <TextInput
            style={[styles.textInput, { 
              backgroundColor: colors.cardElevated,
              color: colors.text
            }]}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ask me anything..."
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
            onSubmitEditing={() => handleSendMessage()}
          />
          
          <TouchableOpacity
            style={[
              styles.sendButton,
              { 
                backgroundColor: inputText.trim() ? colors.tint : colors.border,
                opacity: isLoading ? 0.5 : 1
              }
            ]}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="send" size={20} color="white" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  agentIconText: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: 12,
    opacity: 0.8,
  },
  closeButton: {
    padding: 8,
  },
  weatherBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  weatherBarText: {
    fontSize: 14,
    textAlign: 'center',
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  aiMessage: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  weatherCard: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
  },
  weatherText: {
    fontSize: 14,
    textAlign: 'center',
  },
  actionsContainer: {
    marginTop: 8,
    gap: 6,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
  quickActionsContainer: {
    padding: 16,
  },
  quickActionsTitle: {
    fontSize: 14,
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  quickActionIcon: {
    marginRight: 6,
    fontSize: 16,
  },
  quickActionText: {
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  textInput: {
    flex: 1,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    fontSize: 16,
    marginRight: 12,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});