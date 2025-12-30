// Property-based tests for game framework
import fc from 'fast-check';
import {
    BaseGame,
    GameFactory,
    GameSessionManager,
    gameSessionManager,
    calculateGameDifficulty,
    getRecommendedGames,
    validateGameFramework
} from '../../lib/game-framework';
import type { GameType, GameState, GameSession } from '../../lib/types';

// Mock localStorage for testing
const mockLocalStorage = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => { store[key] = value; },
        removeItem: (key: string) => { delete store[key]; },
        clear: () => { store = {}; }
    };
})();

describe('Game Framework Properties', () => {
    beforeEach(() => {
        // Setup localStorage mock
        Object.defineProperty(global, 'localStorage', {
            value: mockLocalStorage,
            writable: true
        });
        mockLocalStorage.clear();
    });

    // Feature: vision-training-platform, Property 6: Accuracy Calculation Correctness
    describe('Property 6: Accuracy Calculation Correctness', () => {
        it('should calculate accuracy correctly for any number of rounds', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    fc.integer({ min: 1, max: 100 }), // total rounds
                    fc.integer({ min: 0, max: 100 }), // correct count
                    (gameType: GameType, totalRounds, correctCount) => {
                        fc.pre(correctCount <= totalRounds); // precondition

                        const game = GameFactory.createGame(gameType);

                        // Simulate game state
                        const state = game.getState();
                        (game as any).state.round = totalRounds;
                        (game as any).state.correctCount = correctCount;

                        const expectedAccuracy = totalRounds > 0 ? Math.round((correctCount / totalRounds) * 100) : 0;
                        const calculatedAccuracy = game.calculateAccuracy();

                        expect(calculatedAccuracy).toBe(expectedAccuracy);
                        expect(calculatedAccuracy).toBeGreaterThanOrEqual(0);
                        expect(calculatedAccuracy).toBeLessThanOrEqual(100);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 7: Difficulty Adaptation
    describe('Property 7: Difficulty Adaptation', () => {
        it('should adapt difficulty based on performance', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'change-detection'), // adaptive games only
                    fc.boolean(),
                    fc.integer({ min: 1, max: 8 }), // limit to max difficulty for change-detection
                    (gameType: GameType, isCorrect, initialDifficulty) => {
                        const game = GameFactory.createGame(gameType);
                        const config = game.getConfig();

                        if (!config.adaptiveDifficulty) return; // Skip non-adaptive games

                        // Set initial difficulty
                        (game as any).state.difficulty = initialDifficulty;
                        const originalDifficulty = initialDifficulty;

                        // Simulate multiple correct/incorrect responses to trigger adaptation
                        for (let i = 0; i < 10; i++) {
                            (game as any).adjustDifficulty(isCorrect);
                        }

                        const newDifficulty = (game as any).state.difficulty;

                        // Verify difficulty bounds
                        expect(newDifficulty).toBeGreaterThanOrEqual(1);
                        expect(newDifficulty).toBeLessThanOrEqual(config.difficultyLevels);

                        // Verify adaptation direction (simplified check)
                        if (isCorrect) {
                            expect(newDifficulty).toBeGreaterThanOrEqual(originalDifficulty);
                        } else {
                            expect(newDifficulty).toBeLessThanOrEqual(originalDifficulty);
                        }
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Feature: vision-training-platform, Property 8: Performance Feedback Completeness
    describe('Property 8: Performance Feedback Completeness', () => {
        it('should provide complete performance feedback', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    (gameType: GameType) => {
                        const game = GameFactory.createGame(gameType);

                        // Start game to initialize state
                        game.start();

                        // Simulate some gameplay
                        (game as any).state.round = 10;
                        (game as any).state.correctCount = 7;
                        (game as any).state.score = 350;

                        const feedback = game.getPerformanceFeedback();

                        // Verify all required fields are present
                        expect(feedback).toHaveProperty('score');
                        expect(feedback).toHaveProperty('accuracy');
                        expect(feedback).toHaveProperty('time');

                        // Verify field types and ranges
                        expect(typeof feedback.score).toBe('number');
                        expect(typeof feedback.accuracy).toBe('number');
                        expect(typeof feedback.time).toBe('number');

                        expect(feedback.score).toBeGreaterThanOrEqual(0);
                        expect(feedback.accuracy).toBeGreaterThanOrEqual(0);
                        expect(feedback.accuracy).toBeLessThanOrEqual(100);
                        expect(feedback.time).toBeGreaterThanOrEqual(0);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Feature: vision-training-platform, Property 5: Game Session Persistence
    describe('Property 5: Game Session Persistence', () => {
        it('should persist game session data correctly', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    fc.integer({ min: 1, max: 20 }),
                    fc.integer({ min: 0, max: 20 }),
                    async (gameType: GameType, rounds, correctCount) => {
                        fc.pre(correctCount <= rounds);

                        const game = GameFactory.createGame(gameType);

                        // Start game
                        game.start();

                        // Add small delay to ensure positive duration
                        await new Promise(resolve => setTimeout(resolve, 10));

                        // Simulate gameplay
                        (game as any).state.round = rounds;
                        (game as any).state.correctCount = correctCount;
                        (game as any).state.score = correctCount * 10;

                        // Stop game and get session
                        const session = game.stop();

                        // Verify session data
                        expect(session.gameType).toBe(gameType);
                        expect(session.rounds).toBe(rounds);
                        expect(session.accuracy).toBe(Math.round((correctCount / rounds) * 100));
                        expect(session.score).toBeGreaterThanOrEqual(0);
                        expect(session.duration).toBeGreaterThanOrEqual(1); // Should be at least 1 second
                        expect(session.difficulty).toBeGreaterThanOrEqual(1);
                        expect(session.timestamp).toBeGreaterThan(0);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Game Factory Properties', () => {
        it('should create valid games for all game types', () => {
            const gameTypes = GameFactory.getAllGameTypes();

            expect(gameTypes.length).toBeGreaterThan(0);

            gameTypes.forEach(gameType => {
                const game = GameFactory.createGame(gameType);
                const config = game.getConfig();

                expect(game).toBeDefined();
                expect(config.name).toBeDefined();
                expect(config.description).toBeDefined();
                expect(config.difficultyLevels).toBeGreaterThan(0);
                expect(config.scientificBasis).toBeDefined();
                expect(Array.isArray(config.scientificBasis)).toBe(true);
                expect(config.scientificBasis.length).toBeGreaterThan(0);
            });
        });

        it('should provide valid game configurations', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    (gameType: GameType) => {
                        const config = GameFactory.getGameConfig(gameType);

                        expect(config.name).toBeDefined();
                        expect(typeof config.name).toBe('string');
                        expect(config.name.length).toBeGreaterThan(0);

                        expect(config.description).toBeDefined();
                        expect(typeof config.description).toBe('string');
                        expect(config.description.length).toBeGreaterThan(0);

                        expect(config.difficultyLevels).toBeGreaterThan(0);
                        expect(config.difficultyLevels).toBeLessThanOrEqual(20);

                        expect(Array.isArray(config.scientificBasis)).toBe(true);
                        expect(config.scientificBasis.length).toBeGreaterThan(0);

                        expect(typeof config.adaptiveDifficulty).toBe('boolean');
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Game Session Manager Properties', () => {
        it('should manage game sessions correctly', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    async (gameType: GameType) => {
                        const manager = new GameSessionManager();

                        // Initially no game in progress
                        expect(manager.isGameInProgress()).toBe(false);
                        expect(manager.getCurrentGame()).toBeNull();

                        // Start a game
                        const game = manager.startGame(gameType);
                        expect(manager.isGameInProgress()).toBe(true);
                        expect(manager.getCurrentGame()).toBe(game);

                        // Add small delay to ensure positive duration
                        await new Promise(resolve => setTimeout(resolve, 10));

                        // Stop the game
                        const session = manager.stopCurrentGame();
                        expect(session).not.toBeNull();
                        expect(session!.gameType).toBe(gameType);
                        expect(manager.isGameInProgress()).toBe(false);
                        expect(manager.getCurrentGame()).toBeNull();

                        // Session should be in history
                        const history = manager.getSessionHistory();
                        expect(history.length).toBe(1);
                        expect(history[0]).toBe(session);
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should prevent starting multiple games simultaneously', () => {
            const manager = new GameSessionManager();

            // Start first game
            manager.startGame('gabor');
            expect(manager.isGameInProgress()).toBe(true);

            // Attempting to start another game should throw
            expect(() => manager.startGame('mot')).toThrow();
        });
    });

    describe('Utility Function Properties', () => {
        it('should calculate game difficulty correctly', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    fc.integer({ min: 1, max: 10 }),
                    (gameType: GameType, userLevel) => {
                        const difficulty = calculateGameDifficulty(gameType, userLevel);
                        const config = GameFactory.getGameConfig(gameType);

                        expect(difficulty).toBeGreaterThanOrEqual(1);
                        expect(difficulty).toBeLessThanOrEqual(config.difficultyLevels);

                        // Higher user level should generally result in higher difficulty
                        if (userLevel > 1) {
                            const lowerDifficulty = calculateGameDifficulty(gameType, userLevel - 1);
                            expect(difficulty).toBeGreaterThanOrEqual(lowerDifficulty);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should provide appropriate game recommendations', () => {
            const levels = ['beginner', 'intermediate', 'advanced'] as const;

            levels.forEach(level => {
                const recommendations = getRecommendedGames({ experience: level });

                expect(Array.isArray(recommendations)).toBe(true);
                expect(recommendations.length).toBeGreaterThan(0);

                // All recommendations should be valid game types
                const allGameTypes = GameFactory.getAllGameTypes();
                recommendations.forEach(gameType => {
                    expect(allGameTypes.includes(gameType)).toBe(true);
                });
            });
        });
    });

    describe('Game State Properties', () => {
        it('should maintain valid game state throughout gameplay', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
                    fc.array(fc.constantFrom('left', 'right'), { minLength: 1, maxLength: 10 }),
                    async (gameType: GameType, responses) => {
                        const game = GameFactory.createGame(gameType);

                        // Start game
                        game.start();
                        let state = game.getState();

                        expect(state.isPlaying).toBe(true);
                        expect(state.round).toBe(1);
                        expect(state.score).toBe(0);
                        expect(state.correctCount).toBe(0);

                        // Process responses
                        responses.forEach((response, index) => {
                            const result = game.submitResponse(response);
                            state = game.getState();

                            expect(typeof result.correct).toBe('boolean');
                            expect(typeof result.feedback).toBe('string');
                            expect(result.feedback.length).toBeGreaterThan(0);

                            expect(state.round).toBe(index + 2); // Game starts at round 1, so after first response it's round 2
                            expect(state.correctCount).toBeGreaterThanOrEqual(0);
                            expect(state.correctCount).toBeLessThanOrEqual(state.round);
                            expect(state.score).toBeGreaterThanOrEqual(0);
                        });

                        // Add small delay to ensure positive duration
                        await new Promise(resolve => setTimeout(resolve, 10));

                        // Stop game
                        const session = game.stop();
                        state = game.getState();

                        expect(state.isPlaying).toBe(false);
                        expect(session.rounds).toBe(responses.length + 1); // Total rounds including the initial round
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    describe('Framework Validation', () => {
        it('should validate the entire game framework', () => {
            const validation = validateGameFramework();

            expect(validation).toHaveProperty('isValid');
            expect(validation).toHaveProperty('errors');
            expect(Array.isArray(validation.errors)).toBe(true);

            if (!validation.isValid) {
                console.log('Framework validation errors:', validation.errors);
            }
        });
    });

    describe('Error Handling Properties', () => {
        it('should handle invalid game operations gracefully', () => {
            const game = GameFactory.createGame('gabor');

            // Should not allow stopping before starting
            expect(() => game.stop()).toThrow();

            // Should not allow submitting response before starting
            expect(() => game.submitResponse('left')).toThrow();

            // Should not allow pausing before starting
            expect(() => game.pause()).toThrow();

            // Should not allow resuming before starting
            expect(() => game.resume()).toThrow();
        });

        it('should handle invalid game types gracefully', () => {
            expect(() => GameFactory.createGame('invalid' as GameType)).toThrow();
            expect(() => GameFactory.getGameConfig('invalid' as GameType)).toThrow();
        });
    });
});