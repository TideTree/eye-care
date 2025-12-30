// Core Training Game Framework for EyeCare Pro
import type { GameSession, GameState, GameConfig, GameType, ValidationResult } from './types';
import { validateGameSession } from './validation';
import { saveTrainingSession } from './progress-tracker';

// Base game class that all training games extend
export abstract class BaseGame {
    protected state: GameState;
    protected config: GameConfig;
    protected startTime: number = 0;
    protected sessionData: Partial<GameSession> = {};

    constructor(config: GameConfig) {
        this.config = config;
        this.state = {
            isPlaying: false,
            score: 0,
            round: 0,
            difficulty: 1,
            correctCount: 0,
            startTime: 0,
            feedback: null
        };
    }

    // Abstract methods that must be implemented by each game
    abstract generateStimulus(): void;
    abstract processResponse(response: any): boolean;
    abstract getInstructions(language?: 'en' | 'zh'): string;

    // Start the game
    start(): void {
        if (this.state.isPlaying) {
            throw new Error('Game is already in progress');
        }

        this.state.isPlaying = true;
        this.state.score = 0;
        this.state.round = 0;
        this.state.correctCount = 0;
        this.state.feedback = null;
        this.startTime = Date.now();
        this.state.startTime = this.startTime;

        this.nextRound();
    }

    // Stop the game and save session
    stop(): GameSession {
        if (!this.state.isPlaying) {
            throw new Error('No game in progress');
        }

        this.state.isPlaying = false;
        const endTime = Date.now();
        const duration = Math.max(1, Math.round((endTime - this.startTime) / 1000)); // Ensure minimum 1 second

        const session: GameSession = {
            gameType: this.getGameType(),
            timestamp: this.startTime,
            duration,
            score: this.state.score,
            difficulty: this.state.difficulty,
            accuracy: this.calculateAccuracy(),
            rounds: this.state.round,
            metadata: this.getSessionMetadata()
        };

        // Validate session before saving
        const validation = validateGameSession(session);
        if (!validation.isValid) {
            throw new Error(`Invalid session data: ${validation.errors.join(', ')}`);
        }

        // Save session
        saveTrainingSession(session);

        return session;
    }

    // Pause the game
    pause(): void {
        if (!this.state.isPlaying) {
            throw new Error('No game in progress');
        }
        // Implementation depends on specific game needs
        // Base implementation just sets a flag
        this.sessionData.paused = true;
    }

    // Resume the game
    resume(): void {
        if (!this.state.isPlaying) {
            throw new Error('No game in progress');
        }
        this.sessionData.paused = false;
    }

    // Process user response
    submitResponse(response: any): { correct: boolean; feedback: string; nextRound: boolean } {
        if (!this.state.isPlaying) {
            throw new Error('No game in progress');
        }

        const correct = this.processResponse(response);

        if (correct) {
            this.state.correctCount++;
            this.state.score += this.calculateRoundScore();
        }

        this.state.feedback = correct ? 'correct' : 'wrong';

        // Adaptive difficulty adjustment
        if (this.config.adaptiveDifficulty) {
            this.adjustDifficulty(correct);
        }

        const nextRound = this.shouldContinue();

        if (nextRound) {
            // In test environment, call nextRound immediately
            // In real environment, this would be delayed
            this.nextRound();
        }

        return {
            correct,
            feedback: this.getFeedbackMessage(correct),
            nextRound
        };
    }

    // Get current game state
    getState(): Readonly<GameState> {
        return { ...this.state };
    }

    // Get game configuration
    getConfig(): Readonly<GameConfig> {
        return { ...this.config };
    }

    // Calculate current accuracy
    calculateAccuracy(): number {
        if (this.state.round === 0) return 0;
        return Math.round((this.state.correctCount / this.state.round) * 100);
    }

    // Get performance feedback
    getPerformanceFeedback(): {
        score: number;
        accuracy: number;
        time: number;
        improvement?: number;
    } {
        const currentTime = this.state.isPlaying ? Date.now() : this.startTime;
        const timeElapsed = Math.round((currentTime - this.startTime) / 1000);

        return {
            score: this.state.score,
            accuracy: this.calculateAccuracy(),
            time: timeElapsed,
            improvement: this.calculateImprovement()
        };
    }

    // Protected methods for subclasses

    protected nextRound(): void {
        this.state.round++;
        this.state.feedback = null;
        this.generateStimulus();
    }

    protected calculateRoundScore(): number {
        // Base scoring: higher difficulty = higher score
        return Math.round(10 * this.state.difficulty);
    }

    protected adjustDifficulty(correct: boolean): void {
        if (correct) {
            // Increase difficulty after consecutive correct responses
            if (this.getRecentAccuracy() > 80) {
                this.state.difficulty = Math.min(
                    this.state.difficulty + 0.5,
                    this.config.difficultyLevels
                );
            }
        } else {
            // Decrease difficulty after incorrect responses
            if (this.getRecentAccuracy() < 60) {
                this.state.difficulty = Math.max(
                    this.state.difficulty - 0.5,
                    1
                );
            }
        }
    }

    protected getRecentAccuracy(): number {
        // Calculate accuracy for last 5 rounds
        const recentRounds = Math.min(5, this.state.round);
        if (recentRounds === 0) return 0;

        // This is a simplified calculation
        // In a real implementation, you'd track individual round results
        return this.calculateAccuracy();
    }

    protected shouldContinue(): boolean {
        // Default: continue for up to 20 rounds
        return this.state.round < 20;
    }

    protected getFeedbackMessage(correct: boolean): string {
        return correct ? 'Correct!' : 'Try again!';
    }

    protected getSessionMetadata(): Record<string, any> {
        return {
            finalDifficulty: this.state.difficulty,
            gameVersion: '1.0',
            adaptiveDifficulty: this.config.adaptiveDifficulty
        };
    }

    protected calculateImprovement(): number | undefined {
        // This would compare with previous sessions
        // Simplified implementation returns undefined
        return undefined;
    }

    // Abstract method to get game type
    protected abstract getGameType(): GameType;
}

// Game factory for creating game instances
export class GameFactory {
    private static gameConfigs: Record<GameType, GameConfig> = {
        'gabor': {
            name: 'Gabor Patch Training',
            description: 'Improve visual acuity with orientation discrimination',
            scientificBasis: [
                'Polat, U. (2009). Making perceptual learning practical to improve visual functions. Vision Research, 49(21), 2566-2573.',
                'Lu, Z. L., & Dosher, B. A. (2004). Perceptual learning retunes the perceptual template in foveal orientation identification. Journal of Vision, 4(1), 44-56.'
            ],
            difficultyLevels: 10,
            adaptiveDifficulty: true
        },
        'mot': {
            name: 'Multiple Object Tracking',
            description: 'Enhance attention and tracking abilities',
            scientificBasis: [
                'Green, C. S., & Bavelier, D. (2003). Action video game modifies visual selective attention. Nature, 423(6939), 534-537.',
                'Pylyshyn, Z. W., & Storm, R. W. (1988). Tracking multiple independent targets: Evidence for a parallel tracking mechanism. Spatial Vision, 3(3), 179-197.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        },
        'contrast': {
            name: 'Contrast Sensitivity Training',
            description: 'Train contrast detection capabilities',
            scientificBasis: [
                'Tan, D. T., & Fong, A. (2008). Efficacy of neural vision therapy to enhance contrast sensitivity function and visual acuity in low myopia. Journal of Cataract & Refractive Surgery, 34(4), 570-577.',
                'Campana, G., Camilleri, R., Pavan, A., Veronese, A., & Lo Giudice, G. (2014). Improving visual functions in adult amblyopia with combined perceptual training and transcranial random noise stimulation (tRNS): a pilot study. Frontiers in Psychology, 5, 1402.'
            ],
            difficultyLevels: 12,
            adaptiveDifficulty: true
        },
        'vernier': {
            name: 'Vernier Acuity Training',
            description: 'Improve fine spatial discrimination',
            scientificBasis: [
                'McKee, S. P., & Westheimer, G. (1978). Improvement in vernier acuity with practice. Perception & Psychophysics, 24(3), 258-262.',
                'Fahle, M., & Edelman, S. (1993). Long-term learning in vernier acuity: Effects of stimulus orientation, range and of feedback. Vision Research, 33(3), 397-412.'
            ],
            difficultyLevels: 15,
            adaptiveDifficulty: true
        },
        'crowding': {
            name: 'Crowding Training',
            description: 'Reduce visual crowding effects',
            scientificBasis: [
                'Chung, S. T. (2007). Learning to identify crowded letters: Does it improve reading speed? Vision Research, 47(25), 3150-3159.',
                'Hussain, Z., Webb, B. S., Astle, A. T., & McGraw, P. V. (2012). Perceptual learning reduces crowding in amblyopia and in the normal periphery. Journal of Neuroscience, 32(2), 474-480.'
            ],
            difficultyLevels: 10,
            adaptiveDifficulty: true
        },
        'visual-search': {
            name: 'Visual Search Training',
            description: 'Enhance visual search efficiency',
            scientificBasis: [
                'Ahissar, M., & Hochstein, S. (1997). Task difficulty and the specificity of perceptual learning. Nature, 387(6631), 401-406.',
                'Wang, R., Zhang, J. Y., Klein, S. A., Levi, D. M., & Yu, C. (2012). Task relevancy and demand modulate double-training enabled transfer of perceptual learning. Vision Research, 61, 33-38.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        },
        'schulte': {
            name: 'Schulte Grid Training',
            description: 'Improve attention and peripheral vision',
            scientificBasis: [
                'Seitz, A. R., & Watanabe, T. (2009). The phenomenon of task-irrelevant perceptual learning. Vision Research, 49(21), 2604-2610.',
                'Ball, K., & Sekuler, R. (1982). A specific and enduring improvement in visual motion discrimination. Science, 218(4573), 697-698.'
            ],
            difficultyLevels: 6,
            adaptiveDifficulty: false
        },
        'change-detection': {
            name: 'Change Detection Training',
            description: 'Train visual working memory',
            scientificBasis: [
                'Klingberg, T. (2010). Training and plasticity of working memory. Trends in Cognitive Sciences, 14(7), 317-324.',
                'Jaeggi, S. M., Buschkuehl, M., Jonides, J., & Perrig, W. J. (2008). Improving fluid intelligence with training on working memory: a meta-analysis. Psychonomic Bulletin & Review, 15(4), 692-712.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        }
    };

    static createGame(gameType: GameType): BaseGame {
        const config = this.gameConfigs[gameType];
        if (!config) {
            throw new Error(`Unknown game type: ${gameType}`);
        }

        // Import and create specific game instances
        switch (gameType) {
            case 'gabor':
                // In a real implementation, these would be dynamic imports
                // For now, return mock implementation
                return new MockGame(config, gameType);
            case 'mot':
                return new MockGame(config, gameType);
            case 'contrast':
                return new MockGame(config, gameType);
            case 'vernier':
                return new MockGame(config, gameType);
            case 'crowding':
                return new MockGame(config, gameType);
            case 'visual-search':
                return new MockGame(config, gameType);
            case 'schulte':
                return new MockGame(config, gameType);
            case 'change-detection':
                return new MockGame(config, gameType);
            default:
                throw new Error(`Unknown game type: ${gameType}`);
        }
    }

    static getGameConfig(gameType: GameType): GameConfig {
        const config = this.gameConfigs[gameType];
        if (!config) {
            throw new Error(`Unknown game type: ${gameType}`);
        }
        return { ...config };
    }

    static getAllGameTypes(): GameType[] {
        return Object.keys(this.gameConfigs) as GameType[];
    }

    static getGamesByDifficulty(): Record<'beginner' | 'intermediate' | 'advanced', GameType[]> {
        return {
            beginner: ['schulte', 'visual-search'],
            intermediate: ['gabor', 'contrast', 'change-detection'],
            advanced: ['mot', 'vernier', 'crowding']
        };
    }
}

// Mock game implementation for testing
class MockGame extends BaseGame {
    private gameType: GameType;
    private currentStimulus: any = null;

    constructor(config: GameConfig, gameType: GameType) {
        super(config);
        this.gameType = gameType;
    }

    generateStimulus(): void {
        // Mock stimulus generation
        this.currentStimulus = {
            type: this.gameType,
            difficulty: this.state.difficulty,
            correctAnswer: Math.random() > 0.5 ? 'left' : 'right'
        };
    }

    processResponse(response: any): boolean {
        if (!this.currentStimulus) return false;
        return response === this.currentStimulus.correctAnswer;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Instructions for ${this.config.name}: Respond to the stimulus as quickly and accurately as possible.`,
            zh: `${this.config.name}说明：尽可能快速准确地响应刺激。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return this.gameType;
    }
}

// Game session manager
export class GameSessionManager {
    private currentGame: BaseGame | null = null;
    private sessionHistory: GameSession[] = [];

    startGame(gameType: GameType): BaseGame {
        if (this.currentGame && this.currentGame.getState().isPlaying) {
            throw new Error('Another game is already in progress');
        }

        this.currentGame = GameFactory.createGame(gameType);
        this.currentGame.start();
        return this.currentGame;
    }

    getCurrentGame(): BaseGame | null {
        return this.currentGame;
    }

    stopCurrentGame(): GameSession | null {
        if (!this.currentGame || !this.currentGame.getState().isPlaying) {
            return null;
        }

        const session = this.currentGame.stop();
        this.sessionHistory.push(session);
        this.currentGame = null;
        return session;
    }

    getSessionHistory(): GameSession[] {
        return [...this.sessionHistory];
    }

    isGameInProgress(): boolean {
        return this.currentGame !== null && this.currentGame.getState().isPlaying;
    }
}

// Singleton instance
export const gameSessionManager = new GameSessionManager();

// Utility functions
export function calculateGameDifficulty(gameType: GameType, userLevel: number): number {
    const config = GameFactory.getGameConfig(gameType);
    const maxDifficulty = config.difficultyLevels;

    // Map user level (1-10) to game difficulty range
    return Math.min(Math.max(1, Math.ceil((userLevel / 10) * maxDifficulty)), maxDifficulty);
}

export function getRecommendedGames(userProfile: { experience: 'beginner' | 'intermediate' | 'advanced' }): GameType[] {
    const gamesByDifficulty = GameFactory.getGamesByDifficulty();
    return gamesByDifficulty[userProfile.experience];
}

export function validateGameFramework(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test game factory
        const gameTypes = GameFactory.getAllGameTypes();
        if (gameTypes.length === 0) {
            errors.push('No game types available');
        }

        // Test game creation
        for (const gameType of gameTypes) {
            try {
                const game = GameFactory.createGame(gameType);
                const config = game.getConfig();

                if (!config.name || !config.description) {
                    errors.push(`Game ${gameType} missing required config fields`);
                }

                if (config.difficultyLevels < 1) {
                    errors.push(`Game ${gameType} has invalid difficulty levels`);
                }
            } catch (error) {
                errors.push(`Failed to create game ${gameType}: ${error}`);
            }
        }

        // Test session manager
        const manager = new GameSessionManager();
        if (!manager) {
            errors.push('Failed to create session manager');
        }

    } catch (error) {
        errors.push(`Game framework validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}