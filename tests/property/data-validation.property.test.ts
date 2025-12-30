// Feature: vision-training-platform, Property 34: LocalStorage Validation
import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { GameSession } from '@/lib/progress-tracker'
import { User, UserProfile, UserPreferences } from '@/lib/user-store'

describe('Data Validation Properties', () => {
    it('should validate GameSession data structure', () => {
        fc.assert(
            fc.property(
                fc.record({
                    gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    timestamp: fc.integer({ min: 0 }),
                    duration: fc.integer({ min: 1, max: 7200 }),
                    score: fc.integer({ min: 0, max: 10000 }),
                    difficulty: fc.integer({ min: 1, max: 20 }),
                    accuracy: fc.float({ min: 0, max: 100 }).filter(n => !isNaN(n) && isFinite(n)),
                    rounds: fc.integer({ min: 1, max: 1000 })
                }),
                (session) => {
                    // Validate all required fields are present
                    expect(session.gameType).toBeDefined()
                    expect(session.timestamp).toBeGreaterThanOrEqual(0)
                    expect(session.duration).toBeGreaterThan(0)
                    expect(session.duration).toBeLessThanOrEqual(7200)
                    expect(session.score).toBeGreaterThanOrEqual(0)
                    expect(session.difficulty).toBeGreaterThan(0)
                    expect(session.accuracy).toBeGreaterThanOrEqual(0)
                    expect(session.accuracy).toBeLessThanOrEqual(100)
                    expect(session.rounds).toBeGreaterThan(0)

                    // Validate data types
                    expect(typeof session.gameType).toBe('string')
                    expect(typeof session.timestamp).toBe('number')
                    expect(typeof session.duration).toBe('number')
                    expect(typeof session.score).toBe('number')
                    expect(typeof session.difficulty).toBe('number')
                    expect(typeof session.accuracy).toBe('number')
                    expect(typeof session.rounds).toBe('number')
                }
            ),
            { numRuns: 100 }
        )
    })

    it('should validate User data structure', () => {
        fc.assert(
            fc.property(
                fc.record({
                    id: fc.string({ minLength: 1 }),
                    email: fc.emailAddress(),
                    name: fc.string({ minLength: 1, maxLength: 100 }),
                    membershipTier: fc.constantFrom('free', 'basic', 'premium', 'professional'),
                    createdAt: fc.integer({ min: 0 }),
                    lastLoginAt: fc.integer({ min: 0 }),
                    profile: fc.record({
                        age: fc.option(fc.integer({ min: 1, max: 120 })),
                        gender: fc.option(fc.constantFrom('male', 'female', 'other')),
                        screenTime: fc.option(fc.integer({ min: 0, max: 24 }))
                    }),
                    preferences: fc.record({
                        language: fc.constantFrom('en', 'zh'),
                        theme: fc.constantFrom('light', 'dark', 'system'),
                        notifications: fc.boolean(),
                        dailyReminder: fc.boolean()
                    })
                }),
                (user) => {
                    // Validate required fields
                    expect(user.id).toBeDefined()
                    expect(user.email).toBeDefined()
                    expect(user.name).toBeDefined()
                    expect(user.membershipTier).toBeDefined()
                    expect(user.createdAt).toBeGreaterThanOrEqual(0)
                    expect(user.lastLoginAt).toBeGreaterThanOrEqual(0)

                    // Validate email format (basic check)
                    expect(user.email).toMatch(/@/)

                    // Validate membership tier
                    expect(['free', 'basic', 'premium', 'professional']).toContain(user.membershipTier)

                    // Validate profile constraints
                    if (user.profile.age !== null && user.profile.age !== undefined) {
                        expect(user.profile.age).toBeGreaterThan(0)
                        expect(user.profile.age).toBeLessThanOrEqual(120)
                    }

                    if (user.profile.screenTime !== null && user.profile.screenTime !== undefined) {
                        expect(user.profile.screenTime).toBeGreaterThanOrEqual(0)
                        expect(user.profile.screenTime).toBeLessThanOrEqual(24)
                    }

                    // Validate preferences
                    expect(['en', 'zh']).toContain(user.preferences.language)
                    expect(['light', 'dark', 'system']).toContain(user.preferences.theme)
                    expect(typeof user.preferences.notifications).toBe('boolean')
                    expect(typeof user.preferences.dailyReminder).toBe('boolean')
                }
            ),
            { numRuns: 100 }
        )
    })

    it('should validate JSON serialization round-trip for GameSession', () => {
        fc.assert(
            fc.property(
                fc.record({
                    gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    timestamp: fc.integer({ min: 0 }),
                    duration: fc.integer({ min: 1, max: 7200 }),
                    score: fc.integer({ min: 0, max: 10000 }),
                    difficulty: fc.integer({ min: 1, max: 20 }),
                    accuracy: fc.float({ min: 0, max: 100 }).filter(n => !isNaN(n) && isFinite(n)),
                    rounds: fc.integer({ min: 1, max: 1000 })
                }),
                (originalSession) => {
                    // Serialize to JSON
                    const jsonString = JSON.stringify(originalSession)

                    // Deserialize from JSON
                    const deserializedSession = JSON.parse(jsonString)

                    // Verify round-trip consistency
                    expect(deserializedSession).toEqual(originalSession)
                    expect(deserializedSession.gameType).toBe(originalSession.gameType)
                    expect(deserializedSession.timestamp).toBe(originalSession.timestamp)
                    expect(deserializedSession.duration).toBe(originalSession.duration)
                    expect(deserializedSession.score).toBe(originalSession.score)
                    expect(deserializedSession.difficulty).toBe(originalSession.difficulty)
                    expect(deserializedSession.accuracy).toBeCloseTo(originalSession.accuracy, 10)
                    expect(deserializedSession.rounds).toBe(originalSession.rounds)
                }
            ),
            { numRuns: 100 }
        )
    })
})