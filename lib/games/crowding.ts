// Crowding Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface CrowdingStimulus {
    targetLetter: string;
    flankerLetters: string[];
    targetSize: number; // font size in pixels
    spacing: number; // spacing between letters in pixels
    eccentricity: number; // distance from center in pixels
    angle: number; // angle from center in degrees
    x: number; // target x position
    y: number; // target y position
}

export class CrowdingGame extends BaseGame {
    private currentStimulus: CrowdingStimulus | null = null;
    private letters = ['C', 'D', 'H', 'K', 'N', 'O', 'R', 'S', 'V', 'Z'];
    private correctLetter = '';

    constructor() {
        const config: GameConfig = {
            name: 'Crowding Training',
            description: 'Reduce visual crowding effects',
            scientificBasis: [
                'Chung, S. T. (2007). Learning to identify crowded letters: Does it improve reading speed? Vision Research, 47(25), 3150-3159.',
                'Hussain, Z., Webb, B. S., Astle, A. T., & McGraw, P. V. (2012). Perceptual learning reduces crowding in amblyopia and in the normal periphery. Journal of Neuroscience, 32(2), 474-480.'
            ],
            difficultyLevels: 10,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Select target letter
        this.correctLetter = this.letters[Math.floor(Math.random() * this.letters.length)];

        // Generate flanker letters (different from target)
        const availableFlankers = this.letters.filter(l => l !== this.correctLetter);
        const numFlankers = Math.min(2 + Math.floor(this.state.difficulty / 2), 6);
        const flankerLetters: string[] = [];

        for (let i = 0; i < numFlankers; i++) {
            flankerLetters.push(availableFlankers[Math.floor(Math.random() * availableFlankers.length)]);
        }

        // Calculate parameters based on difficulty
        const targetSize = Math.max(20, 40 - this.state.difficulty * 2);
        const baseSpacing = targetSize * 1.5; // Base spacing relative to letter size
        const spacingMultiplier = Math.max(0.3, 1.2 - this.state.difficulty * 0.08); // Closer spacing = harder
        const spacing = baseSpacing * spacingMultiplier;

        // Eccentricity (distance from center) - further = harder
        const eccentricity = Math.min(50 + this.state.difficulty * 15, 200);
        const angle = Math.random() * 360; // Random angle

        // Calculate target position
        const centerX = 400;
        const centerY = 300;
        const x = centerX + eccentricity * Math.cos(angle * Math.PI / 180);
        const y = centerY + eccentricity * Math.sin(angle * Math.PI / 180);

        this.currentStimulus = {
            targetLetter: this.correctLetter,
            flankerLetters,
            targetSize,
            spacing,
            eccentricity,
            angle,
            x,
            y
        };
    }

    processResponse(response: string): boolean {
        if (!this.currentStimulus) return false;
        return response.toUpperCase() === this.correctLetter;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Crowding Training: Look at the fixation cross in the center, then identify the middle letter in the peripheral letter string.
                 Keep your eyes on the center cross and use peripheral vision to identify the target letter.
                 Type the letter you see in the middle of the group.
                 Available letters: ${this.letters.join(', ')}`,
            zh: `拥挤效应训练：注视中心的十字，然后识别周边字母串中间的字母。
                 保持眼睛注视中心十字，使用周边视觉识别目标字母。
                 输入你在组中间看到的字母。
                 可用字母：${this.letters.join(', ')}`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'crowding';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): CrowdingStimulus | null {
        return this.currentStimulus;
    }

    // Generate crowding stimulus data for canvas rendering
    generateCrowdingData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with gray background
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, width, height);

        // Draw fixation cross at center
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        const centerX = width / 2;
        const centerY = height / 2;
        const crossSize = 10;

        ctx.beginPath();
        ctx.moveTo(centerX - crossSize, centerY);
        ctx.lineTo(centerX + crossSize, centerY);
        ctx.moveTo(centerX, centerY - crossSize);
        ctx.lineTo(centerX, centerY + crossSize);
        ctx.stroke();

        // Set up text rendering
        const { targetLetter, flankerLetters, targetSize, spacing, x, y } = this.currentStimulus;
        ctx.font = `${targetSize}px Arial`;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Calculate total string length and positions
        const totalLetters = flankerLetters.length + 1; // flankers + target
        const targetIndex = Math.floor(totalLetters / 2); // Target in the middle
        const startX = x - (totalLetters - 1) * spacing / 2;

        // Draw letters
        for (let i = 0; i < totalLetters; i++) {
            const letterX = startX + i * spacing;
            const letter = i === targetIndex ? targetLetter : flankerLetters[i < targetIndex ? i : i - 1];

            ctx.fillText(letter, letterX, y);
        }

        return ctx.getImageData(0, 0, width, height);
    }

    // Get current critical spacing for analysis
    getCriticalSpacing(): number {
        if (!this.currentStimulus) return 0;
        return this.currentStimulus.spacing;
    }

    // Get current eccentricity for analysis
    getCurrentEccentricity(): number {
        if (!this.currentStimulus) return 0;
        return this.currentStimulus.eccentricity;
    }

    // Calculate crowding ratio (spacing / eccentricity)
    getCrowdingRatio(): number {
        if (!this.currentStimulus) return 0;
        return this.currentStimulus.spacing / this.currentStimulus.eccentricity;
    }

    // Get available letters for UI
    getAvailableLetters(): string[] {
        return [...this.letters];
    }

    // Calculate critical spacing in degrees of visual angle
    getCriticalSpacingDegrees(viewingDistanceMm: number, pixelsPerMm: number): number {
        const spacingPx = this.getCriticalSpacing();
        const spacingMm = spacingPx / pixelsPerMm;
        const spacingDegrees = Math.atan(spacingMm / viewingDistanceMm) * (180 / Math.PI);
        return spacingDegrees;
    }

    // Estimate crowding zone size
    getCrowdingZoneSize(): number {
        // Crowding zone is typically 0.4-0.5 times the eccentricity
        return this.getCurrentEccentricity() * 0.45;
    }

    // Check if current spacing is within crowding zone
    isWithinCrowdingZone(): boolean {
        return this.getCriticalSpacing() < this.getCrowdingZoneSize();
    }
}