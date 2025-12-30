// Data validation functions for EyeCare Pro
import type {
    User,
    GameSession,
    TestResult,
    TrainingStreak,
    CalibrationData,
    ValidationResult,
    UserProfile,
    UserPreferences
} from './types';

// User validation
export function validateUser(user: any): ValidationResult {
    const errors: string[] = [];

    if (!user || typeof user !== 'object') {
        return { isValid: false, errors: ['User must be an object'] };
    }

    if (typeof user.id !== 'string' || user.id.trim().length === 0) {
        errors.push('User ID must be a non-empty string');
    }

    if (typeof user.email !== 'string' || !isValidEmail(user.email)) {
        errors.push('User email must be a valid email address');
    }

    if (typeof user.name !== 'string' || user.name.trim().length === 0) {
        errors.push('User name must be a non-empty string');
    }

    if (!['free', 'basic', 'premium', 'professional'].includes(user.membershipTier)) {
        errors.push('User membership tier must be one of: free, basic, premium, professional');
    }

    if (typeof user.createdAt !== 'number' || user.createdAt <= 0) {
        errors.push('User createdAt must be a positive number');
    }

    if (typeof user.lastLoginAt !== 'number' || user.lastLoginAt <= 0) {
        errors.push('User lastLoginAt must be a positive number');
    }

    if (user.membershipExpiry !== undefined && (typeof user.membershipExpiry !== 'number' || user.membershipExpiry <= 0)) {
        errors.push('User membershipExpiry must be a positive number if provided');
    }

    // Validate profile
    if (user.profile) {
        const profileValidation = validateUserProfile(user.profile);
        if (!profileValidation.isValid) {
            errors.push(...profileValidation.errors.map(e => `Profile: ${e}`));
        }
    }

    // Validate preferences
    if (user.preferences) {
        const preferencesValidation = validateUserPreferences(user.preferences);
        if (!preferencesValidation.isValid) {
            errors.push(...preferencesValidation.errors.map(e => `Preferences: ${e}`));
        }
    }

    return { isValid: errors.length === 0, errors };
}

export function validateUserProfile(profile: any): ValidationResult {
    const errors: string[] = [];

    if (!profile || typeof profile !== 'object') {
        return { isValid: false, errors: ['Profile must be an object'] };
    }

    if (profile.age !== undefined && profile.age !== null && (typeof profile.age !== 'number' || profile.age < 0 || profile.age > 150)) {
        errors.push('Age must be a number between 0 and 150');
    }

    if (profile.gender !== undefined && profile.gender !== null && !['male', 'female', 'other'].includes(profile.gender)) {
        errors.push('Gender must be one of: male, female, other');
    }

    if (profile.screenTime !== undefined && profile.screenTime !== null && (typeof profile.screenTime !== 'number' || profile.screenTime < 0)) {
        errors.push('Screen time must be a non-negative number');
    }

    if (profile.wearGlasses !== undefined && profile.wearGlasses !== null && typeof profile.wearGlasses !== 'boolean') {
        errors.push('Wear glasses must be a boolean');
    }

    return { isValid: errors.length === 0, errors };
}

export function validateUserPreferences(preferences: any): ValidationResult {
    const errors: string[] = [];

    if (!preferences || typeof preferences !== 'object') {
        return { isValid: false, errors: ['Preferences must be an object'] };
    }

    if (!['en', 'zh'].includes(preferences.language)) {
        errors.push('Language must be either "en" or "zh"');
    }

    if (!['light', 'dark', 'system'].includes(preferences.theme)) {
        errors.push('Theme must be one of: light, dark, system');
    }

    if (typeof preferences.notifications !== 'boolean') {
        errors.push('Notifications must be a boolean');
    }

    if (typeof preferences.dailyReminder !== 'boolean') {
        errors.push('Daily reminder must be a boolean');
    }

    return { isValid: errors.length === 0, errors };
}

// Game session validation
export function validateGameSession(session: any): ValidationResult {
    const errors: string[] = [];

    if (!session || typeof session !== 'object') {
        return { isValid: false, errors: ['Game session must be an object'] };
    }

    const validGameTypes = ['gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'];
    if (!validGameTypes.includes(session.gameType)) {
        errors.push(`Game type must be one of: ${validGameTypes.join(', ')}`);
    }

    if (typeof session.timestamp !== 'number' || session.timestamp <= 0) {
        errors.push('Timestamp must be a positive number');
    }

    if (typeof session.duration !== 'number' || session.duration <= 0) {
        errors.push('Duration must be a positive number');
    }

    if (typeof session.score !== 'number' || session.score < 0) {
        errors.push('Score must be a non-negative number');
    }

    if (typeof session.difficulty !== 'number' || session.difficulty < 1) {
        errors.push('Difficulty must be a number >= 1');
    }

    if (typeof session.accuracy !== 'number' || session.accuracy < 0 || session.accuracy > 100) {
        errors.push('Accuracy must be a number between 0 and 100');
    }

    if (typeof session.rounds !== 'number' || session.rounds < 1) {
        errors.push('Rounds must be a positive number');
    }

    return { isValid: errors.length === 0, errors };
}

// Test result validation
export function validateTestResult(result: any): ValidationResult {
    const errors: string[] = [];

    if (!result || typeof result !== 'object') {
        return { isValid: false, errors: ['Test result must be an object'] };
    }

    if (typeof result.id !== 'string' || result.id.length === 0) {
        errors.push('Test result ID must be a non-empty string');
    }

    if (typeof result.testType !== 'string' || result.testType.length === 0) {
        errors.push('Test type must be a non-empty string');
    }

    if (typeof result.timestamp !== 'number' || result.timestamp <= 0) {
        errors.push('Timestamp must be a positive number');
    }

    if (typeof result.score !== 'number') {
        errors.push('Score must be a number');
    }

    if (!result.details || typeof result.details !== 'object') {
        errors.push('Details must be an object');
    }

    return { isValid: errors.length === 0, errors };
}

// Training streak validation
export function validateTrainingStreak(streak: any): ValidationResult {
    const errors: string[] = [];

    if (!streak || typeof streak !== 'object') {
        return { isValid: false, errors: ['Training streak must be an object'] };
    }

    if (typeof streak.current !== 'number' || streak.current < 0) {
        errors.push('Current streak must be a non-negative number');
    }

    if (typeof streak.longest !== 'number' || streak.longest < 0) {
        errors.push('Longest streak must be a non-negative number');
    }

    if (typeof streak.lastTrainingDate !== 'string' || !isValidDateString(streak.lastTrainingDate)) {
        errors.push('Last training date must be a valid date string (YYYY-MM-DD)');
    }

    return { isValid: errors.length === 0, errors };
}

// Calibration data validation
export function validateCalibrationData(calibration: any): ValidationResult {
    const errors: string[] = [];

    if (!calibration || typeof calibration !== 'object') {
        return { isValid: false, errors: ['Calibration data must be an object'] };
    }

    if (typeof calibration.pixelsPerMm !== 'number' || calibration.pixelsPerMm <= 0) {
        errors.push('Pixels per mm must be a positive number');
    }

    if (typeof calibration.calibratedAt !== 'number' || calibration.calibratedAt <= 0) {
        errors.push('Calibrated at must be a positive number');
    }

    if (typeof calibration.deviceInfo !== 'string' || calibration.deviceInfo.length === 0) {
        errors.push('Device info must be a non-empty string');
    }

    return { isValid: errors.length === 0, errors };
}

// Helper functions
function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidDateString(dateString: string): boolean {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateString)) return false;

    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date.getTime());
}

// Validate array of items
export function validateArray<T>(
    items: any[],
    validator: (item: any) => ValidationResult,
    maxLength?: number
): ValidationResult {
    const errors: string[] = [];

    if (!Array.isArray(items)) {
        return { isValid: false, errors: ['Must be an array'] };
    }

    if (maxLength && items.length > maxLength) {
        errors.push(`Array length must not exceed ${maxLength}`);
    }

    items.forEach((item, index) => {
        const validation = validator(item);
        if (!validation.isValid) {
            errors.push(...validation.errors.map(e => `Item ${index}: ${e}`));
        }
    });

    return { isValid: errors.length === 0, errors };
}

// Generic validation for LocalStorage data
export function validateLocalStorageData(key: string, data: any): ValidationResult {
    switch (key) {
        case 'eyecare_user':
            return validateUser(data);
        case 'eyecare_training_history':
            return validateArray(data, validateGameSession, 500);
        case 'eyecare_training_streak':
            return validateTrainingStreak(data);
        case 'eyecare_test_results':
            return validateArray(data, validateTestResult, 500);
        case 'eyecare_calibration':
            return validateCalibrationData(data);
        default:
            return { isValid: true, errors: [] };
    }
}