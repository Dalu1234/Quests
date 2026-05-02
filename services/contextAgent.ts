/**
 * Context Agent Service
 * Background service that provides weather and contextual information to enhance quest generation
 * Integrates with various APIs including Google Weather to inform quest planner decisions
 */

import * as Location from 'expo-location';
import { WeatherCondition, WeatherService } from './weatherService';

export interface WeatherData extends WeatherCondition {}

export interface ContextData {
  weather?: WeatherData;
  location?: {
    latitude: number;
    longitude: number;
    city?: string;
    nearbyPOIs?: Array<{
      name: string;
      type: string;
      distance?: number;
    }>;
  };
  time: Date;
  userPreferences?: {
    preferredActivities?: string[];
    avoidedActivities?: string[];
    indoorOutdoorPreference?: 'indoor' | 'outdoor' | 'mixed';
    temperaturePreference?: 'cold' | 'mild' | 'warm' | 'hot';
    timePreference?: 'morning' | 'afternoon' | 'evening' | 'night';
  };
  recentActivity?: string[];
}

export interface QuestContext {
  weatherSuitable: boolean;
  suggestedCategories: string[];
  difficultyModifier: 'easier' | 'normal' | 'harder';
  timeRecommendation: string;
  weatherInsight: string;
  userPreferenceMatch: 'high' | 'medium' | 'low';
  nearbyPOIs?: Array<{
    name: string;
    type: string;
    distance?: number;
  }>;
  locationContext?: string;
}

export class ContextAgent {
  private static instance: ContextAgent;
  private contextData: ContextData = {
    time: new Date(),
    recentActivity: [],
    userPreferences: {
      indoorOutdoorPreference: 'mixed',
      temperaturePreference: 'mild',
      timePreference: 'afternoon'
    }
  };
  private lastWeatherFetch: Date | null = null;
  private readonly WEATHER_CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

  static getInstance(): ContextAgent {
    if (!ContextAgent.instance) {
      ContextAgent.instance = new ContextAgent();
    }
    return ContextAgent.instance;
  }

  /**
   * Reverse geocode coordinates to get city name
   */
  private async reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    const googleKey = process.env.EXPO_PUBLIC_GOOGLE_API_KEY?.trim();
    if (!googleKey) {
      console.warn('Context Agent: EXPO_PUBLIC_GOOGLE_API_KEY is not set — skipping reverse geocode');
      return null;
    }
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${googleKey}`
      );
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        // Find the locality (city) component
        const result = data.results[0];
        const cityComponent = result.address_components?.find((component: any) => 
          component.types.includes('locality') || component.types.includes('administrative_area_level_2')
        );
        return cityComponent?.long_name || result.formatted_address.split(',')[0];
      }
      return null;
    } catch (error) {
      console.error('Context Agent: Reverse geocoding failed:', error);
      return null;
    }
  }

  /**
   * Find nearby points of interest
   */
  private async nearbyPOIs(latitude: number, longitude: number, query: string): Promise<Array<{name: string; type: string; distance?: number}>> {
    const googleKey = process.env.EXPO_PUBLIC_GOOGLE_API_KEY?.trim();
    if (!googleKey) {
      console.warn('Context Agent: EXPO_PUBLIC_GOOGLE_API_KEY is not set — skipping Places search');
      return [];
    }
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=2000&keyword=${encodeURIComponent(query)}&key=${googleKey}`
      );
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        return data.results.slice(0, 5).map((place: any) => ({
          name: place.name,
          type: place.types?.[0] || 'location',
          distance: place.geometry?.location ? this.calculateDistance(
            latitude, longitude,
            place.geometry.location.lat, place.geometry.location.lng
          ) : undefined
        }));
      }
      return [];
    } catch (error) {
      console.error('Context Agent: POI search failed:', error);
      return [];
    }
  }

  /**
   * Calculate distance between two coordinates in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Get current weather data using Weather Service with caching
   */
  async getWeatherData(location?: { latitude: number; longitude: number }): Promise<WeatherData | null> {
    try {
      // Check if we have recent weather data
      if (this.contextData.weather && this.lastWeatherFetch) {
        const timeSinceLastFetch = new Date().getTime() - this.lastWeatherFetch.getTime();
        if (timeSinceLastFetch < this.WEATHER_CACHE_DURATION) {
          console.log('Context Agent: Using cached weather data');
          return this.contextData.weather;
        }
      }

      let coords = location;
      
      // Get user location if not provided
      if (!coords) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Context Agent: Location permission not granted');
          return null;
        }

        const userLocation = await Location.getCurrentPositionAsync({});
        coords = {
          latitude: userLocation.coords.latitude,
          longitude: userLocation.coords.longitude
        };
      }

      // Use the weather service to get weather data
      const weatherData = await WeatherService.getWeatherForLocation(coords.latitude, coords.longitude);

      // Get enhanced location data
      const { latitude, longitude } = coords;
      const city = await this.reverseGeocode(latitude, longitude);
      const pois = await this.nearbyPOIs(latitude, longitude, "library OR student center OR museum OR park OR gym OR cafe");

      this.contextData.weather = weatherData;
      this.contextData.location = { 
        ...coords, 
        city: city || weatherData.location,
        nearbyPOIs: pois 
      };
      this.lastWeatherFetch = new Date();
      
      console.log('Context Agent: Fresh weather data fetched for', city || weatherData.location);
      console.log('Context Agent: Found', pois.length, 'nearby POIs');
      return weatherData;
    } catch (error) {
      console.error('Context Agent: Failed to get weather data:', error);
      return null;
    }
  }

  /**
   * Update context data with user activity and preferences
   */
  updateContext(activity: string, preferences?: any) {
    this.contextData.time = new Date();
    this.contextData.recentActivity = this.contextData.recentActivity || [];
    this.contextData.recentActivity.unshift(activity);
    
    // Keep only last 10 activities
    if (this.contextData.recentActivity.length > 10) {
      this.contextData.recentActivity = this.contextData.recentActivity.slice(0, 10);
    }

    if (preferences) {
      this.contextData.userPreferences = { ...this.contextData.userPreferences, ...preferences };
    }
  }

  /**
   * Generate quest context for the quest planner
   * This analyzes current conditions and provides guidance for quest generation
   */
  async generateQuestContext(): Promise<QuestContext> {
    console.log('Context Agent: Generating quest context...');
    
    // Ensure we have fresh weather data
    await this.getWeatherData();
    
    const weather = this.contextData.weather;
    const currentHour = new Date().getHours();
    const preferences = this.contextData.userPreferences;
    
    let weatherSuitable = true;
    let suggestedCategories: string[] = [];
    let difficultyModifier: 'easier' | 'normal' | 'harder' = 'normal';
    let timeRecommendation = '';
    let weatherInsight = '';
    let userPreferenceMatch: 'high' | 'medium' | 'low' = 'medium';

    // Analyze weather conditions
    if (weather) {
      const temp = weather.temperature;
      const condition = weather.condition.toLowerCase();
      
      console.log(`Context Agent: Analyzing weather - ${temp}°C, ${condition} in ${weather.location}`);
      
      // Temperature analysis
      if (temp < 0) {
        weatherSuitable = false;
        suggestedCategories = ['creative', 'learning', 'mindfulness'];
        weatherInsight = `Very cold weather (${temp}°C) - indoor activities strongly recommended`;
        difficultyModifier = 'easier'; // Cold can be demotivating
      } else if (temp < 10) {
        if (preferences?.temperaturePreference === 'cold') {
          weatherSuitable = true;
          suggestedCategories = ['fitness', 'adventure', 'challenge'];
          weatherInsight = `Cool weather (${temp}°C) - great for energetic activities if you enjoy cold weather`;
        } else {
          weatherSuitable = false;
          suggestedCategories = ['creative', 'learning', 'social'];
          weatherInsight = `Cool weather (${temp}°C) - consider warm indoor activities`;
          difficultyModifier = 'easier';
        }
      } else if (temp > 35) {
        weatherSuitable = false;
        suggestedCategories = ['creative', 'learning', 'mindfulness'];
        weatherInsight = `Very hot weather (${temp}°C) - stay cool with indoor activities`;
        difficultyModifier = 'easier';
      } else if (temp > 28) {
        if (preferences?.temperaturePreference === 'hot') {
          weatherSuitable = true;
          suggestedCategories = ['fitness', 'adventure', 'social'];
          weatherInsight = `Warm weather (${temp}°C) - perfect for outdoor activities if you enjoy heat`;
        } else {
          suggestedCategories = ['creative', 'social', 'learning'];
          weatherInsight = `Warm weather (${temp}°C) - consider air-conditioned venues or early/late activities`;
        }
      } else {
        // Pleasant temperature (10-28°C)
        weatherSuitable = true;
        suggestedCategories = ['adventure', 'fitness', 'social', 'exploration'];
        weatherInsight = `Pleasant weather (${temp}°C) - ideal for any outdoor activities`;
        difficultyModifier = 'normal';
      }

      // Weather condition analysis
      if (condition.includes('rain') || condition.includes('storm')) {
        weatherSuitable = false;
        suggestedCategories = ['creative', 'learning', 'mindfulness', 'social'];
        weatherInsight += condition.includes('rain') ? '. Rainy conditions - perfect for cozy indoor activities' : '. Stormy weather - stay safe indoors';
        difficultyModifier = 'easier';
      } else if (condition.includes('snow')) {
        if (preferences?.temperaturePreference === 'cold') {
          suggestedCategories = ['adventure', 'fitness', 'creative'];
          weatherInsight += '. Snowy conditions - great for winter activities if you enjoy cold weather';
        } else {
          weatherSuitable = false;
          suggestedCategories = ['creative', 'learning', 'mindfulness'];
          weatherInsight += '. Snowy conditions - cozy indoor time recommended';
        }
      } else if (condition.includes('sunny') || condition.includes('clear')) {
        weatherSuitable = true;
        suggestedCategories = ['adventure', 'fitness', 'social', 'exploration'];
        weatherInsight += '. Beautiful clear weather - perfect for outdoor adventures';
        difficultyModifier = 'normal';
      }
    } else {
      weatherInsight = 'Weather data unavailable - consider user preferences for indoor/outdoor activities';
    }

    // Time-based recommendations
    if (currentHour < 6) {
      timeRecommendation = 'Early morning - gentle, quiet activities recommended';
      suggestedCategories = ['mindfulness', 'creative', 'learning'];
      difficultyModifier = 'easier';
    } else if (currentHour < 12) {
      timeRecommendation = 'Morning - great time for energetic activities';
      if (!suggestedCategories.includes('fitness')) suggestedCategories.push('fitness');
    } else if (currentHour < 17) {
      timeRecommendation = 'Afternoon - peak activity time';
      difficultyModifier = 'normal';
    } else if (currentHour < 21) {
      timeRecommendation = 'Evening - social and relaxed activities work well';
      if (!suggestedCategories.includes('social')) suggestedCategories.push('social');
    } else {
      timeRecommendation = 'Late evening - wind-down activities recommended';
      suggestedCategories = ['mindfulness', 'creative', 'learning'];
      difficultyModifier = 'easier';
    }

    // Analyze user preference match
    if (preferences?.indoorOutdoorPreference) {
      if (preferences.indoorOutdoorPreference === 'outdoor' && weatherSuitable) {
        userPreferenceMatch = 'high';
      } else if (preferences.indoorOutdoorPreference === 'indoor' && !weatherSuitable) {
        userPreferenceMatch = 'high';
      } else if (preferences.indoorOutdoorPreference === 'mixed') {
        userPreferenceMatch = 'medium';
      } else {
        userPreferenceMatch = 'low';
      }
    }

    // Filter duplicate categories and ensure variety
    suggestedCategories = [...new Set(suggestedCategories)];
    if (suggestedCategories.length === 0) {
      suggestedCategories = ['creative', 'learning', 'mindfulness'];
    }

    // Include location context and POIs
    const locationContext = this.contextData.location?.city ? 
      `Located in ${this.contextData.location.city}` : 
      'Location data unavailable';

    const questContext = {
      weatherSuitable,
      suggestedCategories,
      difficultyModifier,
      timeRecommendation,
      weatherInsight,
      userPreferenceMatch,
      nearbyPOIs: this.contextData.location?.nearbyPOIs || [],
      locationContext
    };

    console.log('Context Agent: Generated quest context:', questContext);
    return questContext;
  }

  /**
   * Get current context data
   */
  getContext(): ContextData {
    return { ...this.contextData };
  }

  /**
   * Clear context data
   */
  clearContext() {
    this.contextData = {
      time: new Date(),
      recentActivity: [],
      userPreferences: {
        indoorOutdoorPreference: 'mixed',
        temperaturePreference: 'mild',
        timePreference: 'afternoon'
      }
    };
  }

  /**
   * Set user preferences to customize quest context generation
   */
  setUserPreferences(preferences: ContextData['userPreferences']) {
    this.contextData.userPreferences = { ...this.contextData.userPreferences, ...preferences };
    console.log('Context Agent: Updated user preferences:', this.contextData.userPreferences);
  }
}

export const contextAgent = ContextAgent.getInstance();