// Progress Tracking System for EyeCare Pro
import type {
  GameSession,
  GameStats,
  TrainingStreak,
  OverallStats,
  GameType,
  ValidationResult
} from './types';
import { validateGameSession, validateTrainingStreak, validateArray } from './validation';

// Storage keys
const TRAINING_HISTORY_KEY = 'eyecare_training_history';
const TRAINING_STREAK_KEY = 'eyecare_training_streak';

// Maximum number of sessions to store
const MAX_SESSIONS = 500;

// Save training session
export function saveTrainingSession(session: GameSession): void {
  // Validate session data
  const validation = validateGameSession(session);
  if (!validation.isValid) {
    throw new Error(`Invalid session data: ${validation.errors.join(', ')}`);
  }

  try {
    // Get existing sessions
    const sessions = getTrainingSessions();

    // Add new session
    sessions.push(session);

    // Keep only the most recent MAX_SESSIONS
    if (sessions.length > MAX_SESSIONS) {
      sessions.splice(0, sessions.length - MAX_SESSIONS);
    }

    // Sort by timestamp (most recent first)
    sessions.sort((a, b) => b.timestamp - a.timestamp);

    // Save to localStorage
    localStorage.setItem(TRAINING_HISTORY_KEY, JSON.stringify(sessions));

    // Update training streak
    updateTrainingStreak(session.timestamp);

  } catch (error) {
    console.error('Error saving training session:', error);
    throw new Error('Failed to save training session');
  }
}

// Get all training sessions
export function getTrainingSessions(): GameSession[] {
  try {
    const sessionsData = localStorage.getItem(TRAINING_HISTORY_KEY);
    if (!sessionsData) {
      return [];
    }

    const sessions = JSON.parse(sessionsData);

    // Validate array of sessions
    const validation = validateArray(sessions, validateGameSession, MAX_SESSIONS);
    if (!validation.isValid) {
      console.warn('Invalid sessions data found, returning empty array');
      return [];
    }

    return sessions;
  } catch (error) {
    console.error('Error loading training sessions:', error);
    return [];
  }
}

// Get sessions by game type
export function getGameSessions(gameType: GameType): GameSession[] {
  return getTrainingSessions().filter(session => session.gameType === gameType);
}

// Get sessions within date range
export function getSessionsByDateRange(startDate: Date, endDate: Date): GameSession[] {
  const startTimestamp = startDate.getTime();
  const endTimestamp = endDate.getTime();

  return getTrainingSessions().filter(session =>
    session.timestamp >= startTimestamp && session.timestamp <= endTimestamp
  );
}

// Get game statistics
export function getGameStats(gameType: GameType): GameStats | null {
  const sessions = getGameSessions(gameType);

  if (sessions.length === 0) {
    return null;
  }

  const totalSessions = sessions.length;
  const totalDuration = sessions.reduce((sum, session) => sum + session.duration, 0);
  const totalScore = sessions.reduce((sum, session) => sum + session.score, 0);
  const totalAccuracy = sessions.reduce((sum, session) => sum + session.accuracy, 0);

  const averageScore = totalScore / totalSessions;
  const averageAccuracy = totalAccuracy / totalSessions;
  const bestScore = Math.max(...sessions.map(session => session.score));
  const lastPlayed = Math.max(...sessions.map(session => session.timestamp));

  // Calculate improvement (compare recent vs older sessions)
  let improvement = 0;
  if (sessions.length >= 4) {
    const recentSessions = sessions.slice(0, Math.floor(sessions.length / 2));
    const olderSessions = sessions.slice(Math.floor(sessions.length / 2));

    const recentAverage = recentSessions.reduce((sum, s) => sum + s.score, 0) / recentSessions.length;
    const olderAverage = olderSessions.reduce((sum, s) => sum + s.score, 0) / olderSessions.length;

    improvement = olderAverage > 0 ? ((recentAverage - olderAverage) / olderAverage) * 100 : 0;
  }

  return {
    gameType,
    totalSessions,
    totalDuration,
    averageScore,
    averageAccuracy,
    bestScore,
    lastPlayed,
    improvement
  };
}

// Get overall statistics
export function getOverallStats(): OverallStats {
  const sessions = getTrainingSessions();

  if (sessions.length === 0) {
    return {
      totalTrainingTime: 0,
      totalSessions: 0,
      averageAccuracy: 0,
      improvementRate: 0,
      consecutiveDays: 0,
      gamesPlayed: [],
      testsCompleted: []
    };
  }

  const totalTrainingTime = sessions.reduce((sum, session) => sum + session.duration, 0);
  const totalSessions = sessions.length;
  const averageAccuracy = sessions.reduce((sum, session) => sum + session.accuracy, 0) / totalSessions;

  // Calculate overall improvement rate
  let improvementRate = 0;
  if (sessions.length >= 10) {
    const recentSessions = sessions.slice(0, Math.floor(sessions.length / 3));
    const olderSessions = sessions.slice(-Math.floor(sessions.length / 3));

    const recentAverage = recentSessions.reduce((sum, s) => sum + s.score, 0) / recentSessions.length;
    const olderAverage = olderSessions.reduce((sum, s) => sum + s.score, 0) / olderSessions.length;

    improvementRate = olderAverage > 0 ? ((recentAverage - olderAverage) / olderAverage) * 100 : 0;
  }

  // Get unique games played
  const gamesPlayed = [...new Set(sessions.map(session => session.gameType))];

  // Get training streak
  const streak = getTrainingStreak();

  return {
    totalTrainingTime,
    totalSessions,
    averageAccuracy,
    improvementRate,
    consecutiveDays: streak.current,
    gamesPlayed,
    testsCompleted: [] // Will be populated when diagnostic tests are implemented
  };
}

// Get training streak
export function getTrainingStreak(): TrainingStreak {
  try {
    const streakData = localStorage.getItem(TRAINING_STREAK_KEY);
    if (!streakData) {
      return {
        current: 0,
        longest: 0,
        lastTrainingDate: ''
      };
    }

    const streak = JSON.parse(streakData);

    // Validate streak data
    const validation = validateTrainingStreak(streak);
    if (!validation.isValid) {
      console.warn('Invalid streak data found, returning default');
      return {
        current: 0,
        longest: 0,
        lastTrainingDate: ''
      };
    }

    return streak;
  } catch (error) {
    console.error('Error loading training streak:', error);
    return {
      current: 0,
      longest: 0,
      lastTrainingDate: ''
    };
  }
}

// Update training streak
function updateTrainingStreak(sessionTimestamp: number): void {
  const today = new Date(sessionTimestamp).toISOString().split('T')[0]; // YYYY-MM-DD
  const streak = getTrainingStreak();

  if (streak.lastTrainingDate === today) {
    // Already trained today, no need to update
    return;
  }

  const yesterday = new Date(sessionTimestamp - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  if (streak.lastTrainingDate === yesterday) {
    // Consecutive day
    streak.current += 1;
  } else if (streak.lastTrainingDate === '') {
    // First training session
    streak.current = 1;
  } else {
    // Streak broken, start new streak
    streak.current = 1;
  }

  // Update longest streak
  if (streak.current > streak.longest) {
    streak.longest = streak.current;
  }

  streak.lastTrainingDate = today;

  try {
    localStorage.setItem(TRAINING_STREAK_KEY, JSON.stringify(streak));
  } catch (error) {
    console.error('Error saving training streak:', error);
  }
}

// Calculate accuracy for a training session
export function calculateAccuracy(correctCount: number, totalRounds: number): number {
  if (totalRounds <= 0) {
    return 0;
  }

  const accuracy = (correctCount / totalRounds) * 100;
  return Math.round(accuracy * 100) / 100; // Round to 2 decimal places
}

// Get sessions grouped by date
export function getSessionsByDate(): Record<string, GameSession[]> {
  const sessions = getTrainingSessions();
  const groupedSessions: Record<string, GameSession[]> = {};

  sessions.forEach(session => {
    const date = new Date(session.timestamp).toISOString().split('T')[0];
    if (!groupedSessions[date]) {
      groupedSessions[date] = [];
    }
    groupedSessions[date].push(session);
  });

  return groupedSessions;
}

// Get performance trend data
export function getPerformanceTrend(gameType?: GameType, days: number = 30): Array<{
  date: string;
  averageScore: number;
  averageAccuracy: number;
  sessionCount: number;
}> {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));

  let sessions = getSessionsByDateRange(startDate, endDate);

  if (gameType) {
    sessions = sessions.filter(session => session.gameType === gameType);
  }

  const sessionsByDate = sessions.reduce((acc, session) => {
    const date = new Date(session.timestamp).toISOString().split('T')[0];
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(session);
    return acc;
  }, {} as Record<string, GameSession[]>);

  const trend: Array<{
    date: string;
    averageScore: number;
    averageAccuracy: number;
    sessionCount: number;
  }> = [];

  // Generate data for each day in the range
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate.getTime() + (i * 24 * 60 * 60 * 1000));
    const dateStr = date.toISOString().split('T')[0];
    const daySessions = sessionsByDate[dateStr] || [];

    const averageScore = daySessions.length > 0
      ? daySessions.reduce((sum, s) => sum + s.score, 0) / daySessions.length
      : 0;

    const averageAccuracy = daySessions.length > 0
      ? daySessions.reduce((sum, s) => sum + s.accuracy, 0) / daySessions.length
      : 0;

    trend.push({
      date: dateStr,
      averageScore: Math.round(averageScore * 100) / 100,
      averageAccuracy: Math.round(averageAccuracy * 100) / 100,
      sessionCount: daySessions.length
    });
  }

  return trend;
}

// Clear all training data
export function clearTrainingData(): void {
  try {
    localStorage.removeItem(TRAINING_HISTORY_KEY);
    localStorage.removeItem(TRAINING_STREAK_KEY);
  } catch (error) {
    console.error('Error clearing training data:', error);
    throw new Error('Failed to clear training data');
  }
}

// Get training summary for a specific period
export function getTrainingSummary(days: number = 7): {
  totalSessions: number;
  totalTime: number;
  averageScore: number;
  averageAccuracy: number;
  gamesPlayed: string[];
  bestGame: { gameType: string; score: number } | null;
} {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));
  const sessions = getSessionsByDateRange(startDate, endDate);

  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      totalTime: 0,
      averageScore: 0,
      averageAccuracy: 0,
      gamesPlayed: [],
      bestGame: null
    };
  }

  const totalSessions = sessions.length;
  const totalTime = sessions.reduce((sum, session) => sum + session.duration, 0);
  const averageScore = sessions.reduce((sum, session) => sum + session.score, 0) / totalSessions;
  const averageAccuracy = sessions.reduce((sum, session) => sum + session.accuracy, 0) / totalSessions;
  const gamesPlayed = [...new Set(sessions.map(session => session.gameType))];

  // Find best game session
  const bestSession = sessions.reduce((best, current) =>
    current.score > best.score ? current : best
  );

  const bestGame = {
    gameType: bestSession.gameType,
    score: bestSession.score
  };

  return {
    totalSessions,
    totalTime,
    averageScore: Math.round(averageScore * 100) / 100,
    averageAccuracy: Math.round(averageAccuracy * 100) / 100,
    gamesPlayed,
    bestGame
  };
}

// Check if user has trained today
export function hasTrainedToday(): boolean {
  const today = new Date().toISOString().split('T')[0];
  const streak = getTrainingStreak();
  return streak.lastTrainingDate === today;
}

// Get training goals and achievements
export function getTrainingAchievements(): {
  streakAchievements: string[];
  scoreAchievements: string[];
  timeAchievements: string[];
} {
  const streak = getTrainingStreak();
  const stats = getOverallStats();

  const streakAchievements: string[] = [];
  const scoreAchievements: string[] = [];
  const timeAchievements: string[] = [];

  // Streak achievements
  if (streak.current >= 7) streakAchievements.push('Week Warrior');
  if (streak.current >= 30) streakAchievements.push('Monthly Master');
  if (streak.current >= 100) streakAchievements.push('Century Champion');
  if (streak.longest >= 365) streakAchievements.push('Year-long Dedication');

  // Score achievements
  if (stats.averageAccuracy >= 80) scoreAchievements.push('Accuracy Expert');
  if (stats.averageAccuracy >= 90) scoreAchievements.push('Precision Pro');
  if (stats.averageAccuracy >= 95) scoreAchievements.push('Perfect Vision');

  // Time achievements
  const totalHours = stats.totalTrainingTime / 3600;
  if (totalHours >= 10) timeAchievements.push('Dedicated Trainer');
  if (totalHours >= 50) timeAchievements.push('Training Veteran');
  if (totalHours >= 100) timeAchievements.push('Vision Master');

  return {
    streakAchievements,
    scoreAchievements,
    timeAchievements
  };
}

// Export training data to JSON
export function exportTrainingData(): string {
  try {
    const sessions = getTrainingSessions();
    const streak = getTrainingStreak();

    const exportData = {
      sessions,
      streak,
      exportedAt: Date.now(),
      version: '1.0'
    };

    return JSON.stringify(exportData, null, 2);
  } catch (error) {
    console.error('Error exporting training data:', error);
    throw new Error('Failed to export training data');
  }
}

// Import training data from JSON
export function importTrainingData(jsonData: string): boolean {
  try {
    const importData = JSON.parse(jsonData);

    if (!importData.version || !importData.sessions) {
      throw new Error('Invalid import data format');
    }

    // Validate sessions data
    if (!Array.isArray(importData.sessions)) {
      throw new Error('Sessions data must be an array');
    }

    // Validate each session
    const validation = validateArray(importData.sessions, validateGameSession, MAX_SESSIONS);
    if (!validation.isValid) {
      throw new Error(`Invalid session data: ${validation.errors.join(', ')}`);
    }

    // Get existing sessions
    const existingSessions = getTrainingSessions();

    // Merge sessions (avoid duplicates by timestamp and gameType)
    const mergedSessions = [...existingSessions];

    importData.sessions.forEach((importedSession: GameSession) => {
      const isDuplicate = existingSessions.some(existing =>
        existing.timestamp === importedSession.timestamp &&
        existing.gameType === importedSession.gameType
      );

      if (!isDuplicate) {
        mergedSessions.push(importedSession);
      }
    });

    // Sort by timestamp (most recent first)
    mergedSessions.sort((a, b) => b.timestamp - a.timestamp);

    // Keep only the most recent MAX_SESSIONS
    if (mergedSessions.length > MAX_SESSIONS) {
      mergedSessions.splice(MAX_SESSIONS);
    }

    // Save merged sessions
    localStorage.setItem(TRAINING_HISTORY_KEY, JSON.stringify(mergedSessions));

    // Import streak data if available and better than current
    if (importData.streak && validateTrainingStreak(importData.streak).isValid) {
      const currentStreak = getTrainingStreak();

      // Use imported streak if it's longer
      if (importData.streak.longest > currentStreak.longest) {
        localStorage.setItem(TRAINING_STREAK_KEY, JSON.stringify(importData.streak));
      }
    }

    return true;
  } catch (error) {
    console.error('Error importing training data:', error);
    return false;
  }
}