# Context Agent Documentation

## Overview
The Context Agent is an intelligent assistant powered by **Nemotron-Nano-9B-v2** that provides context-aware responses and suggestions based on real-time data including weather information, user activity, and location.

## Features

### 🤖 AI-Powered Conversations
- **Model**: Nvidia Nemotron-Nano-9B-v2
- **Natural Language Processing**: Understands context and provides relevant responses
- **Conversation Memory**: Maintains context throughout the chat session

### 🌤️ Weather Integration
- **Real-time Weather Data**: Uses Google Geocoding API for location services
- **Weather-based Suggestions**: Provides activity recommendations based on current conditions
- **Location Awareness**: Automatically detects user location (with permission)

### 🎯 Smart Quest Suggestions
- **Context-aware Recommendations**: Considers weather, time, and user preferences
- **Actionable Suggestions**: Converts recommendations into specific quest ideas
- **Adaptive Content**: Changes suggestions based on environmental conditions

### 💬 Interactive Chat Interface
- **Modern UI**: Clean, intuitive chat interface with bubble messages
- **Quick Actions**: Pre-defined buttons for common queries
- **Action Buttons**: Interactive elements for weather checks and quest suggestions
- **Real-time Updates**: Live weather display in the chat header

## API Configuration

Set variables in `.env` (copy from `.env.example`). Expo embeds **public** prefixed variables at build time — never commit `.env`; rotate any keys that were ever pushed.

### Nemotron (quest generation — `services/questPlannerAgent.ts`)
- `EXPO_PUBLIC_NVIDIA_API_URL` — full chat completions URL, e.g. `https://integrate.api.nvidia.com/v1/chat/completions`
- `EXPO_PUBLIC_NVIDIA_API_KEY` — Bearer token (`nvapi-...`)
- `EXPO_PUBLIC_NVIDIA_MODEL_ID` — e.g. `nvidia/nvidia-nemotron-nano-9b-v2`

### Google Maps (geocoding + Places — `services/contextAgent.ts`, `services/weatherService.ts`)
- `EXPO_PUBLIC_GOOGLE_API_KEY`

### OpenWeatherMap (optional — simulated weather unless you wire the API)
- `EXPO_PUBLIC_OPENWEATHER_API_KEY`

## Usage

### Accessing the Context Agent
1. Open the main quest screen
2. Tap the chat bubble icon (💬) in the header
3. The Context Agent modal will open

### Available Commands
- **"What's the weather?"** - Get current weather information
- **"Suggest a quest"** - Get weather-based activity suggestions  
- **"What should I do today?"** - Get comprehensive recommendations
- **"Weather-based activities"** - Get activities suited to current conditions

### Quick Actions
The interface provides quick action buttons for:
- Weather checks
- Quest suggestions
- Daily activity recommendations
- Weather-based activities

## Technical Implementation

### Core Services

#### ContextAgent Service (`services/contextAgent.ts`)
- Manages conversation state and context data
- Integrates with Nemotron AI model
- Handles weather data and user activity tracking
- Provides intelligent response generation

#### WeatherService (`services/weatherService.ts`)
- Fetches location data using Google Geocoding API
- Provides weather recommendations
- Handles location permissions and error cases
- Simulates weather data (can be replaced with real weather API)

#### ContextAgentChat Component (`components/ContextAgentChat.tsx`)
- React Native chat interface
- Message handling and display
- Action button integration
- Real-time weather display

### Data Structures

#### Weather Data
```typescript
interface WeatherCondition {
  location: string;
  temperature: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  icon: string;
  feelsLike: number;
  pressure: number;
}
```

#### Agent Response
```typescript
interface AgentResponse {
  message: string;
  suggestions?: string[];
  actions?: AgentAction[];
  confidence: number;
}
```

#### Context Data
```typescript
interface ContextData {
  weather?: WeatherData;
  location?: {
    latitude: number;
    longitude: number;
    city?: string;
  };
  time: Date;
  userPreferences?: any;
  recentActivity?: string[];
}
```

## Permissions Required

### Location Permission
```typescript
import * as Location from 'expo-location';

const { status } = await Location.requestForegroundPermissionsAsync();
```

The app requests location permission to:
- Get current coordinates for weather data
- Provide location-specific recommendations
- Enhance context awareness

## Weather Recommendations

The system provides intelligent recommendations based on:

### Temperature Conditions
- **Hot (>30°C)**: Indoor activities, hydration reminders
- **Cold (<5°C)**: Warm indoor activities, layered clothing
- **Comfortable (15-25°C)**: Outdoor activities encouraged

### Weather Conditions
- **Sunny/Clear**: Outdoor adventures, sunscreen reminders
- **Rainy**: Indoor activities, umbrella reminders
- **Cloudy**: Flexible indoor/outdoor activities

### Additional Factors
- **High Humidity**: Stay cool recommendations
- **Windy Conditions**: Secure items, adjusted activities
- **Time of Day**: Context-appropriate suggestions

## Example Interactions

### Weather Query
**User**: "What's the weather like?"

**Agent**: "🌤️ It's currently 22°C and partly cloudy in New York. Perfect weather for outdoor activities! The humidity is 65% with light winds at 8 km/h."

### Quest Suggestion
**User**: "Suggest a quest for today"

**Agent**: "Based on the pleasant 22°C partly cloudy weather, here are some great quest ideas:
1. Take a 30-minute nature walk in the park
2. Have an outdoor picnic lunch
3. Go for a scenic bike ride
4. Take photos of the beautiful weather"

### Context-Aware Response
**User**: "I'm bored, what should I do?"

**Agent**: "Looking at your current situation - it's a lovely partly cloudy day at 22°C in New York, perfect for being active! Since it's mid-afternoon, I'd suggest:
- A refreshing walk in Central Park
- Visiting an outdoor café
- Meeting friends for activities in the nice weather
- Starting that photography quest you mentioned earlier"

## Error Handling

### Network Errors
- Graceful fallback responses when APIs are unavailable
- Cached weather data for offline scenarios
- User-friendly error messages

### Permission Errors
- Clear instructions for location permission
- Fallback to manual location entry
- Respect user privacy preferences

### API Failures
- Retry mechanisms for transient failures
- Fallback to simulated data when necessary
- Confidence scoring for response quality

## Future Enhancements

### Planned Features
- **Calendar Integration**: Consider scheduled events in recommendations
- **Health Data**: Integrate fitness tracking for activity suggestions
- **Social Features**: Collaborate with friends on context-aware quests
- **Learning System**: Improve suggestions based on user feedback
- **Voice Interface**: Add speech-to-text and text-to-speech capabilities

### API Improvements
- **Real Weather API**: Replace simulation with live weather data
- **Multiple Data Sources**: Aggregate data from various APIs
- **Offline Capabilities**: Enhanced offline functionality
- **Performance Optimization**: Reduce API calls and improve response times

## Troubleshooting

### Common Issues

#### "Context agent not responding"
- Check internet connection
- Verify API keys are valid
- Restart the app if needed

#### "Weather data unavailable"
- Enable location permissions
- Check GPS/location services
- Verify Google API key

#### "Location permission denied"
- Go to device Settings > Privacy > Location Services
- Enable location for the Quest App
- Restart the app

### Debug Mode
Enable debug logging to troubleshoot issues:
```typescript
console.log('Context data:', contextAgent.getContext());
```

## Security & Privacy

### Data Protection
- Location data is not stored permanently
- Weather data is cached temporarily
- No personal information sent to external APIs
- All API calls use HTTPS encryption

### Privacy Features
- Location permission is optional
- User can clear context data anytime
- No conversation history stored on servers
- Local-first approach for sensitive data

---

*The Context Agent enhances your quest experience by providing intelligent, context-aware assistance powered by cutting-edge AI technology.* 🚀