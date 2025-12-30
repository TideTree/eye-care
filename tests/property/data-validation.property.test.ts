// Property-based tests for data validation
import fc from 'fast-check';
import {
    validateUser,
    validateGameSession,
    validateTestResult,
    validateTrainingStreak,
    validateCalibrationData,
    validateLocalStorageData
} from '../../lib/validation';
import type { User, GameSession, TestResult, TrainingStreak, CalibrationData } from '../../lib/types';

describe('Data Validation Properties', () => {
    // Feature: vision-training-platform, Property 34: LocalStorage Validation
    describe('Property 34: LocalStorage Validation', () => {
        it('should validate data before storing to LocalStorage', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                        timestamp: fc.integer({ min: 1 }),
                        duration: fc.integer({ min: 1, max: 7200 }),
                        score: fc.integer({ min: 0, max: 10000 }),
                        difficulty: fc.integer({ min: 1, max: 20 }),
                        accuracy: fc.float({ min: 0, max: 100 }),
                        rounds: fc.integer({ min: 1, max: 1000 }),
                        metadata: fc.option(fc.dictionary(fc.string(), fc.anything()))
                    }),
                    (session) => {
                        const validation = validateLocalStorageData('eyecare_training_history', [session]);
                        expect(validation.isValid).toBe(true);
                        expect(validation.errors).toHaveLength(0);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should reject invalid game session data', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        gameType: fc.string().filter(s => !['gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'].includes(s)),
                        timestamp: fc.integer({ min: 1 }),
                        duration: fc.integer({ min: 1 }),
                        score: fc.integer({ min: 0 }),
                        difficulty: fc.integer({ min: 1 }),
                        accuracy: fc.float({ min: 0, max: 100 }),
                        rounds: fc.integer({ min: 1 })
                    }),
                    (invalidSession) => {
                        const validation = validateGameSession(invalidSession);
                        expect(validation.isValid).toBe(false);
                        expect(validation.errors.length).toBeGreaterThan(0);
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should validate user data structure', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        id: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                        email: fc.emailAddress(),
                        name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                        membershipTier: fc.constantFrom('free', 'basic', 'premium', 'professional'),
                        createdAt: fc.integer({ min: 1 }),
                        lastLoginAt: fc.integer({ min: 1 }),
                        profile: fc.record({
                            age: fc.option(fc.integer({ min: 0, max: 150 })),
                            gender: fc.option(fc.constantFrom('male', 'female', 'other')),
                            screenTime: fc.option(fc.integer({ min: 0 })),
                            wearGlasses: fc.option(fc.boolean())
                        }),
                        preferences: fc.record({
                            language: fc.constantFrom('en', 'zh'),
                            theme: fc.constantFrom('light', 'dark', 'system'),
                            notifications: fc.boolean(),
                            dailyReminder: fc.boolean()
                        })
                    }),
                    (user) => {
                        const validation = validateUser(user);
                        expect(validation.isValid).toBe(true);
                        expect(validation.errors).toHaveLength(0);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should validate calibration data', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        pixelsPerMm: fc.float({ min: Math.fround(0.1), max: Math.fround(100) }),
                        calibratedAt: fc.integer({ min: 1 }),
                        deviceInfo: fc.string({ minLength: 1 })
                    }),
                    (calibration) => {
                        const validation = validateCalibrationData(calibration);
                        expect(validation.isValid).toBe(true);
                        expect(validation.errors).toHaveLength(0);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should validate training streak data', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        current: fc.integer({ min: 0, max: 365 }),
                        longest: fc.integer({ min: 0, max: 365 }),
                        lastTrainingDate: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-12-31') })
                            .map(d => d.toISOString().split('T')[0])
                    }),
                    (streak) => {
                        const validation = validateTrainingStreak(streak);
                        expect(validation.isValid).toBe(true);
                        expect(validation.errors).toHaveLength(0);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should handle array length limits', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('gabor', 'mot', 'contrast'),
                            timestamp: fc.integer({ min: 1 }),
                            duration: fc.integer({ min: 1 }),
                            score: fc.integer({ min: 0 }),
                            difficulty: fc.integer({ min: 1 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1 })
                        }),
                        { minLength: 501, maxLength: 600 }
                    ),
                    (largeSessions) => {
                        const validation = validateLocalStorageData('eyecare_training_history', largeSessions);
                        expect(validation.isValid).toBe(false);
                        expect(validation.errors.some(e => e.includes('exceed 500'))).toBe(true);
                    }
                ),
                { numRuns: 20 }
            );
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should reject null or undefined data', () => {
            expect(validateUser(null).isValid).toBe(false);
            expect(validateUser(undefined).isValid).toBe(false);
            expect(validateGameSession(null).isValid).toBe(false);
            expect(validateGameSession(undefined).isValid).toBe(false);
        });

        it('should reject non-object data', () => {
            expect(validateUser('string').isValid).toBe(false);
            expect(validateUser(123).isValid).toBe(false);
            expect(validateGameSession([]).isValid).toBe(false);
            expect(validateGameSession(true).isValid).toBe(false);
        });

        it('should validate accuracy bounds strictly', () => {
            const invalidSession = {
                gameType: 'gabor',
                timestamp: Date.now(),
                duration: 60,
                score: 100,
                difficulty: 1,
                accuracy: 101, // Invalid: > 100
                rounds: 10
            };
            expect(validateGameSession(invalidSession).isValid).toBe(false);

            const invalidSession2 = {
                ...invalidSession,
                accuracy: -1 // Invalid: < 0
            };
            expect(validateGameSession(invalidSession2).isValid).toBe(false);
        });

        it('should validate email format strictly', () => {
            const invalidEmails = ['invalid', '@domain.com', 'user@', 'user@domain', ''];
            invalidEmails.forEach(email => {
                const user = {
                    id: '1',
                    email,
                    name: 'Test',
                    membershipTier: 'free' as const,
                    createdAt: Date.now(),
                    lastLoginAt: Date.now(),
                    profile: {},
                    preferences: {
                        language: 'en' as const,
                        theme: 'light' as const,
                        notifications: true,
                        dailyReminder: false
                    }
                };
                expect(validateUser(user).isValid).toBe(false);
            });
        });
    });
});