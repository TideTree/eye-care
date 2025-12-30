// Gabor Patch Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface GaborStimulus {
    orientation: number; // degrees (0-180)
    contrast: number; // 0-1
    frequency: number; // cycles per degree
    phase: number; // 0-2π
    size: number; // diameter in pixels
    x: number; // center x position
    y: number; // center y position
}

export class GaborPatchGame extends BaseGame {
    private currentStimulus: GaborStimulus | null = null;
    private correctOrientation: 'left' | 'right' = 'left';

    constructor() {
        const config: GameConfig = {
            name: 'Gabor Patch Training',
            description: 'Improve visual acuity with orientation discrimination',
            scientificBasis: [
                'Polat, U. (2009). Making perceptual learning practical to improve visual functions. Vision Research, 49(21), 2566-2573.',
                'Lu, Z. L., & Dosher, B. A. (2004). Perceptual learning retunes the perceptual template in foveal orientation identification. Journal of Vision, 4(1), 44-56.'
            ],
            difficultyLevels: 10,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Generate Gabor patch parameters based on difficulty
        const baseOrientation = Math.random() > 0.5 ? 45 : 135; // Left or right tilt
        const orientationJitter = Math.max(1, 20 - (this.state.difficulty * 2)); // Smaller jitter = harder

        this.correctOrientation = baseOrientation === 45 ? 'right' : 'left';

        this.currentStimulus = {
            orientation: baseOrientation + (Math.random() - 0.5) * orientationJitter,
            contrast: Math.max(0.1, 1 - (this.state.difficulty * 0.05)), // Lower contrast = harder
            frequency: 2 + (this.state.difficulty * 0.2), // Higher frequency = harder
            phase: Math.random() * 2 * Math.PI,
            size: Math.max(50, 100 - (this.state.difficulty * 3)), // Smaller size = harder
            x: 400 + (Math.random() - 0.5) * 100, // Center with some jitter
            y: 300 + (Math.random() - 0.5) * 100
        };
    }

    processResponse(response: 'left' | 'right'): boolean {
        if (!this.currentStimulus) return false;
        return response === this.correctOrientation;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Gabor Patch Training: Look at the tilted pattern and identify whether it's tilted left or right. 
                 Press LEFT arrow for left tilt, RIGHT arrow for right tilt. 
                 The pattern will become more subtle as you improve.`,
            zh: `Gabor斑块训练：观察倾斜的图案，识别它是向左还是向右倾斜。
                 左倾斜按左箭头键，右倾斜按右箭头键。
                 随着你的进步，图案会变得更加微妙。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'gabor';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): GaborStimulus | null {
        return this.currentStimulus;
    }

    // Generate Gabor patch data for canvas rendering
    generateGaborData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        const imageData = ctx.createImageData(width, height);
        const data = imageData.data;

        const { orientation, contrast, frequency, phase, size, x, y } = this.currentStimulus;
        const orientationRad = (orientation * Math.PI) / 180;
        const sigma = size / 6; // Standard deviation of Gaussian envelope

        for (let py = 0; py < height; py++) {
            for (let px = 0; px < width; px++) {
                const dx = px - x;
                const dy = py - y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance <= size / 2) {
                    // Rotate coordinates
                    const rotX = dx * Math.cos(orientationRad) + dy * Math.sin(orientationRad);
                    const rotY = -dx * Math.sin(orientationRad) + dy * Math.cos(orientationRad);

                    // Gaussian envelope
                    const gaussian = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));

                    // Sinusoidal grating
                    const grating = Math.sin(2 * Math.PI * frequency * rotX / 100 + phase);

                    // Combine Gaussian and grating
                    const gaborValue = gaussian * grating * contrast;

                    // Convert to RGB (grayscale)
                    const intensity = Math.round(128 + gaborValue * 127);
                    const index = (py * width + px) * 4;

                    data[index] = intensity;     // Red
                    data[index + 1] = intensity; // Green
                    data[index + 2] = intensity; // Blue
                    data[index + 3] = 255;       // Alpha
                } else {
                    // Background
                    const index = (py * width + px) * 4;
                    data[index] = 128;     // Gray background
                    data[index + 1] = 128;
                    data[index + 2] = 128;
                    data[index + 3] = 255;
                }
            }
        }

        return imageData;
    }
}