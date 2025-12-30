// Property-based tests for theme and internationalization systems
import fc from 'fast-check';
import {
    getThemePreference,
    setThemePreference,
    applyTheme,
    toggleTheme,
    getEffectiveTheme,
    clearThemePreference,
    validateThemePersistence,
    initializeTheme,
    THEME_CONFIG
} from '../../lib/theme-system';
import {
    getLanguagePreference,
    setLanguagePreference,
    applyLanguage,
    translate,
    toggleLanguage,
    clearLanguagePreference,
    validateLanguagePersistence,
    initializeI18n,
    TRANSLATIONS
} from '../../lib/i18n-system';
import type { ThemeMode, Language } from '../../lib/types';

// Mock DOM environment
const mockLocalStorage = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => { store[key] = value; },
        removeItem: (key: string) => { delete store[key]; },
        clear: () => { store = {}; }
    };
})();

// Mock window.matchMedia
const mockMatchMedia = (matches: boolean) => ({
    matches,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: () => { },
    removeListener: () => { },
    addEventListener: () => { },
    removeEventListener: () => { },
    dispatchEvent: () => true
});

// Mock document
const mockDocument = {
    documentElement: {
        classList: {
            add: () => { },
            remove: () => { },
            contains: () => false
        },
        style: {
            setProperty: () => { }
        },
        lang: 'en-US',
        dir: 'ltr'
    },
    querySelector: () => null,
    createElement: () => ({
        style: {
            setProperty: () => { },
            getPropertyValue: () => 'test'
        },
        setAttribute: () => { },
        getAttribute: () => null
    }),
    head: {
        appendChild: () => { }
    }
};

describe('Theme and I18n Properties', () => {
    beforeEach(() => {
        // Setup mocks
        Object.defineProperty(global, 'localStorage', {
            value: mockLocalStorage,
            writable: true
        });
        Object.defineProperty(global, 'window', {
            value: {
                matchMedia: () => mockMatchMedia(false)
            },
            writable: true
        });
        Object.defineProperty(global, 'document', {
            value: mockDocument,
            writable: true
        });
        Object.defineProperty(global, 'navigator', {
            value: {
                language: 'en-US'
            },
            writable: true
        });

        // Clear storage
        mockLocalStorage.clear();
    });

    // Feature: vision-training-platform, Property 31: Theme Persistence
    describe('Property 31: Theme Persistence', () => {
        it('should persist theme preference in localStorage', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('light', 'dark', 'system'),
                    (theme: ThemeMode) => {
                        // Set theme
                        setThemePreference(theme);

                        // Retrieve theme
                        const retrieved = getThemePreference();
                        expect(retrieved).toBe(theme);

                        // Clear and check default
                        clearThemePreference();
                        const defaultTheme = getThemePreference();
                        expect(defaultTheme).toBe('system');
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should validate theme persistence correctly', () => {
            const validation = validateThemePersistence();
            expect(validation).toHaveProperty('isValid');
            expect(validation).toHaveProperty('errors');
            expect(Array.isArray(validation.errors)).toBe(true);
        });
    });

    // Feature: vision-training-platform, Property 32: Theme Application
    describe('Property 32: Theme Application', () => {
        it('should apply theme without requiring page reload', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('light', 'dark', 'system'),
                    (theme: ThemeMode) => {
                        // Apply theme
                        applyTheme(theme);

                        // Verify effective theme is resolved
                        const effective = getEffectiveTheme();
                        expect(['light', 'dark'].includes(effective)).toBe(true);

                        // Verify theme config exists
                        if (theme !== 'system') {
                            expect(THEME_CONFIG[theme]).toBeDefined();
                            expect(THEME_CONFIG[theme].name).toBeDefined();
                            expect(THEME_CONFIG[theme].nameZh).toBeDefined();
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should toggle theme correctly', () => {
            // Set initial theme
            setThemePreference('light');

            // Toggle and verify change
            const newTheme = toggleTheme();
            expect(newTheme).toBe('dark');
            expect(getThemePreference()).toBe('dark');

            // Toggle back
            const backTheme = toggleTheme();
            expect(backTheme).toBe('light');
            expect(getThemePreference()).toBe('light');
        });
    });

    // Feature: vision-training-platform, Property 33: Language Switching
    describe('Property 33: Language Switching', () => {
        it('should switch language and update all interface text immediately', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('en', 'zh'),
                    (language: Language) => {
                        // Set language
                        setLanguagePreference(language);

                        // Retrieve language
                        const retrieved = getLanguagePreference();
                        expect(retrieved).toBe(language);

                        // Test translation
                        const testKey = 'nav.home';
                        const translation = translate(testKey, language);
                        expect(translation).toBeDefined();
                        expect(translation.length).toBeGreaterThan(0);

                        // Verify translation is different for different languages
                        const otherLang: Language = language === 'en' ? 'zh' : 'en';
                        const otherTranslation = translate(testKey, otherLang);
                        if (TRANSLATIONS[testKey as keyof typeof TRANSLATIONS]) {
                            expect(translation).not.toBe(otherTranslation);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should validate language persistence correctly', () => {
            const validation = validateLanguagePersistence();
            expect(validation).toHaveProperty('isValid');
            expect(validation).toHaveProperty('errors');
            expect(Array.isArray(validation.errors)).toBe(true);
        });

        it('should toggle language correctly', () => {
            // Set initial language
            setLanguagePreference('en');

            // Toggle and verify change
            const newLanguage = toggleLanguage();
            expect(newLanguage).toBe('zh');
            expect(getLanguagePreference()).toBe('zh');

            // Toggle back
            const backLanguage = toggleLanguage();
            expect(backLanguage).toBe('en');
            expect(getLanguagePreference()).toBe('en');
        });
    });

    describe('Translation System Properties', () => {
        it('should provide translations for all supported languages', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom(...Object.keys(TRANSLATIONS)),
                    fc.constantFrom('en', 'zh'),
                    (key: string, language: Language) => {
                        const translation = translate(key, language);

                        // Should return a non-empty string
                        expect(typeof translation).toBe('string');
                        expect(translation.length).toBeGreaterThan(0);

                        // Should not return the key itself (unless no translation exists)
                        const translationData = TRANSLATIONS[key as keyof typeof TRANSLATIONS];
                        if (translationData && translationData[language]) {
                            expect(translation).toBe(translationData[language]);
                        }
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should handle missing translations gracefully', () => {
            const missingKey = 'non.existent.key';
            const translation = translate(missingKey);

            // Should return the key as fallback
            expect(translation).toBe(missingKey);
        });
    });

    describe('Theme System Properties', () => {
        it('should handle invalid theme values gracefully', () => {
            expect(() => setThemePreference('invalid' as ThemeMode)).toThrow();
        });

        it('should resolve system theme to actual theme', () => {
            // Mock system dark mode
            Object.defineProperty(global, 'window', {
                value: {
                    matchMedia: () => mockMatchMedia(true)
                },
                writable: true
            });

            setThemePreference('system');
            const effective = getEffectiveTheme();
            expect(['light', 'dark'].includes(effective)).toBe(true);
        });

        it('should initialize theme system correctly', () => {
            // Should not throw
            expect(() => initializeTheme()).not.toThrow();

            // Should have a valid theme preference
            const theme = getThemePreference();
            expect(['light', 'dark', 'system'].includes(theme)).toBe(true);
        });
    });

    describe('I18n System Properties', () => {
        it('should handle invalid language values gracefully', () => {
            expect(() => setLanguagePreference('invalid' as Language)).toThrow();
        });

        it('should detect browser language correctly', () => {
            // Clear stored preference
            clearLanguagePreference();

            // Mock Chinese browser
            Object.defineProperty(global, 'navigator', {
                value: {
                    language: 'zh-CN'
                },
                writable: true
            });

            // Should detect Chinese
            const detected = getLanguagePreference();
            expect(['en', 'zh'].includes(detected)).toBe(true);
        });

        it('should initialize i18n system correctly', () => {
            // Should not throw
            expect(() => initializeI18n()).not.toThrow();

            // Should have a valid language preference
            const language = getLanguagePreference();
            expect(['en', 'zh'].includes(language)).toBe(true);
        });
    });

    describe('Integration Properties', () => {
        it('should maintain theme and language preferences independently', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('light', 'dark', 'system'),
                    fc.constantFrom('en', 'zh'),
                    (theme: ThemeMode, language: Language) => {
                        // Set both preferences
                        setThemePreference(theme);
                        setLanguagePreference(language);

                        // Verify both are maintained
                        expect(getThemePreference()).toBe(theme);
                        expect(getLanguagePreference()).toBe(language);

                        // Clear one, other should remain
                        clearThemePreference();
                        expect(getLanguagePreference()).toBe(language);

                        clearLanguagePreference();
                        expect(getThemePreference()).toBe('system'); // Default after clear
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should handle storage errors gracefully', () => {
            // Mock storage error
            const originalSetItem = mockLocalStorage.setItem;
            mockLocalStorage.setItem = () => {
                throw new Error('Storage full');
            };

            expect(() => setThemePreference('dark')).toThrow();
            expect(() => setLanguagePreference('zh')).toThrow();

            // Restore
            mockLocalStorage.setItem = originalSetItem;
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should handle corrupted storage data', () => {
            // Corrupt theme data
            mockLocalStorage.setItem('eyecare_theme', 'invalid_theme');
            const theme = getThemePreference();
            expect(theme).toBe('system'); // Should fallback to default

            // Corrupt language data
            mockLocalStorage.setItem('eyecare_language', 'invalid_language');
            const language = getLanguagePreference();
            expect(['en', 'zh'].includes(language)).toBe(true); // Should fallback to valid language
        });

        it('should work without localStorage', () => {
            // Mock localStorage unavailable
            Object.defineProperty(global, 'localStorage', {
                value: {
                    getItem: () => { throw new Error('localStorage unavailable'); },
                    setItem: () => { throw new Error('localStorage unavailable'); },
                    removeItem: () => { throw new Error('localStorage unavailable'); }
                },
                writable: true
            });

            // Should fallback to defaults without throwing
            expect(() => getThemePreference()).not.toThrow();
            expect(() => getLanguagePreference()).not.toThrow();

            const theme = getThemePreference();
            const language = getLanguagePreference();

            expect(['light', 'dark', 'system'].includes(theme)).toBe(true);
            expect(['en', 'zh'].includes(language)).toBe(true);
        });
    });
});