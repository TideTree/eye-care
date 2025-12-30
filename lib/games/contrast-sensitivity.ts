// Contrast Sensitivity Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface ContrastStimulus {
    frequency: number; // spatial frequency in cycles per degree
    contrast: number; // 0-1
    orientation: number; // degrees
    phase: number; // 0-2π
    size: number; // diameter in pixels
    x: number; // center x position
    y: number; // center y position
    present: boolean; // whether stimulus is present or just noise
}

export class ContrastSensitivityGame extends BaseGame {
    private currentStimulus: ContrastStimulus | null = null;
    private spatialFrequencies = [0.5, 1, 2, 4, 8, 16]; // cycles per degree

    constructor() {
        const config: GameConfig = {
            name: 'Contrast Sensitivity Training',
            description: 'Train contrast detection capabilities',
            scientificBasis: [
                'Tan, D. T., & Fong, A. (2008). Efficacy of neural vision therapy to enhance contrast sensitivity function and visual acuity in low myopia. Journal of Cataract & Refractive Surgery, 34(4), 570-577.',
                'Campana, G., Camilleri, R., Pavan, A., Veronese, A., & Lo Giudice, G. (2014). Improving visual functions in adult amblyopia with combined perceptual training and transcranial random noise stimulation (tRNS): a pilot study. Frontiers in Psychology, 5, 1402.'
            ],
            difficultyLevels: 12,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Select spatial frequency based on difficulty
        const frequencyIndex = Math.min(
            Math.floor(this.state.difficulty / 2),
            this.spatialFrequencies.length - 1
        );
        const frequency = this.spatialFrequencies[frequencyIndex];

        // Calculate contrast threshold based on difficulty
        // Higher difficulty = lower contrast (harder to see)
        const baseContrast = this.getContrastThreshold(frequency);
        const difficultyMultiplier = Math.max(0.1, 1 - (this.state.difficulty * 0.08));
        const contrast = baseContrast * difficultyMultiplier;

        // Randomly decide if stimulus is present (2-alternative forced choice)
        const present = Math.random() > 0.5;

        this.currentStimulus = {
            frequency,
            contrast: present ? contrast : 0, // No contrast if not present
            orientation: Math.random() * 180, // Random orientation
            phase: Math.random() * 2 * Math.PI,
            size: 200, // Fixed size
            x: 400 + (Math.random() - 0.5) * 100, // Center with jitter
            y: 300 + (Math.random() - 0.5) * 100,
            present
        };
    }

    private getContrastThreshold(frequency: number): number {
        // Approximate human contrast sensitivity function
        // Peak sensitivity around 3-4 cycles per degree
        const logFreq = Math.log10(frequency);
        const logSensitivity = 2.6 - 2.2 * Math.pow(logFreq - 0.6, 2);
        const sensitivity = Math.pow(10, logSensitivity);
        return 1 / sensitivity; // Convert sensitivity to threshold
    }

    processResponse(response: 'present' | 'absent'): boolean {
        if (!this.currentStimulus) return false;

        const correct = this.currentStimulus.present ?
            response === 'present' :
            response === 'absent';

        return correct;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Contrast Sensitivity Training: Look at the center of the screen and detect whether a faint grating pattern is present.
                 Press 'P' if you see a pattern, 'A' if you see only noise.
                 The patterns will become fainter as you improve.
                 Focus on the center and use your peripheral vision.`,
            zh: `对比敏感度训练：注视屏幕中心，检测是否存在微弱的条纹图案。
                 如果看到图案按'P'键，如果只看到噪声按'A'键。
                 随着你的进步，图案会变得更加微弱。
                 专注于中心并使用周边视觉。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'contrast';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): ContrastStimulus | null {
        return this.currentStimulus;
    }

    // Generate contrast sensitivity stimulus data for canvas rendering
    generateContrastData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        const imageData = ctx.createImageData(width, height);
        const data = imageData.data;

        const { frequency, contrast, orientation, phase, size, x, y, present } = this.currentStimulus;
        const orientationRad = (orientation * Math.PI) / 180;
        const sigma = size / 6; // Standard deviation of Gaussian envelope

        // Add background noise
        const noiseLevel = 0.1;

        for (let py = 0; py < height; py++) {
            for (let px = 0; px < width; px++) {
                const dx = px - x;
                const dy = py - y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                let intensity = 128; // Gray background

                // Add noise everywhere
                const noise = (Math.random() - 0.5) * noiseLevel * 255;
                intensity += noise;

                if (present && distance <= size / 2) {
                    // Rotate coordinates
                    const rotX = dx * Math.cos(orientationRad) + dy * Math.sin(orientationRad);

                    // Gaussian envelope
                    const gaussian = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));

                    // Sinusoidal grating
                    const grating = Math.sin(2 * Math.PI * frequency * rotX / 100 + phase);

                    // Combine Gaussian and grating with contrast
                    const stimulusValue = gaussian * grating * contrast * 127;
                    intensity += stimulusValue;
                }

                // Clamp intensity to valid range
                intensity = Math.max(0, Math.min(255, Math.round(intensity)));

                const index = (py * width + px) * 4;
                data[index] = intensity;     // Red
                data[index + 1] = intensity; // Green
                data[index + 2] = intensity; // Blue
                data[index + 3] = 255;       // Alpha
            }
        }

        return imageData;
    }

    // Get current contrast threshold for display
    getCurrentContrastThreshold(): number {
        if (!this.currentStimulus) return 0;
        return this.currentStimulus.contrast;
    }

    // Get current spatial frequency for display
    getCurrentSpatialFrequency(): number {
        if (!this.currentStimulus) return 0;
        return this.currentStimulus.frequency;
    }

    // Calculate contrast sensitivity function data for progress display
    getCSFData(): Array<{ frequency: number; sensitivity: number; threshold: number }> {
        return this.spatialFrequencies.map(freq => {
            const threshold = this.getContrastThreshold(freq);
            return {
                frequency: freq,
                sensitivity: 1 / threshold,
                threshold: threshold
            };
        });
    }
}