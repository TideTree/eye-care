// Integration System - Wires all modules together
import type {
    User,
    GameSession,
    TestResult,
    AIAnalysisResult,
    ValidationResult,
    GameType,
    TestType
} from './types';

import { userStore } from './user-store';
import { progressTracker } from './progress-tracker';
import { GameFactory, gameSessionManager } from './game-framework';
import { analyzeLocally } from './ai-analysis';
import { getArticlesByCategory, searchArticles } from './knowledge-base';
import { generateShareCard, downloadShareCard } from './share-card';
import { calibrationManager } from './calibration';
import { themeManager } from './theme-system';
import { i18nManager } from './i18n-system';
import { errorManager, toastManager, loadingManager } from './error-handling';
import { accessibilityManager } from './accessibility';
import { performanceOptimizer } from './performance-optimization';
import { validateScientificBasis } from './scientific-references';

// Diagnostic test managers
import { VisualAcuityTestManager } from './diagnostic-tests/visual-acuity';
import { ColorBlindnessTestManager } from './diagnostic-tests/color-blindness';
import { ContrastSensitivityTestManager } from './diagnostic-tests/contrast-sensitivity';
import { VisualFieldTestManager } from './diagnostic-tests/visual-field';
import { MicroPerimetryTestManager } from './diagnostic-tests/micro-perimetry';

export interface SystemState {
    user: User | null;
    isAuthenticated: boolean;
    currentGame: any | null;
    currentTest: any | null;
    recentSessions: GameSession[];
    recentTestResults: TestResult[];
    systemHealth: {
        allSystemsOperational: boolean;
        errors: string[];
        warnings: string[];
    };
}

export interface WorkflowResult {
    success: boolean;
    data?: any;
    error?: string;
    warnings?: string[];
}

// Main integration system
export class EyeCareProSystem {
    private static instance: EyeCareProSystem;
    private initialized = false;
    private systemState: SystemState;
    private diagnosticManagers: Map<TestType, any> = new Map();

    private constructor() {
        this.systemState = {
            user: null,
            isAuthenticated: false,
            currentGame: null,
            currentTest: null,
            recentSessions: [],
            recentTestResults: [],
            systemHealth: {
                allSystemsOperational: false,
                errors: [],
                warnings: []
            }
        };
    }

    public static getInstance(): EyeCareProSystem {
        if (!EyeCareProSystem.instance) {
            EyeCareProSystem.instance = new EyeCareProSystem();
        }
        return EyeCareProSystem.instance;
    }

    // System initialization
    public async initialize(): Promise<ValidationResult> {
        if (this.initialized) {
            return { isValid: true, errors: [] };
        }

        loadingManager.setLoading('system-init', true, 'Initializing EyeCare Pro...');

        try {
            const validationResults = await this.validateAllSystems();

            if (validationResults.isValid) {
                await this.setupDiagnosticManagers();
                await this.loadUserSession();
                await this.setupEventListeners();
                await this.optimizeForDevice();

                this.initialized = true;
                this.updateSystemHealth();

                toastManager.showToast({
                    type: 'success',
                    title: 'System Ready',
                    message: 'EyeCare Pro initialized successfully'
                });

                accessibilityManager.announce('EyeCare Pro system initialized and ready for use');
            } else {
                errorManager.logError('runtime', 'System initialization failed', validationResults.errors);
                toastManager.showToast({
                    type: 'error',
                    title: 'Initialization Failed',
                    message: 'Some system components failed to initialize'
                });
            }

            return validationResults;
        } finally {
            loadingManager.setLoading('system-init', false);
        }
    }

    private async validateAllSystems(): Promise<ValidationResult> {
        const errors: string[] = [];
        const warnings: string[] = [];

        try {
            // Validate core systems
            const userStoreValidation = userStore.validateUserStore();
            if (!userStoreValidation.isValid) {
                errors.push(...userStoreValidation.errors);
            }

            const progressValidation = progressTracker.validateProgressTracker();
            if (!progressValidation.isValid) {
                errors.push(...progressValidation.errors);
            }

            const calibrationValidation = calibrationManager.validateCalibration();
            if (!calibrationValidation.isValid) {
                warnings.push(...calibrationValidation.errors);
            }

            const scientificValidation = validateScientificBasis();
            if (!scientificValidation.isValid) {
                warnings.push(...scientificValidation.errors);
            }

            // Validate game framework
            const gameTypes: GameType[] = ['gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'];
            for (const gameType of gameTypes) {
                try {
                    const game = GameFactory.createGame(gameType);
                    const config = game.getConfig();
                    if (!config.name || !config.description) {
                        warnings.push(`Incomplete configuration for game: ${gameType}`);
                    }
                } catch (error) {
                    errors.push(`Failed to validate game: ${gameType}`);
                }
            }

        } catch (error) {
            errors.push(`System validation failed: ${error}`);
        }

        return { isValid: errors.length === 0, errors: [...errors, ...warnings] };
    }

    private setupDiagnosticManagers(): void {
        this.diagnosticManagers.set('acuity', new VisualAcuityTestManager());
        this.diagnosticManagers.set('color', new ColorBlindnessTestManager());
        this.diagnosticManagers.set('contrast', new ContrastSensitivityTestManager());
        this.diagnosticManagers.set('field', new VisualFieldTestManager());
        this.diagnosticManagers.set('micro', new MicroPerimetryTestManager());
    }

    private async loadUserSession(): Promise<void> {
        const user = userStore.getCurrentUser();
        if (user) {
            this.systemState.user = user;
            this.systemState.isAuthenticated = true;

            // Load recent data
            this.systemState.recentSessions = progressTracker.getTrainingSessions().slice(0, 10);
            this.systemState.recentTestResults = progressTracker.getTestResults().slice(0, 10);
        }
    }

    private setupEventListeners(): void {
        // Listen for user authentication changes
        userStore.addUserChangeListener((user) => {
            this.systemState.user = user;
            this.systemState.isAuthenticated = !!user;

            if (user) {
                accessibilityManager.announce(`Welcome back, ${user.name}`);
            }
        });

        // Listen for game session completions
        // This would be implemented with proper event system in real app

        // Listen for errors
        errorManager.addErrorListener((error) => {
            this.systemState.systemHealth.errors.push(error.message);
            this.updateSystemHealth();
        });
    }

    private async optimizeForDevice(): Promise<void> {
        await performanceOptimizer.optimizeForDevice();
    }

    private updateSystemHealth(): void {
        const health = this.systemState.systemHealth;
        health.allSystemsOperational = health.errors.length === 0;

        if (!health.allSystemsOperational) {
            console.warn('System health issues detected:', health.errors);
        }
    }

    // User workflow methods
    public async registerUser(email: string, name: string, password: string): Promise<WorkflowResult> {
        loadingManager.setLoading('user-registration', true, 'Creating account...');

        try {
            const user = userStore.createUser(email, name, password);

            if (user) {
                this.systemState.user = user;
                this.systemState.isAuthenticated = true;

                // Show welcome message
                toastManager.showToast({
                    type: 'success',
                    title: 'Welcome to EyeCare Pro!',
                    message: 'Your account has been created successfully'
                });

                accessibilityManager.announce('Account created successfully. Welcome to EyeCare Pro!');

                return { success: true, data: user };
            } else {
                return { success: false, error: 'Failed to create user account' };
            }
        } catch (error) {
            errorManager.logError('validation', 'User registration failed', { email, error });
            return { success: false, error: 'Registration failed. Please try again.' };
        } finally {
            loadingManager.setLoading('user-registration', false);
        }
    }

    public async loginUser(email: string, password: string): Promise<WorkflowResult> {
        loadingManager.setLoading('user-login', true, 'Signing in...');

        try {
            const user = userStore.loginUser(email, password);

            if (user) {
                this.systemState.user = user;
                this.systemState.isAuthenticated = true;

                // Load user data
                await this.loadUserSession();

                toastManager.showToast({
                    type: 'success',
                    title: 'Welcome back!',
                    message: `Signed in as ${user.name}`
                });

                accessibilityManager.announce(`Welcome back, ${user.name}`);

                return { success: true, data: user };
            } else {
                return { success: false, error: 'Invalid email or password' };
            }
        } catch (error) {
            errorManager.logError('validation', 'User login failed', { email, error });
            return { success: false, error: 'Login failed. Please check your credentials.' };
        } finally {
            loadingManager.setLoading('user-login', false);
        }
    }

    // Training game workflow
    public async startTrainingGame(gameType: GameType): Promise<WorkflowResult> {
        if (!this.systemState.isAuthenticated) {
            return { success: false, error: 'Please sign in to start training' };
        }

        try {
            // Check calibration
            if (!calibrationManager.isCalibrated()) {
                return {
                    success: false,
                    error: 'Please calibrate your display first',
                    warnings: ['Display calibration required for accurate training']
                };
            }

            const game = gameSessionManager.startGame(gameType);
            this.systemState.currentGame = game;

            accessibilityManager.getScreenReader().announceGameStart(gameType);

            toastManager.showToast({
                type: 'info',
                title: 'Training Started',
                message: `${gameType} training session began`
            });

            return { success: true, data: game };
        } catch (error) {
            errorManager.logError('runtime', 'Failed to start training game', { gameType, error });
            return { success: false, error: 'Failed to start training session' };
        }
    }

    public async completeTrainingGame(): Promise<WorkflowResult> {
        if (!this.systemState.currentGame) {
            return { success: false, error: 'No active training session' };
        }

        try {
            const session = gameSessionManager.stopCurrentGame();

            if (session) {
                this.systemState.recentSessions.unshift(session);
                this.systemState.currentGame = null;

                // Generate AI analysis if enough data
                const allSessions = progressTracker.getTrainingSessions();
                if (allSessions.length >= 5) {
                    const analysis = await this.generateAIAnalysis(session.gameType);
                    if (analysis) {
                        toastManager.showToast({
                            type: 'info',
                            title: 'AI Analysis Ready',
                            message: 'Your performance analysis is available'
                        });
                    }
                }

                accessibilityManager.getScreenReader().announceGameEnd(
                    session.gameType,
                    session.score,
                    session.accuracy
                );

                return { success: true, data: session };
            } else {
                return { success: false, error: 'Failed to save training session' };
            }
        } catch (error) {
            errorManager.logError('runtime', 'Failed to complete training game', { error });
            return { success: false, error: 'Failed to complete training session' };
        }
    }

    // Diagnostic test workflow
    public async startDiagnosticTest(testType: TestType): Promise<WorkflowResult> {
        if (!this.systemState.isAuthenticated) {
            return { success: false, error: 'Please sign in to start diagnostic test' };
        }

        try {
            // Check calibration for tests that require it
            if (['acuity', 'contrast', 'field', 'micro'].includes(testType) && !calibrationManager.isCalibrated()) {
                return {
                    success: false,
                    error: 'Display calibration required for this test',
                    warnings: ['Accurate calibration is essential for diagnostic tests']
                };
            }

            const testManager = this.diagnosticManagers.get(testType);
            if (!testManager) {
                return { success: false, error: 'Test type not supported' };
            }

            // Initialize test based on type
            switch (testType) {
                case 'acuity':
                    const calibration = calibrationManager.getCalibrationData();
                    testManager.initializeTest(calibration?.viewingDistance || 600, calibration?.pixelsPerMm || 3.78);
                    break;
                case 'color':
                    testManager.initializeTest();
                    break;
                case 'contrast':
                    testManager.initializeTest(600, 60); // 600mm viewing distance, 60 pixels per degree
                    break;
                case 'field':
                    testManager.initializeTest('central-24', 'right');
                    break;
                case 'micro':
                    testManager.initializeTest('macular-10', false);
                    break;
            }

            this.systemState.currentTest = testManager;

            toastManager.showToast({
                type: 'info',
                title: 'Diagnostic Test Started',
                message: `${testType} test initialized`
            });

            return { success: true, data: testManager };
        } catch (error) {
            errorManager.logError('runtime', 'Failed to start diagnostic test', { testType, error });
            return { success: false, error: 'Failed to start diagnostic test' };
        }
    }

    public async completeDiagnosticTest(): Promise<WorkflowResult> {
        if (!this.systemState.currentTest) {
            return { success: false, error: 'No active diagnostic test' };
        }

        try {
            const result = this.systemState.currentTest.getTestResult();

            // Save result
            progressTracker.saveTestResult(result);
            this.systemState.recentTestResults.unshift(result);
            this.systemState.currentTest = null;

            toastManager.showToast({
                type: 'success',
                title: 'Test Complete',
                message: 'Diagnostic test results saved'
            });

            return { success: true, data: result };
        } catch (error) {
            errorManager.logError('runtime', 'Failed to complete diagnostic test', { error });
            return { success: false, error: 'Failed to complete diagnostic test' };
        }
    }

    // AI Analysis workflow
    public async generateAIAnalysis(gameType?: GameType): Promise<AIAnalysisResult | null> {
        if (!this.systemState.isAuthenticated) {
            return null;
        }

        loadingManager.setLoading('ai-analysis', true, 'Generating AI analysis...');

        try {
            const sessions = gameType
                ? progressTracker.getGameSessions(gameType)
                : progressTracker.getTrainingSessions();

            if (sessions.length < 5) {
                toastManager.showToast({
                    type: 'warning',
                    title: 'Insufficient Data',
                    message: 'Need at least 5 training sessions for AI analysis'
                });
                return null;
            }

            const analysisInput = {
                testType: gameType || 'overall',
                testResults: sessions.map(s => ({
                    score: s.score,
                    accuracy: s.accuracy,
                    details: s.metadata
                })),
                userProfile: this.systemState.user?.profile,
                historicalTrend: this.calculateTrend(sessions)
            };

            const analysis = analyzeLocally(analysisInput);

            toastManager.showToast({
                type: 'success',
                title: 'Analysis Complete',
                message: 'AI analysis generated successfully'
            });

            return analysis;
        } catch (error) {
            errorManager.logError('runtime', 'AI analysis failed', { gameType, error });
            return null;
        } finally {
            loadingManager.setLoading('ai-analysis', false);
        }
    }

    private calculateTrend(sessions: GameSession[]): { direction: 'improving' | 'stable' | 'declining'; changePercent: number } {
        if (sessions.length < 2) {
            return { direction: 'stable', changePercent: 0 };
        }

        const recent = sessions.slice(0, Math.min(5, sessions.length));
        const older = sessions.slice(5, Math.min(10, sessions.length));

        if (older.length === 0) {
            return { direction: 'stable', changePercent: 0 };
        }

        const recentAvg = recent.reduce((sum, s) => sum + s.score, 0) / recent.length;
        const olderAvg = older.reduce((sum, s) => sum + s.score, 0) / older.length;

        const changePercent = ((recentAvg - olderAvg) / olderAvg) * 100;

        let direction: 'improving' | 'stable' | 'declining' = 'stable';
        if (changePercent > 5) direction = 'improving';
        else if (changePercent < -5) direction = 'declining';

        return { direction, changePercent };
    }

    // Share workflow
    public async generateAndDownloadShareCard(session: GameSession): Promise<WorkflowResult> {
        try {
            const canvas = document.createElement('canvas');
            const shareData = {
                testType: session.gameType,
                testName: GameFactory.getGameConfig(session.gameType).name,
                score: session.score,
                date: new Date(session.timestamp).toLocaleDateString(),
                userName: this.systemState.user?.name || 'User',
                improvement: this.calculateImprovement(session.gameType),
                streak: progressTracker.getTrainingStreak().current
            };

            generateShareCard(canvas, shareData);
            downloadShareCard(canvas, `eyecare-${session.gameType}-${Date.now()}.png`);

            toastManager.showToast({
                type: 'success',
                title: 'Share Card Generated',
                message: 'Training result card downloaded successfully'
            });

            return { success: true };
        } catch (error) {
            errorManager.logError('runtime', 'Share card generation failed', { session, error });
            return { success: false, error: 'Failed to generate share card' };
        }
    }

    private calculateImprovement(gameType: GameType): number {
        const sessions = progressTracker.getGameSessions(gameType);
        if (sessions.length < 2) return 0;

        const latest = sessions[0].score;
        const previous = sessions[1].score;
        return Math.round(((latest - previous) / previous) * 100);
    }

    // System status and health
    public getSystemState(): SystemState {
        return { ...this.systemState };
    }

    public async performSystemHealthCheck(): Promise<ValidationResult> {
        const errors: string[] = [];
        const warnings: string[] = [];

        try {
            // Check storage availability
            if (!localStorage) {
                errors.push('LocalStorage not available');
            }

            // Check memory usage
            const performanceReport = performanceOptimizer.getPerformanceReport();
            if (performanceReport.metrics.memoryUsage && performanceReport.metrics.memoryUsage > 100) {
                warnings.push('High memory usage detected');
            }

            // Check calibration status
            if (!calibrationManager.isCalibrated()) {
                warnings.push('Display not calibrated');
            }

            // Check for recent errors
            const recentErrors = errorManager.getErrorLog().slice(0, 10);
            if (recentErrors.length > 5) {
                warnings.push('Multiple recent errors detected');
            }

        } catch (error) {
            errors.push(`Health check failed: ${error}`);
        }

        this.systemState.systemHealth = {
            allSystemsOperational: errors.length === 0,
            errors,
            warnings
        };

        return { isValid: errors.length === 0, errors: [...errors, ...warnings] };
    }

    // Cleanup and shutdown
    public async shutdown(): Promise<void> {
        loadingManager.setLoading('system-shutdown', true, 'Shutting down...');

        try {
            // Save any pending data
            if (this.systemState.currentGame) {
                await this.completeTrainingGame();
            }

            if (this.systemState.currentTest) {
                // Save test state for resumption
            }

            // Cleanup resources
            performanceOptimizer.destroy();

            this.initialized = false;

            toastManager.showToast({
                type: 'info',
                title: 'System Shutdown',
                message: 'EyeCare Pro has been shut down safely'
            });

        } finally {
            loadingManager.setLoading('system-shutdown', false);
        }
    }
}

// Export singleton instance
export const eyeCareProSystem = EyeCareProSystem.getInstance();

// Auto-initialize when imported
if (typeof window !== 'undefined') {
    eyeCareProSystem.initialize().then((result) => {
        if (!result.isValid) {
            console.error('EyeCare Pro initialization failed:', result.errors);
        }
    });
}