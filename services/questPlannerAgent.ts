// Quest Planner Agent using NVIDIA Nemotron Nano
// This AI agent generates personalized quests based on user situations and goals

import axios from 'axios';
import { Quest, QuestCategory, QuestDifficulty } from '../types/Quest';
import { contextAgent, QuestContext } from './contextAgent';

const NVIDIA_CHAT_URL = process.env.EXPO_PUBLIC_NVIDIA_API_URL?.trim();
const NVIDIA_API_KEY = process.env.EXPO_PUBLIC_NVIDIA_API_KEY?.trim();
const NVIDIA_MODEL =
  process.env.EXPO_PUBLIC_NVIDIA_MODEL_ID?.trim() ??
  'nvidia/nvidia-nemotron-nano-9b-v2';

interface UserSituation {
  goal: string;           // e.g., "walk more", "learn guitar", "be more social"
  currentLevel: string;   // e.g., "beginner", "intermediate", "advanced"
  timeAvailable: string;  // e.g., "30 minutes daily", "weekends only"
  preferences?: string;   // e.g., "outdoors", "indoor activities", "with friends"
  constraints?: string;   // e.g., "limited budget", "busy schedule", "physical limitations"
}

interface GeneratedQuestData {
  title: string;
  description: string;
  category: QuestCategory;
  difficulty: QuestDifficulty;
  maxProgress: number;
  timeLimit?: number;
  rewards: Array<{
    type: 'experience' | 'coins' | 'badges' | 'items';
    amount: number;
    name: string;
    icon?: string;
  }>;
  tags: string[];
}

class QuestPlannerAgent {
  private async callNvidiaAPI(prompt: string): Promise<string> {
    if (!NVIDIA_CHAT_URL || !NVIDIA_API_KEY) {
      console.error(
        'Missing NVIDIA config: set EXPO_PUBLIC_NVIDIA_API_URL and EXPO_PUBLIC_NVIDIA_API_KEY in .env'
      );
      throw new Error('NVIDIA API is not configured (check .env)');
    }

    try {
      const response = await axios.post(
        NVIDIA_CHAT_URL,
        {
          model: NVIDIA_MODEL,
          messages: [
            {
              role: "system",
              content: "Generate quest JSON only. No explanations. Make it achievable, fun, and appropriate for user's time/level. Valid categories: adventure, fitness, creative, learning, social, mindfulness, productivity, challenge. Valid difficulties: beginner, easy, medium, hard, expert, legendary. Respond ONLY with valid JSON."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 1500
        },
        {
          headers: {
            'Authorization': `Bearer ${NVIDIA_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Full API Response:', JSON.stringify(response.data, null, 2));
      
      if (!response.data || !response.data.choices || response.data.choices.length === 0) {
        console.error('Invalid API response structure:', response.data);
        throw new Error('Invalid response structure from AI API');
      }
      
      const message = response.data.choices[0].message;
      let content = message?.content;
      
      // If content is null but reasoning_content exists, try to extract JSON from reasoning
      if (!content && message?.reasoning_content) {
        console.log('Content is null, checking reasoning_content for JSON...');
        content = message.reasoning_content;
      }
      
      if (!content) {
        console.error('No content in AI response:', response.data.choices[0]);
        throw new Error('No content received from AI API');
      }
      
      return content;
    } catch (error: any) {
      console.error('NVIDIA API Error:', error);
      if (error.response) {
        console.error('API Response Status:', error.response.status);
        console.error('API Response Data:', error.response.data);
      }
      throw new Error('Failed to generate quest using AI');
    }
  }

  private createPrompt(situation: UserSituation, questContext?: QuestContext): string {
    let prompt = `Generate a personalized quest for a user with the following situation:

Goal: ${situation.goal}
Current Level: ${situation.currentLevel}
Time Available: ${situation.timeAvailable}
${situation.preferences ? `Preferences: ${situation.preferences}` : ''}
${situation.constraints ? `Constraints: ${situation.constraints}` : ''}`;

    // Add context-aware information if available
    if (questContext) {
      prompt += `

CONTEXT INFORMATION (Important - consider this when creating the quest):
- Weather Insight: ${questContext.weatherInsight}
- Time Recommendation: ${questContext.timeRecommendation}
- Suggested Categories: ${questContext.suggestedCategories.join(', ')}
- Weather Suitable for Outdoor Activities: ${questContext.weatherSuitable ? 'Yes' : 'No'}
- Recommended Difficulty Adjustment: Make quest ${questContext.difficultyModifier} than usual
- User Preference Match: ${questContext.userPreferenceMatch}`;
    }

    prompt += `

Create a quest that helps them progress toward their goal. The quest should be:
- Achievable within their time constraints
- Appropriate for their current level and current conditions
- Engaging and motivating
- Broken down into measurable steps
${questContext ? `- Consider the weather and time context provided above
- If weather is not suitable for outdoor activities, suggest indoor alternatives
- Adjust difficulty based on the recommended modifier` : ''}

Respond with ONLY a JSON object in this exact format:
{
  "title": "Quest Title (3-6 words)",
  "description": "Detailed description of what the user needs to do",
  "category": "adventure|collection|exploration|social|creative|challenge|daily|weekly|special",
  "difficulty": "beginner|easy|medium|hard|expert|legendary",
  "maxProgress": number (how many steps/units to complete),
  "timeLimit": number (hours, optional),
  "rewards": [
    {
      "type": "experience|coins|badges|items",
      "amount": number,
      "name": "Reward Name",
      "icon": "emoji (optional)"
    }
  ],
  "tags": ["tag1", "tag2", "tag3"]
}`;

    return prompt;
  }

  private parseAIResponse(response: string): GeneratedQuestData {
    try {
      // Check if response is null or undefined
      if (!response) {
        throw new Error('AI response is null or undefined');
      }
      
      // Clean the response to extract just the JSON
      const cleanResponse = response.trim();
      let jsonStr = cleanResponse;
      
      // If response contains code blocks, extract JSON
      if (cleanResponse.includes('```json')) {
        const jsonMatch = cleanResponse.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          jsonStr = jsonMatch[1];
        }
      } else if (cleanResponse.includes('```')) {
        const jsonMatch = cleanResponse.match(/```\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          jsonStr = jsonMatch[1];
        }
      } else {
        // Try to extract JSON from reasoning text if it contains a JSON object
        const jsonObjectMatch = cleanResponse.match(/\{[\s\S]*\}/);
        if (jsonObjectMatch) {
          // Find the largest valid JSON object
          let potentialJson = jsonObjectMatch[0];
          
          // Try to fix incomplete JSON by adding missing closing braces
          let braceCount = 0;
          let validJson = '';
          for (let i = 0; i < potentialJson.length; i++) {
            const char = potentialJson[i];
            validJson += char;
            if (char === '{') braceCount++;
            if (char === '}') braceCount--;
          }
          
          // Add missing closing braces if needed
          while (braceCount > 0) {
            validJson += '}';
            braceCount--;
          }
          
          try {
            JSON.parse(validJson);
            jsonStr = validJson;
          } catch {
            // If still fails, try the original
            jsonStr = potentialJson;
          }
        }
      }

      const parsed = JSON.parse(jsonStr);
      
      // Validate required fields
      if (!parsed.title || !parsed.description || !parsed.category || !parsed.difficulty) {
        throw new Error('Missing required fields in AI response');
      }

      return parsed;
    } catch (error) {
      console.error('Error parsing AI response:', error);
      console.error('Raw response:', response);
      
      // Try to create a quest from partial response data
      const titleMatch = response.match(/"title":\s*"([^"]+)"/);
      const descMatch = response.match(/"description":\s*"([^"]+)"/);
      
      if (titleMatch && descMatch) {
        console.log('Creating fallback quest from partial response...');
        return {
          title: titleMatch[1],
          description: descMatch[1],
          category: 'challenge',
          difficulty: 'easy',
          maxProgress: 3,
          timeLimit: 1,
          rewards: [
            { type: 'experience', amount: 50, name: 'Completion XP' },
            { type: 'badges', amount: 1, name: 'Achiever', icon: '🏆' }
          ],
          tags: ['challenge', 'partial-recovery']
        };
      }
      
      // Fallback quest if parsing fails completely
      return this.getFallbackQuest();
    }
  }

  private getFallbackQuest(): GeneratedQuestData {
    return {
      title: "Daily Step Challenge",
      description: "Take 1000 more steps than your usual daily average. Track your progress and celebrate small wins!",
      category: "challenge",
      difficulty: "easy",
      maxProgress: 1000,
      timeLimit: 24,
      rewards: [
        {
          type: "experience",
          amount: 100,
          name: "Walking XP"
        },
        {
          type: "badges",
          amount: 1,
          name: "Step Starter",
          icon: "👣"
        }
      ],
      tags: ["fitness", "daily", "walking", "health"]
    };
  }

  private generateUniqueId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  public async generateQuest(situation: UserSituation): Promise<Quest> {
    try {
      console.log('Generating context-aware quest for situation:', situation);
      
      // Get context from the context agent
      const questContext = await contextAgent.generateQuestContext();
      console.log('Using quest context:', questContext);
      
      const prompt = this.createPrompt(situation, questContext);
      const aiResponse = await this.callNvidiaAPI(prompt);
      
      console.log('AI Response:', aiResponse);
      
      const questData = this.parseAIResponse(aiResponse);
      
      // Apply context-based adjustments to the generated quest
      let adjustedDifficulty = questData.difficulty;
      if (questContext.difficultyModifier === 'easier') {
        const difficultyOrder = ['beginner', 'easy', 'medium', 'hard', 'expert', 'legendary'];
        const currentIndex = difficultyOrder.indexOf(questData.difficulty);
        if (currentIndex > 0) {
          adjustedDifficulty = difficultyOrder[currentIndex - 1] as QuestDifficulty;
        }
      } else if (questContext.difficultyModifier === 'harder') {
        const difficultyOrder = ['beginner', 'easy', 'medium', 'hard', 'expert', 'legendary'];
        const currentIndex = difficultyOrder.indexOf(questData.difficulty);
        if (currentIndex < difficultyOrder.length - 1) {
          adjustedDifficulty = difficultyOrder[currentIndex + 1] as QuestDifficulty;
        }
      }
      
      // Convert to full Quest object
      const quest: Quest = {
        id: this.generateUniqueId(),
        title: questData.title,
        description: questData.description,
        category: questData.category,
        difficulty: adjustedDifficulty,
        status: 'available',
        progress: 0,
        maxProgress: questData.maxProgress,
        rewards: questData.rewards,
        tags: [...questData.tags, 'context-aware'], // Add tag to indicate context-aware generation
        createdAt: new Date(),
        ...(questData.timeLimit && { timeLimit: questData.timeLimit })
      };

      // Update context agent with the quest generation activity
      contextAgent.updateContext(`Generated quest: ${quest.title} (${quest.category})`);

      console.log('Generated context-aware quest:', quest);
      return quest;
    } catch (error) {
      console.error('Error generating quest:', error);
      // Return fallback quest on error
      const fallbackData = this.getFallbackQuest();
      return {
        id: this.generateUniqueId(),
        title: fallbackData.title,
        description: fallbackData.description,
        category: fallbackData.category,
        difficulty: fallbackData.difficulty,
        status: 'available',
        progress: 0,
        maxProgress: fallbackData.maxProgress,
        rewards: fallbackData.rewards,
        tags: [...fallbackData.tags, 'fallback'],
        createdAt: new Date(),
        ...(fallbackData.timeLimit && { timeLimit: fallbackData.timeLimit })
      };
    }
  }

  public async generateMultipleQuests(situation: UserSituation, count: number = 3): Promise<Quest[]> {
    const quests: Quest[] = [];
    
    for (let i = 0; i < count; i++) {
      try {
        // Add slight variation to prompts for diversity
        const modifiedSituation = {
          ...situation,
          goal: `${situation.goal} (variation ${i + 1})`
        };
        
        const quest = await this.generateQuest(modifiedSituation);
        quests.push(quest);
        
        // Small delay between requests to avoid rate limiting
        if (i < count - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`Error generating quest ${i + 1}:`, error);
      }
    }
    
    return quests;
  }
}

// Predefined situations for quick access
export const commonSituations: Record<string, UserSituation> = {
  walkMore: {
    goal: "walk more and be more active",
    currentLevel: "beginner",
    timeAvailable: "30 minutes daily",
    preferences: "outdoors, flexible schedule",
    constraints: "busy work schedule"
  },
  learnSkill: {
    goal: "learn a new skill",
    currentLevel: "beginner",
    timeAvailable: "1 hour daily",
    preferences: "online learning, practical application"
  },
  socialMore: {
    goal: "be more social and meet new people",
    currentLevel: "beginner",
    timeAvailable: "weekends",
    preferences: "group activities, low pressure",
    constraints: "social anxiety"
  },
  healthyEating: {
    goal: "eat healthier and cook more",
    currentLevel: "beginner",
    timeAvailable: "45 minutes daily",
    preferences: "simple recipes, meal prep"
  },
  stressRelief: {
    goal: "reduce stress and improve mental wellbeing",
    currentLevel: "beginner",
    timeAvailable: "15-30 minutes daily",
    preferences: "mindfulness, relaxation techniques"
  }
};

export const questPlannerAgent = new QuestPlannerAgent();
export { QuestPlannerAgent, UserSituation };

