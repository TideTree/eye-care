// Property-based tests for data export/import functionality
import fc from 'fast-check';
import {
    saveTrainingSession,
    getTrainingSessions,
    exportTrainingData,
    importTrainingData,
    clearTrainingData
} from '../../lib/progress-tracker';
import type { GameSession, GameType } from '../../lib/types';

describe('Data Export/Import Properties', () => {
    beforeEach(() => {
        clearTrainingData();
        localStorage.clear();
    });

    // Feature: vision-training-platform, Property 11: Data Export/Import Round Trip
    describe('Property 11: Data Export/Import Round Trip', () => {
        it('should preserve data through export/import cycle', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier'),
                            timestamp: fc.integer({ min: 1640995200000, max: 2000000000000 }),
                            duration: fc.integer({ min: 1, max: 3600 }),
                            score: fc.integer({ min: 0, max: 1000 }),
                            difficulty: fc.integer({ min: 1, max: 10 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 100 })
                        }),
                        { minLength: 1, maxLength: 20 }
                    ),
                    (sessions) => {
                        // Clear data first
                        clearTrainingData();
                        localStorage.clear();

                        // Save sessions
                        sessions.forEach(session => saveTrainingSession(session));

                        // Get original sessions
                        const originalSessions = getTrainingSessions();

                        // Export data
                        const exportedData = exportTrainingData();
                        expect(exportedData).toBeDefined();
                        expect(typeof exportedData).toBe('string');

                        // Clear storage
                        clearTrainingData();

                        // Verify data is cleared
                        expect(getTrainingSessions()).toHaveLength(0);

                        // Import data
                        const importSuccess = importTrainingData(exportedData);
                        expect(importSuccess).toBe(true);

                        // Verify imported data matches original
                        const importedSessions = getTrainingSessions();
                        expect(importedSessions).toHaveLength(originalSessions.length);

                        // Check that all original sessions are present
                        originalSessions.forEach(originalSession => {
                            const matchingSession = importedSessions.find(imported =>
                                imported.timestamp === originalSession.timestamp &&
                                imported.gameType === originalSession.gameType
                            );
                            expect(matchingSession).toBeDefined();
                            expect(matchingSession!.score).toBe(originalSession.score);
                            expect(matchingSession!.accuracy).toBe(originalSession.accuracy);
                            expect(matchingSession!.duration).toBe(originalSession.duration);
                        });
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should handle empty data export/import', () => {
            clearTrainingData();

            // Export empty data
            const exportedData = exportTrainingData();
            expect(exportedData).toBeDefined();

            // Parse to verify structure
            const parsed = JSON.parse(exportedData);
            expect(parsed.sessions).toEqual([]);
            expect(parsed.version).toBe('1.0');
            expect(typeof parsed.exportedAt).toBe('number');

            // Import should succeed
            const importSuccess = importTrainingData(exportedData);
            expect(importSuccess).toBe(true);

            // Should still be empty
            expect(getTrainingSessions()).toHaveLength(0);
        });

        it('should merge data when importing into existing sessions', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('gabor', 'mot'),
                            timestamp: fc.integer({ min: 1640995200000, max: 1800000000000 }),
                            duration: fc.integer({ min: 1, max: 1800 }),
                            score: fc.integer({ min: 0, max: 500 }),
                            difficulty: fc.integer({ min: 1, max: 5 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 50 })
                        }),
                        { minLength: 1, maxLength: 10 }
                    ),
                    fc.array(
                        fc.record({
                            gameType: fc.constantFrom('contrast', 'vernier'),
                            timestamp: fc.integer({ min: 1800000000000, max: 2000000000000 }),
                            duration: fc.integer({ min: 1, max: 1800 }),
                            score: fc.integer({ min: 0, max: 500 }),
                            difficulty: fc.integer({ min: 1, max: 5 }),
                            accuracy: fc.float({ min: 0, max: 100 }),
                            rounds: fc.integer({ min: 1, max: 50 })
                        }),
                        { minLength: 1, maxLength: 10 }
                    ),
                    (existingSessions, newSessions) => {
                        // Clear and add existing sessions
                        clearTrainingData();
                        existingSessions.forEach(session => saveTrainingSession(session));

                        const existingCount = getTrainingSessions().length;

                        // Create export data for new sessions
                        clearTrainingData();
                        newSessions.forEach(session => saveTrainingSession(session));
                        const exportData = exportTrainingData();

                        // Restore existing sessions
                        clearTrainingData();
                        existingSessions.forEach(session => saveTrainingSession(session));

                        // Import new sessions
                        const importSuccess = importTrainingData(exportData);
                        expect(importSuccess).toBe(true);

                        // Should have both sets of sessions
                        const allSessions = getTrainingSessions();
                        expect(allSessions.length).toBe(existingCount + newSessions.length);
                    }
                ),
                { numRuns: 20 }
            );
        });

        it('should reject invalid import data', () => {
            const invalidDataSets = [
                'invalid json',
                '{}',
                '{"version": "1.0"}',
                '{"sessions": "not an array", "version": "1.0"}',
                '{"sessions": [{"invalid": "session"}], "version": "1.0"}'
            ];

            invalidDataSets.forEach(invalidData => {
                const result = importTrainingData(invalidData);
                expect(result).toBe(false);
            });
        });

        it('should handle duplicate sessions during import', () => {
            const session = {
                gameType: 'gabor' as GameType,
                timestamp: 1640995200000,
                duration: 60,
                score: 100,
                difficulty: 1,
                accuracy: 80,
                rounds: 10
            };

            // Add session
            clearTrainingData();
            saveTrainingSession(session);

            // Export data
            const exportData = exportTrainingData();

            // Import same data (should not create duplicates)
            const importSuccess = importTrainingData(exportData);
            expect(importSuccess).toBe(true);

            // Should still have only one session
            const sessions = getTrainingSessions();
            expect(sessions).toHaveLength(1);
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should handle export with corrupted localStorage', () => {
            // Corrupt the training history
            localStorage.setItem('eyecare_training_history', 'invalid json');

            // Export should still work (returns empty data)
            const exportData = exportTrainingData();
            const parsed = JSON.parse(exportData);
            expect(parsed.sessions).toEqual([]);
        });

        it('should validate export data structure', () => {
            const session = {
                gameType: 'gabor' as GameType,
                timestamp: Date.now(),
                duration: 60,
                score: 100,
                difficulty: 1,
                accuracy: 80,
                rounds: 10
            };

            saveTrainingSession(session);
            const exportData = exportTrainingData();
            const parsed = JSON.parse(exportData);

            expect(parsed).toHaveProperty('sessions');
            expect(parsed).toHaveProperty('streak');
            expect(parsed).toHaveProperty('exportedAt');
            expect(parsed).toHaveProperty('version');
            expect(Array.isArray(parsed.sessions)).toBe(true);
            expect(typeof parsed.exportedAt).toBe('number');
            expect(parsed.version).toBe('1.0');
        });
    });
});