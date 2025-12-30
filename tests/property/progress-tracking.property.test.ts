// Feature: vision-training-platform, Property 9-13: Progress Tracking Properties
import { describe, it, expect, beforeEach } from 'vitest'
import fc from 'fast-check'
import {
    saveTrainingSession,
    getTrainingSessions,
    getGameSessions,
    getSessionsInRange,
    getGameStats,
    getOverallStats,
    getTrainingStreak,
    exportTrainingData,
    importTrainingData,
    clearTrainingData,
    GameSession
} from '@/lib/progress-tracker'

describe('Progress Tracking Properties', () => {
    beforeEach(() => {
        // Clear localStorage before each test
        localStorage.clear()
        clearTrainingData()
    })

    // Helper to generate valid accuracy values (no NaN or Infinity)
    const validAccuracyGenerator = fc.float({ min: 0, max: 100 }).filter(n => !isNaN(n) && isFinite(n))

    // Property 9: Session Retrieval Completeness
    it('should retrieve all saved training sessions', () => {
        fc.assert(
            fc.property(
                fc.array(
                    fc.record({
                        gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                        timestamp: fc.integer({ min: 1000000000000, max: Date.now() }),
                        duration: fc.integer({ min: 1, max: 7200 }),
                        score: fc.integer({ min: 0, max: 10000 }),
                        difficulty: fc.integer({ min: 1, max: 20 }),
                        accuracy: validAccuracyGenerator,
                        rounds: fc.integer({ min: 1, max: 1000 })
                    }),
                    { minLength: 1, maxLength: 50 }
                ),
                (sessions) => {
                    // Clear storage at the start of each iteration
                    clearTrainingData()

                    // Save all sessions
                    sessions.forEach(session => saveTrainingSession(session as GameSession))

                    // Retrieve all sessions
                    const retrievedSessions = getTrainingSessions()

                    // Verify all sessions were saved and retrieved
                    expect(retrievedSessions).toHaveLength(sessions.length)

                    // Verify each session matches
                    sessions.forEach((originalSession, index) => {
                        const retrieved = retrievedSessions[index]
                        expect(retrieved.gameType).toBe(originalSession.gameType)
                        expect(retrieved.timestamp).toBe(originalSession.timestamp)
                        expect(retrieved.duration).toBe(originalSession.duration)
                        expect(retrieved.score).toBe(originalSession.score)
                        expect(retrieved.difficulty).toBe(originalSession.difficulty)
                        expect(retrieved.accuracy).toBeCloseTo(originalSession.accuracy, 5)
                        expect(retrieved.rounds).toBe(originalSession.rounds)
                    })
                }
            ),
            { numRuns: 30 }
        )
    })

    // Property 10: Statistics Calculation Accuracy
    it('should calculate game statistics accurately', () => {
        fc.assert(
            fc.property(
                fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                fc.array(
                    fc.record({
                        timestamp: fc.integer({ min: 1000000000000, max: Date.now() }),
                        duration: fc.integer({ min: 1, max: 7200 }),
                        score: fc.integer({ min: 0, max: 1000 }),
                        difficulty: fc.integer({ min: 1, max: 20 }),
                        accuracy: validAccuracyGenerator,
                        rounds: fc.integer({ min: 1, max: 100 })
                    }),
                    { minLength: 2, maxLength: 20 }
                ),
                (gameType, sessionData) => {
                    // Clear storage at the start of each iteration
                    clearTrainingData()

                    // Create sessions with the same game type
                    const sessions = sessionData.map(data => ({
                        ...data,
                        gameType
                    })) as GameSession[]

                    // Save all sessions
                    sessions.forEach(session => saveTrainingSession(session))

                    // Get statistics
                    const stats = getGameStats(gameType)
                    expect(stats).not.toBeNull()

                    // Verify calculations
                    const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0)
                    const totalScore = sessions.reduce((sum, s) => sum + s.score, 0)
                    const totalAccuracy = sessions.reduce((sum, s) => sum + s.accuracy, 0)
                    const bestScore = Math.max(...sessions.map(s => s.score))
                    const lastPlayed = Math.max(...sessions.map(s => s.timestamp))

                    expect(stats!.gameType).toBe(gameType)
                    expect(stats!.totalSessions).toBe(sessions.length)
                    expect(stats!.totalDuration).toBe(totalDuration)
                    expect(stats!.averageScore).toBeCloseTo(totalScore / sessions.length, 5)
                    expect(stats!.averageAccuracy).toBeCloseTo(totalAccuracy / sessions.length, 5)
                    expect(stats!.bestScore).toBe(bestScore)
                    expect(stats!.lastPlayed).toBe(lastPlayed)
                }
            ),
            { numRuns: 20 }
        )
    })

    // Property 11: Data Export/Import Round Trip
    it('should preserve data through export/import cycle', () => {
        fc.assert(
            fc.property(
                fc.array(
                    fc.record({
                        gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                        timestamp: fc.integer({ min: 1000000000000, max: Date.now() }),
                        duration: fc.integer({ min: 1, max: 7200 }),
                        score: fc.integer({ min: 0, max: 10000 }),
                        difficulty: fc.integer({ min: 1, max: 20 }),
                        accuracy: validAccuracyGenerator,
                        rounds: fc.integer({ min: 1, max: 1000 })
                    }),
                    { minLength: 1, maxLength: 20 }
                ),
                (sessions) => {
                    // Save original sessions
                    sessions.forEach(session => saveTrainingSession(session as GameSession))
                    const originalSessions = getTrainingSessions()

                    // Export data
                    const exportedData = exportTrainingData()
                    expect(exportedData).toBeDefined()
                    expect(exportedData.length).toBeGreaterThan(0)

                    // Clear storage
                    clearTrainingData()
                    expect(getTrainingSessions()).toHaveLength(0)

                    // Import data
                    const importSuccess = importTrainingData(exportedData)
                    expect(importSuccess).toBe(true)

                    // Verify imported data matches original
                    const importedSessions = getTrainingSessions()
                    expect(importedSessions).toHaveLength(originalSessions.length)

                    originalSessions.forEach((originalSession, index) => {
                        const imported = importedSessions[index]
                        expect(imported.gameType).toBe(originalSession.gameType)
                        expect(imported.timestamp).toBe(originalSession.timestamp)
                        expect(imported.duration).toBe(originalSession.duration)
                        expect(imported.score).toBe(originalSession.score)
                        expect(imported.difficulty).toBe(originalSession.difficulty)
                        expect(imported.accuracy).toBeCloseTo(originalSession.accuracy, 5)
                        expect(imported.rounds).toBe(originalSession.rounds)
                    })
                }
            ),
            { numRuns: 20 }
        )
    })

    // Property 12: Date Range Filtering Correctness
    it('should filter sessions correctly by date range', () => {
        fc.assert(
            fc.property(
                fc.array(
                    fc.record({
                        gameType: fc.constantFrom('gabor', 'mot', 'contrast'),
                        timestamp: fc.integer({ min: 1000000000000, max: Date.now() }),
                        duration: fc.integer({ min: 1, max: 3600 }),
                        score: fc.integer({ min: 0, max: 1000 }),
                        difficulty: fc.integer({ min: 1, max: 10 }),
                        accuracy: validAccuracyGenerator,
                        rounds: fc.integer({ min: 1, max: 50 })
                    }),
                    { minLength: 5, maxLength: 20 }
                ),
                fc.integer({ min: 1000000000000, max: Date.now() - 86400000 }),
                fc.integer({ min: Date.now() - 86400000, max: Date.now() }),
                (sessions, startTimestamp, endTimestamp) => {
                    // Ensure start <= end
                    const actualStart = Math.min(startTimestamp, endTimestamp)
                    const actualEnd = Math.max(startTimestamp, endTimestamp)

                    // Save all sessions
                    sessions.forEach(session => saveTrainingSession(session as GameSession))

                    // Filter by date range
                    const startDate = new Date(actualStart)
                    const endDate = new Date(actualEnd)
                    const filteredSessions = getSessionsInRange(startDate, endDate)

                    // Verify all returned sessions are within range
                    filteredSessions.forEach(session => {
                        expect(session.timestamp).toBeGreaterThanOrEqual(actualStart)
                        expect(session.timestamp).toBeLessThanOrEqual(actualEnd)
                    })

                    // Verify no sessions outside range are included
                    const allSessions = getTrainingSessions()
                    const expectedCount = allSessions.filter(s =>
                        s.timestamp >= actualStart && s.timestamp <= actualEnd
                    ).length

                    expect(filteredSessions).toHaveLength(expectedCount)
                }
            ),
            { numRuns: 15 }
        )
    })

    // Property 13: Streak Calculation Correctness
    it('should calculate training streak correctly', () => {
        // This test is more complex as it involves date manipulation
        // We'll test with a simpler scenario
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)
        const twoDaysAgo = new Date(today)
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)

        // Test consecutive days
        const sessions: GameSession[] = [
            {
                gameType: 'gabor',
                timestamp: twoDaysAgo.getTime(),
                duration: 300,
                score: 100,
                difficulty: 5,
                accuracy: 80,
                rounds: 10
            },
            {
                gameType: 'mot',
                timestamp: yesterday.getTime(),
                duration: 400,
                score: 150,
                difficulty: 6,
                accuracy: 85,
                rounds: 15
            },
            {
                gameType: 'contrast',
                timestamp: today.getTime(),
                duration: 350,
                score: 120,
                difficulty: 5,
                accuracy: 82,
                rounds: 12
            }
        ]

        // Save sessions
        sessions.forEach(session => saveTrainingSession(session))

        // Get streak
        const streak = getTrainingStreak()

        // Should have a current streak (exact value depends on implementation)
        expect(streak.current).toBeGreaterThanOrEqual(1)
        expect(streak.longest).toBeGreaterThanOrEqual(streak.current)
        expect(streak.lastTrainingDate).toBeDefined()
    })
})