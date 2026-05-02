// Quest Generator Component - UI for the AI-powered quest creation
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../constants/Colors';
import { commonSituations, questPlannerAgent, UserSituation } from '../services/questPlannerAgent';
import { Quest } from '../types/Quest';

interface QuestGeneratorProps {
  onQuestsGenerated: (quests: Quest[]) => void;
  onClose: () => void;
}

export default function QuestGenerator({ onQuestsGenerated, onClose }: QuestGeneratorProps) {
  const colors = Colors;
  
  const [loading, setLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('custom');
  const [situation, setSituation] = useState<UserSituation>({
    goal: '',
    currentLevel: 'beginner',
    timeAvailable: '',
    preferences: '',
    constraints: ''
  });

  const handleTemplateChange = (template: string) => {
    setSelectedTemplate(template);
    if (template !== 'custom' && commonSituations[template]) {
      setSituation(commonSituations[template]);
    } else {
      setSituation({
        goal: '',
        currentLevel: 'beginner',
        timeAvailable: '',
        preferences: '',
        constraints: ''
      });
    }
  };

  const handleGenerateQuest = async () => {
    if (!situation.goal.trim() || !situation.timeAvailable.trim()) {
      Alert.alert('Missing Information', 'Please fill in at least your goal and available time.');
      return;
    }

    setLoading(true);
    try {
      console.log('Generating quest with situation:', situation);
      const quest = await questPlannerAgent.generateQuest(situation);
      onQuestsGenerated([quest]);
      Alert.alert('Quest Generated!', 'Your personalized quest has been created.');
    } catch (error) {
      console.error('Quest generation error:', error);
      Alert.alert('Error', 'Failed to generate quest. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMultiple = async () => {
    if (!situation.goal.trim() || !situation.timeAvailable.trim()) {
      Alert.alert('Missing Information', 'Please fill in at least your goal and available time.');
      return;
    }

    setLoading(true);
    try {
      console.log('Generating multiple quests with situation:', situation);
      const quests = await questPlannerAgent.generateMultipleQuests(situation, 3);
      onQuestsGenerated(quests);
      Alert.alert('Quests Generated!', `${quests.length} personalized quests have been created.`);
    } catch (error) {
      console.error('Multiple quest generation error:', error);
      Alert.alert('Error', 'Failed to generate quests. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with close button */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerContent}>
          <View style={styles.titleSection}>
            <Text style={[styles.title, { color: colors.text }]}>AI Quest Generator</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Create personalized quests with AI
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={[styles.closeButton, { backgroundColor: colors.card }]}>
            <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >

      {/* Template Selection */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Quick Templates</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateContainer}>
          {[
            { label: "Custom", value: "custom" },
            { label: "Walk More", value: "walkMore" },
            { label: "Learn Skill", value: "learnSkill" },
            { label: "Be Social", value: "socialMore" },
            { label: "Eat Healthy", value: "healthyEating" },
            { label: "Reduce Stress", value: "stressRelief" }
          ].map((template) => (
            <TouchableOpacity
              key={template.value}
              style={[
                styles.templateButton, 
                selectedTemplate === template.value && { backgroundColor: colors.tint },
                { borderColor: colors.border }
              ]}
              onPress={() => handleTemplateChange(template.value)}
            >
              <Text style={[
                styles.templateButtonText, 
                { color: selectedTemplate === template.value ? 'white' : colors.text }
              ]}>
                {template.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Goal Input */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Your Goal *</Text>
        <TextInput
          style={[styles.textInput, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.card 
          }]}
          value={situation.goal}
          onChangeText={(text) => setSituation({ ...situation, goal: text })}
          placeholder="e.g., walk more, learn guitar, be more social..."
          placeholderTextColor={colors.textSecondary}
          multiline
        />
      </View>

      {/* Current Level */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Current Level</Text>
        <View style={styles.levelContainer}>
          {[
            { label: "Complete Beginner", value: "beginner" },
            { label: "Some Experience", value: "intermediate" }, 
            { label: "Advanced", value: "advanced" }
          ].map((level) => (
            <TouchableOpacity
              key={level.value}
              style={[
                styles.levelButton,
                situation.currentLevel === level.value && { backgroundColor: colors.tint },
                { borderColor: colors.border }
              ]}
              onPress={() => setSituation({ ...situation, currentLevel: level.value })}
            >
              <Text style={[
                styles.levelButtonText,
                { color: situation.currentLevel === level.value ? 'white' : colors.text }
              ]}>
                {level.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Time Available */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Time Available *</Text>
        <TextInput
          style={[styles.textInput, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.card 
          }]}
          value={situation.timeAvailable}
          onChangeText={(text) => setSituation({ ...situation, timeAvailable: text })}
          placeholder="e.g., 30 minutes daily, weekends only, 1 hour after work..."
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      {/* Preferences */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Preferences</Text>
        <TextInput
          style={[styles.textInput, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.card 
          }]}
          value={situation.preferences}
          onChangeText={(text) => setSituation({ ...situation, preferences: text })}
          placeholder="e.g., outdoors, with friends, at home, low cost..."
          placeholderTextColor={colors.textSecondary}
          multiline
        />
      </View>

      {/* Constraints */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Constraints</Text>
        <TextInput
          style={[styles.textInput, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.card 
          }]}
          value={situation.constraints}
          onChangeText={(text) => setSituation({ ...situation, constraints: text })}
          placeholder="e.g., limited budget, busy schedule, physical limitations..."
          placeholderTextColor={colors.textSecondary}
          multiline
        />
      </View>

      {/* Generate Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton, { backgroundColor: colors.tint }]}
          onPress={handleGenerateQuest}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Generate 1 Quest</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton, { borderColor: colors.tint }]}
          onPress={handleGenerateMultiple}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.tint} />
          ) : (
            <Text style={[styles.buttonText, { color: colors.tint }]}>Generate 3 Quests</Text>
          )}
        </TouchableOpacity>
      </View>

        <Text style={[styles.footer, { color: colors.textSecondary }]}>
          * Required fields. The AI will create personalized quests based on your input.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 28,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  textInput: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 56,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  buttonContainer: {
    gap: 16,
    marginTop: 32,
    marginBottom: 24,
  },
  button: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButton: {
    // backgroundColor set dynamically
  },
  secondaryButton: {
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  footer: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.7,
  },
  templateContainer: {
    marginTop: 12,
  },
  templateButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginRight: 12,
    borderWidth: 2,
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  templateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  levelContainer: {
    flexDirection: 'column',
    gap: 12,
  },
  levelButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  levelButtonText: {
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
});