
import { StyleSheet } from 'react-native';

// Letterboxd-inspired color palette
export const colors = {
  // Light theme (primary)
  background: '#14181C',
  backgroundSecondary: '#1C2228',
  card: '#2C3440',
  text: '#FFFFFF',
  textSecondary: '#9AB',
  primary: '#00C030',
  primaryDark: '#00A028',
  accent: '#FF8000',
  border: '#456',
  
  // Additional colors
  highlight: '#40BCF4',
  error: '#FF3B30',
  warning: '#FF9500',
  success: '#00C030',
};

export const commonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  text: {
    color: colors.text,
    fontSize: 16,
  },
  textSecondary: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 16,
  },
});
