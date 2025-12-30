// Feature: vision-training-platform, Property 1-4: User Management Properties
import { describe, it, expect, beforeEach } from 'vitest'
import fc from 'fast-check'
import {
    createUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    updateUser,
    upgradeMembership,
    checkMembershipStatus
} from '@/lib/user-store'

describe('User Management Properties', () => {
    beforeEach(() => {
        // Clear localStorage before each test
        localStorage.clear()
    })

    // Helper to generate valid names (no whitespace-only)
    const validNameGenerator = fc.string({ minLength: 1, maxLength: 50 })
        .filter(s => s.trim().length > 0)
        .map(s => s.trim() || 'TestUser')

    // Helper to generate valid passwords (no whitespace-only, min 6 chars after trim)
    const validPasswordGenerator = fc.string({ minLength: 6, maxLength: 50 })
        .filter(s => s.trim().length >= 6)

    // Property 1: User Creation Completeness
    it('should create complete user objects with all required fields', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                (email, name, password) => {
                    const user = createUser(email, name, password)

                    // Validate all required fields are populated
                    expect(user.id).toBeDefined()
                    expect(user.id).toMatch(/^\d+-[a-z0-9]+$/) // timestamp-randomstring format
                    expect(user.email).toBe(email.trim())
                    expect(user.name).toBe(name)
                    expect(user.membershipTier).toBe('free')
                    expect(user.createdAt).toBeGreaterThan(0)
                    expect(user.lastLoginAt).toBeGreaterThan(0)
                    expect(user.profile).toBeDefined()
                    expect(user.preferences).toBeDefined()
                    expect(user.preferences.language).toBe('zh')
                    expect(user.preferences.theme).toBe('system')
                    expect(user.preferences.notifications).toBe(true)
                    expect(user.preferences.dailyReminder).toBe(false)
                }
            ),
            { numRuns: 50 }
        )
    })

    // Property 2: Authentication Round Trip
    it('should authenticate users with correct credentials', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                (email, name, password) => {
                    // Create user
                    const originalUser = createUser(email, name, password)

                    // Clear current session
                    logoutUser()

                    // Login with correct credentials
                    const loggedInUser = loginUser(email.trim(), password)

                    // Verify authentication succeeded
                    expect(loggedInUser).not.toBeNull()
                    expect(loggedInUser!.id).toBe(originalUser.id)
                    expect(loggedInUser!.email).toBe(originalUser.email)
                    expect(loggedInUser!.name).toBe(originalUser.name)
                    expect(loggedInUser!.membershipTier).toBe(originalUser.membershipTier)

                    // Verify lastLoginAt was updated
                    expect(loggedInUser!.lastLoginAt).toBeGreaterThanOrEqual(originalUser.lastLoginAt)
                }
            ),
            { numRuns: 50 }
        )
    })

    // Property 3: Session Persistence
    it('should persist user data in localStorage and retrieve it correctly', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                (email, name, password) => {
                    // Create user
                    const originalUser = createUser(email, name, password)

                    // Retrieve user from localStorage
                    const retrievedUser = getCurrentUser()

                    // Verify data matches
                    expect(retrievedUser).not.toBeNull()
                    expect(retrievedUser!.id).toBe(originalUser.id)
                    expect(retrievedUser!.email).toBe(originalUser.email)
                    expect(retrievedUser!.name).toBe(originalUser.name)
                    expect(retrievedUser!.membershipTier).toBe(originalUser.membershipTier)
                    expect(retrievedUser!.createdAt).toBe(originalUser.createdAt)
                    expect(retrievedUser!.lastLoginAt).toBe(originalUser.lastLoginAt)
                    expect(retrievedUser!.profile).toEqual(originalUser.profile)
                    expect(retrievedUser!.preferences).toEqual(originalUser.preferences)
                }
            ),
            { numRuns: 50 }
        )
    })

    // Property 4: Logout Cleanup
    it('should clear all session data when logging out', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                (email, name, password) => {
                    // Create and login user
                    createUser(email, name, password)
                    const loggedInUser = loginUser(email.trim(), password)
                    expect(loggedInUser).not.toBeNull()

                    // Logout
                    logoutUser()

                    // Verify session is cleared
                    const currentUser = getCurrentUser()
                    expect(currentUser).toBeNull()

                    // Verify localStorage is cleared
                    expect(localStorage.getItem('eyecare_user')).toBeNull()
                    expect(localStorage.getItem('eyecare_user_auth')).toBeNull()
                }
            ),
            { numRuns: 50 }
        )
    })

    // Property 22: Feature Unlocking
    it('should unlock features based on membership tier', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                fc.constantFrom('basic', 'premium', 'professional'),
                fc.integer({ min: 1, max: 365 }),
                (email, name, password, tier, days) => {
                    // Create user
                    createUser(email, name, password)

                    // Upgrade membership
                    const upgradedUser = upgradeMembership(tier, days)
                    expect(upgradedUser).not.toBeNull()
                    expect(upgradedUser!.membershipTier).toBe(tier)
                    expect(upgradedUser!.membershipExpiry).toBeGreaterThan(Date.now())

                    // Check membership status
                    const status = checkMembershipStatus()
                    expect(status.isActive).toBe(true)
                    expect(status.tier).toBe(tier)
                    expect(status.daysRemaining).toBeGreaterThan(0)
                    expect(status.daysRemaining).toBeLessThanOrEqual(days)
                }
            ),
            { numRuns: 30 }
        )
    })

    // Property 23: Subscription Expiration
    it('should handle subscription expiration correctly', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                fc.constantFrom('basic', 'premium', 'professional'),
                (email, name, password, tier) => {
                    // Create user
                    createUser(email, name, password)

                    // Upgrade with expired subscription (negative days)
                    const upgradedUser = upgradeMembership(tier, -1)
                    expect(upgradedUser).not.toBeNull()

                    // Check membership status
                    const status = checkMembershipStatus()
                    expect(status.isActive).toBe(false)
                    expect(status.daysRemaining).toBe(0)

                    // Note: The current implementation doesn't automatically revert to 'free'
                    // This might be a design decision or could be improved
                }
            ),
            { numRuns: 30 }
        )
    })

    // Property 24: Subscription Tracking
    it('should calculate days remaining correctly', () => {
        fc.assert(
            fc.property(
                fc.emailAddress(),
                validNameGenerator,
                validPasswordGenerator,
                fc.constantFrom('basic', 'premium', 'professional'),
                fc.integer({ min: 2, max: 30 }), // Minimum 2 days to avoid timing issues
                (email, name, password, tier, days) => {
                    // Create user
                    createUser(email, name, password)

                    // Upgrade membership
                    upgradeMembership(tier, days)

                    // Check days remaining calculation
                    const status = checkMembershipStatus()
                    expect(status.daysRemaining).toBeGreaterThan(0)
                    expect(status.daysRemaining).toBeLessThanOrEqual(days)

                    // Should be close to the original days (allowing for execution time)
                    expect(Math.abs(status.daysRemaining - days)).toBeLessThanOrEqual(1)
                }
            ),
            { numRuns: 30 }
        )
    })
})