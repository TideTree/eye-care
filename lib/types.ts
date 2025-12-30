// Core TypeScript interfaces for EyeCare Pro Vision Training Platform

// User Management Types
export interface User {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    membershipTier: 'free' | 'basic' | 'premium' | 'professional';
    membershipExpiry?: number;
    createdAt: number;
    lastLoginAt: number;
    profile: UserProfile;
    preferences: UserPreferences;
}

export interface UserProfile {
    age?: number;
    gender?: 'male' | 'female' | 'other';
    occupation?: string;
    eyeConditions?: string[];
    screenTime?: number;
    wearGlasses?: boolean;
    prescription?: { left?: number; right?: number };
}

export interface UserPreferences {
    language: 'en' | 'zh';
    theme: 'light' | 'dark' | 'system';
    notifications: boolean;
    dailyReminder: boolean;
    reminderTime?: string;
}

// Training Game Types
export interface GameSession {
    gameType: 'gabor' | 'mot' | 'contrast' | 'vernier' | 'crowding' |
    'visual-search' | 'schulte' | 'change-detection';
    timestamp: number;
    duration: number; // seconds
    score: number;
    difficulty: number;
    accuracy: number; // 0-100
    rounds: number;
    metadata?: Record<string, any>;
}

export interface GameStats {
    gameType: string;
    totalSessions: number;
    totalDuration: number;
    averageScore: number;
    averageAccuracy: number;
    bestScore: number;
    lastPlayed: number;
    improvement: number; // percentage
}

export interface TrainingStreak {
    current: number;
    longest: number;
    lastTrainingDate: string; // YYYY-MM-DD
}

export interface GameState {
    isPlaying: boolean;
    score: number;
    round: number;
    difficulty: number;
    correctCount: number;
    startTime: number;
    feedback: 'correct' | 'wrong' | null;
}

export interface GameConfig {
    name: string;
    description: string;
    scientificBasis: string[];
    difficultyLevels: number;
    adaptiveDifficulty: boolean;
}

// Diagnostic Test Types
export interface DiagnosticTest {
    type: 'acuity' | 'color' | 'contrast' | 'field' | 'micro';
    protocol: string; // e.g., "LogMAR", "Farnsworth D-15"
    calibrationRequired: boolean;
    estimatedDuration: number; // minutes
}

export interface TestResult {
    id: string;
    testType: string;
    timestamp: number;
    score: number;
    details: Record<string, any>;
    aiAnalysis?: AIAnalysisResult;
}

// AI Analysis Types
export interface AnalysisInput {
    testType: string;
    testResults: Array<{
        score: number;
        accuracy?: number;
        details?: Record<string, any>;
    }>;
    userProfile?: UserProfile;
    historicalTrend?: {
        direction: 'improving' | 'stable' | 'declining';
        changePercent: number;
    };
}

export interface AIAnalysisResult {
    summary: string;
    summaryEn: string;
    riskLevel: 'low' | 'medium' | 'high';
    scores: {
        overall: number;
        consistency: number;
        improvement: number;
    };
    recommendations: Array<{ zh: string; en: string }>;
    warnings: Array<{ zh: string; en: string }>;
    scientificBasis: string[];
    nextSteps: Array<{ zh: string; en: string }>;
    generatedAt: number;
}

// Knowledge Base Types
export interface KnowledgeArticle {
    id: string;
    category: 'myopia' | 'presbyopia' | 'eye-strain' | 'nutrition' |
    'training' | 'diseases' | 'research' | 'lifestyle';
    title: string;
    titleEn: string;
    summary: string;
    summaryEn: string;
    content: string;
    contentEn: string;
    tags: string[];
    references: ScientificReference[];
    readTime: number;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    publishedAt: string;
    isPremium: boolean;
}

export interface ScientificReference {
    authors: string;
    title: string;
    journal: string;
    year: number;
    doi?: string;
}

// Share Card Types
export interface ShareCardData {
    gameName: string;
    score: number;
    accuracy: number;
    date: string;
    userName: string;
    difficulty?: number;
    rounds?: number;
}

// Calibration Types
export interface CalibrationData {
    pixelsPerMm: number;
    calibratedAt: number;
    deviceInfo: string;
}

// Progress Tracking Types
export interface OverallStats {
    totalTrainingTime: number;
    totalSessions: number;
    averageAccuracy: number;
    improvementRate: number;
    consecutiveDays: number;
    gamesPlayed: string[];
    testsCompleted: string[];
}

// Membership Types
export interface MembershipStatus {
    tier: 'free' | 'basic' | 'premium' | 'professional';
    isActive: boolean;
    expiryDate?: number;
    daysRemaining?: number;
    features: string[];
}

// LocalStorage Schema Types
export interface LocalStorageSchema {
    eyecare_user: User;
    eyecare_training_history: GameSession[];
    eyecare_training_streak: TrainingStreak;
    eyecare_test_results: TestResult[];
    eyecare_calibration: CalibrationData;
    eyecare_preferences: {
        theme: string;
        language: string;
        hasSeenDisclaimer: boolean;
        hasCalibrated: boolean;
    };
}

// Validation Types
export type ValidationResult = {
    isValid: boolean;
    errors: string[];
};

// Error Types
export interface AppError {
    type: 'validation' | 'storage' | 'runtime' | 'network';
    message: string;
    details?: any;
    timestamp: number;
}

// Toast/Notification Types
export interface ToastMessage {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    duration?: number;
}

// Theme Types
export type ThemeMode = 'light' | 'dark' | 'system';

// Language Types
export type Language = 'en' | 'zh';

// Game Types for easier reference
export type GameType = GameSession['gameType'];
export type TestType = DiagnosticTest['type'];
export type MembershipTier = User['membershipTier'];
export type RiskLevel = AIAnalysisResult['riskLevel'];
export type ArticleCategory = KnowledgeArticle['category'];
export type ArticleDifficulty = KnowledgeArticle['difficulty'];