// Property-based tests for user management system
import fc from 'fast-check';
import {
    createUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    updateUserProfile,
    upgradeMembership,
    checkMembershipStatus,
    isAuthenticated,
    changePassword,
    deleteUser
} from '../../lib/user-store';
import type { User, UserProfile, MembershipTier } from '../../lib/types';

describe('User Management Properties', () => {
    beforeEach(() => {
        // Clear localStorage before each test
        localStorage.clear();
    });

    // Feature: vision-training-platform, Property 1: User Creation Completeness
    describe('Property 1: User Creation Completeness', () => {
        it('should create user with all required fields populated', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6, maxLength: 50 }),
                    (email, name, password) => {
                        // Clear any existing users
                        localStorage.clear();

                        const user = createUser(email, name, password);

                        // Verify all required fields are populated
                        expect(user.id).toBeDefined();
                        expect(typeof user.id).toBe('string');
                        expect(user.id.length).toBeGreaterThan(0);

                        expect(user.email).toBe(email);
                        expect(user.name).toBe(name.trim());
                        expect(user.membershipTier).toBe('free');

                        expect(typeof user.createdAt).toBe('number');
                        expect(user.createdAt).toBeGreaterThan(0);

                        expect(typeof user.lastLoginAt).toBe('number');
                        expect(user.lastLoginAt).toBeGreaterThan(0);

                        expect(user.profile).toBeDefined();
                        expect(typeof user.profile).toBe('object');

                        expect(user.preferences).toBeDefined();
                        expect(typeof user.preferences).toBe('object');
                        expect(user.preferences.language).toBe('zh');
                        expect(user.preferences.theme).toBe('system');
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should reject duplicate email addresses', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    fc.string({ minLength: 6 }),
                    (email, name1, name2, password1, password2) => {
                        localStorage.clear();

                        // Create first user
                        createUser(email, name1, password1);

                        // Attempt to create second user with same email should fail
                        expect(() => createUser(email, name2, password2)).toThrow();
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 2: Authentication Round Trip
    describe('Property 2: Authentication Round Trip', () => {
        it('should authenticate user with correct credentials', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6, maxLength: 50 }),
                    (email, name, password) => {
                        localStorage.clear();

                        // Create user
                        const originalUser = createUser(email, name, password);

                        // Logout
                        logoutUser();
                        expect(getCurrentUser()).toBeNull();

                        // Login with correct credentials
                        const loggedInUser = loginUser(email, password);

                        expect(loggedInUser).not.toBeNull();
                        expect(loggedInUser!.id).toBe(originalUser.id);
                        expect(loggedInUser!.email).toBe(originalUser.email);
                        expect(loggedInUser!.name).toBe(originalUser.name);
                        expect(loggedInUser!.membershipTier).toBe(originalUser.membershipTier);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should reject incorrect credentials', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    fc.string({ minLength: 6 }).filter(p => p !== 'correctPassword'),
                    (email, name, correctPassword, wrongPassword) => {
                        fc.pre(correctPassword !== wrongPassword);

                        localStorage.clear();

                        // Create user
                        createUser(email, name, correctPassword);
                        logoutUser();

                        // Try to login with wrong password
                        const result = loginUser(email, wrongPassword);
                        expect(result).toBeNull();
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 3: Session Persistence
    describe('Property 3: Session Persistence', () => {
        it('should persist user data in localStorage', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    (email, name, password) => {
                        localStorage.clear();

                        // Create and login user
                        const user = createUser(email, name, password);

                        // Verify data is in localStorage
                        const storedUserData = localStorage.getItem('eyecare_user');
                        expect(storedUserData).not.toBeNull();

                        const storedUser = JSON.parse(storedUserData!);
                        expect(storedUser.id).toBe(user.id);
                        expect(storedUser.email).toBe(user.email);
                        expect(storedUser.name).toBe(user.name);

                        // Verify getCurrentUser returns the same data
                        const currentUser = getCurrentUser();
                        expect(currentUser).not.toBeNull();
                        expect(currentUser!.id).toBe(user.id);
                        expect(currentUser!.email).toBe(user.email);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 4: Logout Cleanup
    describe('Property 4: Logout Cleanup', () => {
        it('should clear session data on logout', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    (email, name, password) => {
                        localStorage.clear();

                        // Create and login user
                        createUser(email, name, password);
                        expect(getCurrentUser()).not.toBeNull();
                        expect(isAuthenticated()).toBe(true);

                        // Logout
                        logoutUser();

                        // Verify session is cleared
                        expect(getCurrentUser()).toBeNull();
                        expect(isAuthenticated()).toBe(false);

                        // Verify localStorage session key is removed
                        const storedUserData = localStorage.getItem('eyecare_user');
                        expect(storedUserData).toBeNull();
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 22: Feature Unlocking
    describe('Property 22: Feature Unlocking', () => {
        it('should unlock features based on membership tier', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    fc.constantFrom('free', 'basic', 'premium', 'professional'),
                    fc.integer({ min: 1, max: 365 }),
                    (email, name, password, tier, days) => {
                        localStorage.clear();

                        // Create user
                        createUser(email, name, password);

                        // Upgrade membership
                        const upgradedUser = upgradeMembership(tier, days);
                        expect(upgradedUser).not.toBeNull();
                        expect(upgradedUser!.membershipTier).toBe(tier);

                        // Check membership status
                        const status = checkMembershipStatus();
                        expect(status.tier).toBe(tier);
                        expect(status.isActive).toBe(true);
                        expect(status.features).toBeDefined();
                        expect(Array.isArray(status.features)).toBe(true);
                        expect(status.features.length).toBeGreaterThan(0);

                        // Verify features increase with tier level
                        const tierLevels = { free: 0, basic: 1, premium: 2, professional: 3 };
                        const expectedMinFeatures = [3, 6, 6, 6][tierLevels[tier as keyof typeof tierLevels]];
                        expect(status.features.length).toBeGreaterThanOrEqual(expectedMinFeatures);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 23: Subscription Expiration
    describe('Property 23: Subscription Expiration', () => {
        it('should revert to free tier when subscription expires', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    fc.constantFrom('basic', 'premium', 'professional'),
                    (email, name, password, tier) => {
                        localStorage.clear();

                        // Create user
                        createUser(email, name, password);

                        // Upgrade with negative days (expired)
                        const upgradedUser = upgradeMembership(tier, -1);
                        expect(upgradedUser).not.toBeNull();

                        // Check membership status should show expired
                        const status = checkMembershipStatus();
                        expect(status.tier).toBe('free');
                        expect(status.isActive).toBe(false);

                        // Verify user tier was updated to free
                        const currentUser = getCurrentUser();
                        expect(currentUser!.membershipTier).toBe('free');
                        expect(currentUser!.membershipExpiry).toBeUndefined();
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 24: Subscription Tracking
    describe('Property 24: Subscription Tracking', () => {
        it('should correctly calculate days remaining', () => {
            fc.assert(
                fc.property(
                    fc.emailAddress(),
                    fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                    fc.string({ minLength: 6 }),
                    fc.constantFrom('basic', 'premium', 'professional'),
                    fc.integer({ min: 1, max: 100 }),
                    (email, name, password, tier, days) => {
                        localStorage.clear();

                        // Create user
                        createUser(email, name, password);

                        // Upgrade membership
                        upgradeMembership(tier, days);

                        // Check membership status
                        const status = checkMembershipStatus();
                        expect(status.isActive).toBe(true);
                        expect(status.daysRemaining).toBeDefined();

                        // Days remaining should be close to original days (within 1 day due to timing)
                        const daysRemaining = status.daysRemaining!;
                        expect(daysRemaining).toBeGreaterThanOrEqual(days - 1);
                        expect(daysRemaining).toBeLessThanOrEqual(days);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should handle empty or invalid credentials', () => {
            expect(() => createUser('', 'name', 'password')).toThrow();
            expect(() => createUser('email@test.com', '', 'password')).toThrow();
            expect(() => createUser('email@test.com', 'name', '')).toThrow();

            expect(loginUser('', 'password')).toBeNull();
            expect(loginUser('email@test.com', '')).toBeNull();
        });

        it('should handle profile updates for non-authenticated users', () => {
            localStorage.clear();

            // Ensure no user is logged in
            logoutUser();
            expect(getCurrentUser()).toBeNull();

            const result = updateUserProfile({ age: 25 });
            expect(result).toBeNull();
        });

        it('should validate membership tier upgrades', () => {
            localStorage.clear();

            const user = createUser('test@example.com', 'Test User', 'password123');

            expect(() => upgradeMembership('invalid' as MembershipTier, 30)).toThrow();
            expect(() => upgradeMembership('premium', -400)).toThrow(); // Too far in the past
        });

        it('should handle password changes correctly', () => {
            localStorage.clear();

            const user = createUser('test@example.com', 'Test User', 'oldpassword');

            // Correct password change
            expect(changePassword('oldpassword', 'newpassword')).toBe(true);

            // Verify old password no longer works
            logoutUser();
            expect(loginUser('test@example.com', 'oldpassword')).toBeNull();

            // Verify new password works
            expect(loginUser('test@example.com', 'newpassword')).not.toBeNull();
        });

        it('should handle account deletion correctly', () => {
            localStorage.clear();

            const user = createUser('test@example.com', 'Test User', 'password123');
            expect(getCurrentUser()).not.toBeNull();

            // Delete account with correct password
            expect(deleteUser('password123')).toBe(true);

            // Verify user is logged out
            expect(getCurrentUser()).toBeNull();
            expect(isAuthenticated()).toBe(false);

            // Verify user can no longer login
            expect(loginUser('test@example.com', 'password123')).toBeNull();
        });
    });
});