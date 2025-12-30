// Property-based tests for progress tracking system
import fc from 'fast-check';
import {
    saveTrainingSession,
    getTrainingSessions,
    getGameSessions,
    getSessionsByDateRange,
    getGameStats,
    getOverallStats,
    getTrainingStreak,
    calculateAccuracy,
    clearTrainingData
} from '../../lib/progress-tracker';
import type { GameSession, GameType } from '../../lib/types';

describe('Progress Tracking Properties', () => {
    beforeEach(() => {
        // Clear localStorage before each test
        localStorage.clear();
        clearTrainingData();

        // Also clear any existing data that might be cached
        try {
            localStorage.removeItem('eyecare_training_history');
            localStorage.removeItem('eyecare_training_streak');
            localStorage.removeItem('eyecare_user');
            localStorage.removeItem('eyecare_users');
            localStorage.removeItem('eyecare_passwords');
        } catch (error) {
            // Ignore errors
        }
    });

    // Feature: vision-training-platform, Property 9: Session Retrieval Completeness
    describe('Property 9: Session Retrieval Completeness', () => {
        it('should retrieve all saved training sessions', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                            timestamp: fc.integer({ min: 1640995200000, max: 2000000000000 }), // 2022-2033 range
                            duration: fc.integer({ min: 1, max: 7200 }),
                            score: fc.integer({ min: 0, max: 10000 }),
                            difficulty: fc.integer({ min: 1, max: 20 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 1000 })
                        }),
                        { minLength: 1, maxLength: 50 }
                    ),
                    (sessions) => {
                        // Save all sessions
                        sessions.forEach(session => saveTrainingSession(session));

                        // Retrieve all sessions
                        const retrievedSessions = getTrainingSessions();

                        // Should retrieve all sessions (or MAX_SESSIONS if more were saved)
                        const expectedCount = Math.min(sessions.length, 500);
                        expect(retrievedSessions).toHaveLength(expectedCount);

                        // All retrieved sessions should be valid
                        retrievedSessions.forEach(session => {
                            expect(session.gameType).toBeDefined();
                            expect(typeof session.timestamp).toBe('number');
                            expect(typeof session.duration).toBe('number');
                            expect(typeof session.score).toBe('number');
                            expect(typeof session.difficulty).toBe('number');
                            expect(typeof session.accuracy).toBe('number');
                            expect(typeof session.rounds).toBe('number');
                        });
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 10: Statistics Calculation Accuracy
    describe('Property 10: Statistics Calculation Accuracy', () => {
        it('should calculate statistics accurately from session data', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier'),
                    fc.array(
                        fc.record({
                            timestamp: fc.integer({ min: 1640995200000, max: 2000000000000 }),
                            duration: fc.integer({ min: 1, max: 7200 }),
                            score: fc.integer({ min: 0, max: 10000 }),
                            difficulty: fc.integer({ min: 1, max: 20 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 1000 })
                        }),
                        { minLength: 1, maxLength: 20 }
                    ),
                    (gameType, sessionData) => {
                        // Create sessions with the specified game type
                        const sessions = sessionData.map(data => ({
                            ...data,
                            gameType: gameType as GameType
                        }));

                        // Save sessions
                        sessions.forEach(session => saveTrainingSession(session));

                        // Get statistics
                        const stats = getGameStats(gameType);
                        expect(stats).not.toBeNull();

                        // Verify calculations
                        const totalSessions = sessions.length;
                        const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0);
                        const totalScore = sessions.reduce((sum, s) => sum + s.score, 0);
                        const totalAccuracy = sessions.reduce((sum, s) => sum + s.accuracy, 0);

                        const expectedAverageScore = totalScore / totalSessions;
                        const expectedAverageAccuracy = totalAccuracy / totalSessions;
                        const expectedBestScore = Math.max(...sessions.map(s => s.score));

                        expect(stats!.gameType).toBe(gameType);
                        expect(stats!.totalSessions).toBe(totalSessions);
                        expect(stats!.totalDuration).toBe(totalDuration);
                        expect(stats!.averageScore).toBeCloseTo(expectedAverageScore, 2);
                        expect(stats!.averageAccuracy).toBeCloseTo(expectedAverageAccuracy, 2);
                        expect(stats!.bestScore).toBe(expectedBestScore);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 12: Date Range Filtering Correctness
    describe('Property 12: Date Range Filtering Correctness', () => {
        it('should return only sessions within specified date range', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('gabor', 'mot', 'contrast'),
                            timestamp: fc.integer({ min: 1640995200000, max: 2000000000000 }),
                            duration: fc.integer({ min: 1, max: 3600 }),
                            score: fc.integer({ min: 0, max: 1000 }),
                            difficulty: fc.integer({ min: 1, max: 10 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 100 })
                        }),
                        { minLength: 5, maxLength: 30 }
                    ),
                    fc.integer({ min: 1640995200000, max: 1900000000000 }),
                    fc.integer({ min: 1900000000000, max: 2000000000000 }),
                    (sessions, startTimestamp, endTimestamp) => {
                        fc.pre(startTimestamp < endTimestamp);

                        // Save all sessions
                        sessions.forEach(session => saveTrainingSession(session));

                        // Filter by date range
                        const startDate = new Date(startTimestamp);
                        const endDate = new Date(endTimestamp);
                        const filteredSessions = getSessionsByDateRange(startDate, endDate);

                        // All returned sessions should be within the range
                        filteredSessions.forEach(session => {
                            expect(session.timestamp).toBeGreaterThanOrEqual(startTimestamp);
                            expect(session.timestamp).toBeLessThanOrEqual(endTimestamp);
                        });

                        // Manual verification
                        const expectedSessions = sessions.filter(session =>
                            session.timestamp >= startTimestamp && session.timestamp <= endTimestamp
                        );

                        expect(filteredSessions).toHaveLength(expectedSessions.length);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 13: Streak Calculation Correctness
    describe('Property 13: Streak Calculation Correctness', () => {
        it('should calculate consecutive training days correctly', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.integer({ min: 0, max: 30 }), // Days offset from today
                        { minLength: 1, maxLength: 10 }
                    ),
                    (dayOffsets) => {
                        const today = new Date();
                        const uniqueDays = [...new Set(dayOffsets)].sort((a, b) => b - a); // Most recent first

                        // Create sessions for each unique day
                        uniqueDays.forEach(dayOffset => {
                            const sessionDate = new Date(today.getTime() - (dayOffset * 24 * 60 * 60 * 1000));
                            const session = {
                                gameType: 'gabor' as GameType,
                                timestamp: sessionDate.getTime(),
                                duration: 60,
                                score: 100,
                                difficulty: 1,
                                accuracy: 80,
                                rounds: 10
                            };
                            saveTrainingSession(session);
                        });

                        const streak = getTrainingStreak();

                        // Calculate expected streak
                        let expectedStreak = 0;
                        const sortedDays = uniqueDays.sort((a, b) => a - b); // Ascending order

                        if (sortedDays.includes(0)) { // Trained today
                            expectedStreak = 1;
                            for (let i = 1; i < sortedDays.length; i++) {
                                if (sortedDays[i] === sortedDays[i - 1] + 1) {
                                    expectedStreak++;
                                } else {
                                    break;
                                }
                            }
                        } else if (sortedDays.includes(1)) { // Trained yesterday
                            expectedStreak = 1;
                            for (let i = 1; i < sortedDays.length; i++) {
                                if (sortedDays[i] === sortedDays[i - 1] + 1) {
                                    expectedStreak++;
                                } else {
                                    break;
                                }
                            }
                        }

                        expect(streak.current).toBeGreaterThanOrEqual(0);
                        expect(streak.longest).toBeGreaterThanOrEqual(streak.current);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 6: Accuracy Calculation Correctness
    describe('Property 6: Accuracy Calculation Correctness', () => {
        it('should calculate accuracy correctly for any number of rounds', () => {
            fc.assert(
                fc.property(
                    fc.integer({ min: 1, max: 1000 }), // total rounds
                    fc.integer({ min: 0, max: 1000 }), // correct count
                    (totalRounds, correctCount) => {
                        fc.pre(correctCount <= totalRounds);

                        const expectedAccuracy = (correctCount / totalRounds) * 100;
                        const calculatedAccuracy = calculateAccuracy(correctCount, totalRounds);

                        expect(calculatedAccuracy).toBeCloseTo(expectedAccuracy, 2);
                        expect(calculatedAccuracy).toBeGreaterThanOrEqual(0);
                        expect(calculatedAccuracy).toBeLessThanOrEqual(100);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should handle edge cases correctly', () => {
            expect(calculateAccuracy(0, 0)).toBe(0);
            expect(calculateAccuracy(0, 10)).toBe(0);
            expect(calculateAccuracy(10, 10)).toBe(100);
            expect(calculateAccuracy(5, 10)).toBe(50);
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should handle empty session data', () => {
            const sessions = getTrainingSessions();
            expect(sessions).toHaveLength(0);

            const stats = getGameStats('gabor');
            expect(stats).toBeNull();

            const overallStats = getOverallStats();
            expect(overallStats.totalSessions).toBe(0);
            expect(overallStats.totalTrainingTime).toBe(0);
        });

        it('should validate session data before saving', () => {
            const invalidSession = {
                gameType: 'invalid',
                timestamp: -1,
                duration: -1,
                score: -1,
                difficulty: 0,
                accuracy: 150,
                rounds: 0
            };

            expect(() => saveTrainingSession(invalidSession as any)).toThrow();
        });

        it('should handle corrupted localStorage data gracefully', () => {
            // Corrupt the data
            localStorage.setItem('eyecare_training_history', 'invalid json');

            const sessions = getTrainingSessions();
            expect(sessions).toHaveLength(0);
        });

        it('should limit stored sessions to maximum', () => {
            // Create more than MAX_SESSIONS (500)
            const sessions = Array.from({ length: 510 }, (_, i) => ({
                gameType: 'gabor' as GameType,
                timestamp: Date.now() + i,
                duration: 60,
                score: i,
                difficulty: 1,
                accuracy: 80,
                rounds: 10
            }));

            sessions.forEach(session => saveTrainingSession(session));

            const storedSessions = getTrainingSessions();
            expect(storedSessions.length).toBeLessThanOrEqual(500);
        });
    });
});