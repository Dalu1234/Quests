/**
 * Weather Service
 * Handles weather data fetching using Google APIs and OpenWeatherMap
 */

const GOOGLE_API_KEY = 'AIzaSyCyWu7HDmYoVrxFAUCUfyJClMks33E6zBI';
const OPENWEATHER_API_KEY = 'demo';

export interface WeatherCondition {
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

export class WeatherService {
  
  /**
   * Get location name from coordinates using Google Geocoding API
   */
  static async getLocationName(latitude: number, longitude: number): Promise<string> {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        const addressComponents = data.results[0].address_components;
        
        // Try to find city name
        const city = addressComponents.find((component: any) => 
          component.types.includes('locality')
        );
        
        if (city) {
          return city.long_name;
        }
        
        // Fallback to administrative area
        const adminArea = addressComponents.find((component: any) => 
          component.types.includes('administrative_area_level_1')
        );
        
        if (adminArea) {
          return adminArea.long_name;
        }
        
        // Final fallback to formatted address
        return data.results[0].formatted_address.split(',')[0];
      }
      
      return 'Unknown Location';
    } catch (error) {
      console.error('Failed to get location name:', error);
      return 'Unknown Location';
    }
  }
  
  /**
   * Get weather data for coordinates
   * Note: This uses a demo API key. In production, you'd need a real OpenWeatherMap API key
   */
  static async getWeatherForLocation(latitude: number, longitude: number): Promise<WeatherCondition> {
    try {
      // Get location name
      const locationName = await this.getLocationName(latitude, longitude);
      
      // For demo purposes, we'll simulate weather data
      // In production, use a real weather API like OpenWeatherMap:
      // const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${OPENWEATHER_API_KEY}&units=metric`;
      
      const conditions = ['Clear', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Sunny'];
      const icons = ['☀️', '⛅', '☁️', '🌧️', '🌞'];
      const randomIndex = Math.floor(Math.random() * conditions.length);
      
      const temperature = Math.round(10 + Math.random() * 25); // 10-35°C
      const condition = conditions[randomIndex];
      const icon = icons[randomIndex];
      
      return {
        location: locationName,
        temperature,
        condition,
        description: `${condition} conditions`,
        humidity: Math.round(30 + Math.random() * 50), // 30-80%
        windSpeed: Math.round(Math.random() * 20), // 0-20 km/h
        icon,
        feelsLike: temperature + Math.round((Math.random() - 0.5) * 6), // ±3°C
        pressure: Math.round(1000 + Math.random() * 50), // 1000-1050 hPa
      };
      
    } catch (error) {
      console.error('Failed to get weather data:', error);
      
      // Return fallback weather data
      return {
        location: 'Unknown Location',
        temperature: 20,
        condition: 'Unknown',
        description: 'Weather data unavailable',
        humidity: 50,
        windSpeed: 5,
        icon: '🌡️',
        feelsLike: 20,
        pressure: 1013,
      };
    }
  }
  
  /**
   * Get weather recommendations based on conditions
   */
  static getWeatherRecommendations(weather: WeatherCondition): string[] {
    const recommendations: string[] = [];
    
    // Temperature-based recommendations
    if (weather.temperature > 30) {
      recommendations.push('Stay hydrated and find shade');
      recommendations.push('Indoor activities recommended');
      recommendations.push('Avoid strenuous outdoor exercise');
    } else if (weather.temperature < 5) {
      recommendations.push('Dress warmly in layers');
      recommendations.push('Hot drinks and indoor activities');
      recommendations.push('Check heating systems');
    } else if (weather.temperature >= 15 && weather.temperature <= 25) {
      recommendations.push('Perfect weather for outdoor activities');
      recommendations.push('Great time for walks or cycling');
    }
    
    // Condition-based recommendations
    if (weather.condition.toLowerCase().includes('rain')) {
      recommendations.push('Bring an umbrella');
      recommendations.push('Indoor activities recommended');
      recommendations.push('Check for waterproof clothing');
    } else if (weather.condition.toLowerCase().includes('sunny') || weather.condition.toLowerCase().includes('clear')) {
      recommendations.push('Don\'t forget sunscreen');
      recommendations.push('Great day for outdoor adventures');
      recommendations.push('Stay hydrated in the sun');
    } else if (weather.condition.toLowerCase().includes('cloud')) {
      recommendations.push('Good day for outdoor activities');
      recommendations.push('No need for sunscreen');
    }
    
    // Wind-based recommendations
    if (weather.windSpeed > 15) {
      recommendations.push('Windy conditions - secure loose items');
    }
    
    // Humidity-based recommendations
    if (weather.humidity > 80) {
      recommendations.push('High humidity - stay cool');
    }
    
    return recommendations;
  }
}