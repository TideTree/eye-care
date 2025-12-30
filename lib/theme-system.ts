// Theme System for EyeCare Pro
import type { ThemeMode, ValidationResult } from './types';

// Storage key
const THEME_KEY = 'eyecare_theme';

// Theme configuration
export const THEME_CONFIG = {
    light: {
        name: 'Light',
        nameZh: '浅色主题',
        colors: {
            background: '#ffffff',
            foreground: '#000000',
            primary: '#3b82f6',
            secondary: '#64748b',
            accent: '#10b981',
            muted: '#f1f5f9',
            border: '#e2e8f0'
        }
    },
    dark: {
        name: 'Dark',
        nameZh: '深色主题',
        colors: {
            background: '#0f172a',
            foreground: '#f8fafc',
            primary: '#60a5fa',
            secondary: '#94a3b8',
            accent: '#34d399',
            muted: '#1e293b',
            border: '#334155'
        }
    },
    system: {
        name: 'System',
        nameZh: '跟随系统',
        colors: null // Will use system preference
    }
};

// Get current theme preference
export function getThemePreference(): ThemeMode {
    try {
        const theme = localStorage.getItem(THEME_KEY);
        if (theme && isValidTheme(theme)) {
            return theme as ThemeMode;
        }
        return 'system'; // Default to system preference
    } catch (error) {
        console.error('Error loading theme preference:', error);
        return 'system';
    }
}

// Set theme preference
export function setThemePreference(theme: ThemeMode): void {
    if (!isValidTheme(theme)) {
        throw new Error(`Invalid theme: ${theme}. Must be one of: light, dark, system`);
    }

    try {
        localStorage.setItem(THEME_KEY, theme);
        applyTheme(theme);
    } catch (error) {
        console.error('Error saving theme preference:', error);
        throw new Error('Failed to save theme preference');
    }
}

// Apply theme to document
export function applyTheme(theme: ThemeMode): void {
    const root = document.documentElement;

    // Remove existing theme classes
    root.classList.remove('light', 'dark');

    let effectiveTheme: 'light' | 'dark';

    if (theme === 'system') {
        // Use system preference
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
        effectiveTheme = theme;
    }

    // Apply theme class
    root.classList.add(effectiveTheme);

    // Apply CSS custom properties
    const colors = THEME_CONFIG[effectiveTheme].colors;
    if (colors) {
        Object.entries(colors).forEach(([key, value]) => {
            root.style.setProperty(`--color-${key}`, value);
        });
    }

    // Update meta theme-color for mobile browsers
    updateMetaThemeColor(effectiveTheme);
}

// Update meta theme-color tag
function updateMetaThemeColor(theme: 'light' | 'dark'): void {
    let metaThemeColor = document.querySelector('meta[name="theme-color"]');

    if (!metaThemeColor) {
        metaThemeColor = document.createElement('meta');
        metaThemeColor.setAttribute('name', 'theme-color');
        document.head.appendChild(metaThemeColor);
    }

    const backgroundColor = THEME_CONFIG[theme].colors?.background || '#ffffff';
    metaThemeColor.setAttribute('content', backgroundColor);
}

// Initialize theme system
export function initializeTheme(): void {
    const savedTheme = getThemePreference();
    applyTheme(savedTheme);

    // Listen for system theme changes
    if (savedTheme === 'system') {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        mediaQuery.addEventListener('change', () => {
            if (getThemePreference() === 'system') {
                applyTheme('system');
            }
        });
    }
}

// Get effective theme (resolves 'system' to actual theme)
export function getEffectiveTheme(): 'light' | 'dark' {
    const preference = getThemePreference();

    if (preference === 'system') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    return preference;
}

// Toggle between light and dark themes
export function toggleTheme(): ThemeMode {
    const current = getThemePreference();
    let newTheme: ThemeMode;

    switch (current) {
        case 'light':
            newTheme = 'dark';
            break;
        case 'dark':
            newTheme = 'light';
            break;
        case 'system':
            // Toggle to opposite of current system preference
            newTheme = getEffectiveTheme() === 'light' ? 'dark' : 'light';
            break;
        default:
            newTheme = 'light';
    }

    setThemePreference(newTheme);
    return newTheme;
}

// Get theme display name
export function getThemeDisplayName(theme: ThemeMode, language: 'en' | 'zh' = 'en'): string {
    const config = THEME_CONFIG[theme];
    return language === 'zh' ? config.nameZh : config.name;
}

// Get all available themes
export function getAvailableThemes(): ThemeMode[] {
    return ['light', 'dark', 'system'];
}

// Validate theme value
function isValidTheme(theme: string): theme is ThemeMode {
    return ['light', 'dark', 'system'].includes(theme);
}

// Get theme status and information
export function getThemeStatus(): {
    preference: ThemeMode;
    effective: 'light' | 'dark';
    isSystemPreference: boolean;
    supportsSystemPreference: boolean;
} {
    const preference = getThemePreference();
    const effective = getEffectiveTheme();
    const isSystemPreference = preference === 'system';
    const supportsSystemPreference = window.matchMedia !== undefined;

    return {
        preference,
        effective,
        isSystemPreference,
        supportsSystemPreference
    };
}

// Clear theme preference (reset to system)
export function clearThemePreference(): void {
    try {
        localStorage.removeItem(THEME_KEY);
        applyTheme('system');
    } catch (error) {
        console.error('Error clearing theme preference:', error);
        throw new Error('Failed to clear theme preference');
    }
}

// Validate theme persistence
export function validateThemePersistence(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test setting and getting theme
        const originalTheme = getThemePreference();
        const testTheme: ThemeMode = 'light';

        setThemePreference(testTheme);
        const retrievedTheme = getThemePreference();

        if (retrievedTheme !== testTheme) {
            errors.push('Theme preference not persisted correctly');
        }

        // Restore original theme
        setThemePreference(originalTheme);

    } catch (error) {
        errors.push(`Theme persistence validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Get CSS variables for current theme
export function getThemeCSSVariables(): Record<string, string> {
    const effective = getEffectiveTheme();
    const colors = THEME_CONFIG[effective].colors;

    if (!colors) {
        return {};
    }

    const variables: Record<string, string> = {};
    Object.entries(colors).forEach(([key, value]) => {
        variables[`--color-${key}`] = value;
    });

    return variables;
}

// Check if dark mode is preferred by system
export function isSystemDarkMode(): boolean {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// Check if theme system is supported
export function isThemeSystemSupported(): boolean {
    try {
        // Check localStorage support
        localStorage.setItem('test', 'test');
        localStorage.removeItem('test');

        // Check CSS custom properties support
        const testElement = document.createElement('div');
        testElement.style.setProperty('--test', 'test');
        const supportsCustomProperties = testElement.style.getPropertyValue('--test') === 'test';

        return supportsCustomProperties;
    } catch {
        return false;
    }
}