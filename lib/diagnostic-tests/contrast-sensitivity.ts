// Contrast Sensitivity Function (CSF) Test Implementation
import type { TestResult, ValidationResult } from '../types';
import { validateTestResult } from '../validation';

export interface CSFStimulus {
    spatialFrequency: number; // cycles per degree
    contrast: number; // 0-1 (Michelson contrast)
    orientation: number; // degrees (0, 45, 90, 135)
    phase: number; // Gabor phase
    size: number; // stimulus size in pixels
    x: number;
    y: number;
}

export interface CSFTrial {
    stimulus: CSFStimulus;
    response?: 'detected' | 'not-detected';
    correct?: boolean;
    reactionTime?: number;
}

export interface CSFFrequencyTest {
    spatialFrequency: number;
    trials: CSFTrial[];
    threshold?: number; // Final contrast threshold
    completed: boolean;
}

export interface ContrastSensitivityTest {
    frequencies: CSFFrequencyTest[];
    currentFrequency: number;
    currentTrial: number;
    viewingDistance: number;
    pixelsPerDegree: number;
    testComplete: boolean;
    startTime: number;
}

export class ContrastSensitivityTestManager {
    private test: ContrastSensitivityTest | null = null;

    // Standard spatial frequencies for CSF testing (cycles per degree)
    private testFrequencies = [0.5, 1.0, 2.0, 4.0, 8.0, 16.0];

    // Contrast levels for adaptive testing
    private contrastLevels = [
        0.8, 0.6, 0.4, 0.3, 0.2, 0.15, 0.1, 0.08, 0.06, 0.04, 0.03, 0.02, 0.015, 0.01, 0.008, 0.006, 0.004, 0.003, 0.002, 0.001
    ];

    initializeTest(viewingDistance: number, pixelsPerDegree: number): void {
        const startTime = Date.now();

        const frequencies: CSFFrequencyTest[] = this.testFrequencies.map(freq => ({
            spatialFrequency: freq,
            trials: [],
            completed: false
        }));

        this.test = {
            frequencies,
            currentFrequency: 0,
            currentTrial: 0,
            viewingDistance,
            pixelsPerDegree,
            testComplete: false,
            startTime
        };
    }

    // Generate Gabor patch stimulus
    private generateGaborStimulus(
        spatialFrequency: number,
        contrast: number,
        pixelsPerDegree: number
    ): CSFStimulus {
        const orientation = Math.random() * 180; // Random orientation
        const phase = Math.random() * 2 * Math.PI; // Random phase
        const sizeDegrees = 4; // 4 degrees visual angle
        const size = sizeDegrees * pixelsPerDegree;

        return {
            spatialFrequency,
            contrast,
            orientation,
            phase,
            size,
            x: 400, // Center horizontally
            y: 300  // Center vertically
        };
    }

    // Start next trial using adaptive staircase procedure
    presentNextStimulus(): CSFStimulus | null {
        if (!this.test || this.test.testComplete) return null;

        const currentFreqTest = this.test.frequencies[this.test.currentFrequency];
        if (currentFreqTest.completed) {
            this.moveToNextFrequency();
            return this.presentNextStimulus();
        }

        // Determine contrast level using adaptive staircase
        const contrast = this.getNextContrastLevel(currentFreqTest);

        const stimulus = this.generateGaborStimulus(
            currentFreqTest.spatialFrequency,
            contrast,
            this.test.pixelsPerDegree
        );

        const trial: CSFTrial = {
            stimulus
        };

        currentFreqTest.trials.push(trial);
        this.test.currentTrial = currentFreqTest.trials.length - 1;

        return stimulus;
    }

    private getNextContrastLevel(freqTest: CSFFrequencyTest): number {
        if (freqTest.trials.length === 0) {
            // Start with medium contrast
            return 0.2;
        }

        // Simple adaptive staircase: decrease contrast after correct, increase after incorrect
        const lastTrial = freqTest.trials[freqTest.trials.length - 1];
        const lastContrast = lastTrial.stimulus.contrast;
        const lastCorrect = lastTrial.correct;

        let newContrast = lastContrast;

        if (lastCorrect) {
            // Decrease contrast (make harder)
            const currentIndex = this.contrastLevels.findIndex(c => Math.abs(c - lastContrast) < 0.001);
            if (currentIndex < this.contrastLevels.length - 1) {
                newContrast = this.contrastLevels[currentIndex + 1];
            }
        } else {
            // Increase contrast (make easier)
            const currentIndex = this.contrastLevels.findIndex(c => Math.abs(c - lastContrast) < 0.001);
            if (currentIndex > 0) {
                newContrast = this.contrastLevels[currentIndex - 1];
            }
        }

        return newContrast;
    }

    // Record user response
    recordResponse(detected: boolean, reactionTime: number): boolean {
        if (!this.test) return false;

        const currentFreqTest = this.test.frequencies[this.test.currentFrequency];
        const currentTrial = currentFreqTest.trials[this.test.currentTrial];

        if (!currentTrial) return false;

        // For CSF, stimulus is always present, so "detected" is always correct
        // In a real implementation, you'd have catch trials with no stimulus
        currentTrial.response = detected ? 'detected' : 'not-detected';
        currentTrial.correct = detected; // Simplified - assume stimulus always present
        currentTrial.reactionTime = reactionTime;

        // Check if this frequency test is complete
        if (this.shouldCompleteFrequency(currentFreqTest)) {
            this.completeFrequencyTest(currentFreqTest);
        }

        return currentTrial.correct;
    }

    private shouldCompleteFrequency(freqTest: CSFFrequencyTest): boolean {
        // Complete after 20 trials or when threshold is stable
        if (freqTest.trials.length >= 20) return true;

        // Check for threshold stability (simplified)
        if (freqTest.trials.length >= 10) {
            const recentTrials = freqTest.trials.slice(-6);
            const recentContrasts = recentTrials.map(t => t.stimulus.contrast);
            const maxContrast = Math.max(...recentContrasts);
            const minContrast = Math.min(...recentContrasts);

            // If range is small, threshold is stable
            return (maxContrast - minContrast) < 0.01;
        }

        return false;
    }

    private completeFrequencyTest(freqTest: CSFFrequencyTest): void {
        // Calculate threshold using simple method
        const correctTrials = freqTest.trials.filter(t => t.correct);
        if (correctTrials.length > 0) {
            const thresholdContrasts = correctTrials.map(t => t.stimulus.contrast);
            freqTest.threshold = Math.min(...thresholdContrasts);
        } else {
            freqTest.threshold = 1.0; // Maximum contrast if no correct responses
        }

        freqTest.completed = true;
    }

    private moveToNextFrequency(): void {
        if (!this.test) return;

        this.test.currentFrequency++;
        this.test.currentTrial = 0;

        if (this.test.currentFrequency >= this.test.frequencies.length) {
            this.test.testComplete = true;
        }
    }

    isTestComplete(): boolean {
        return this.test?.testComplete || false;
    }

    getTestResult(): TestResult {
        if (!this.test || !this.test.testComplete) {
            throw new Error('Test not complete');
        }

        const duration = (Date.now() - this.test.startTime) / 1000;

        // Calculate overall CSF score
        const csfScore = this.calculateCSFScore();

        // Generate CSF curve data
        const csfCurve = this.test.frequencies.map(freq => ({
            spatialFrequency: freq.spatialFrequency,
            sensitivity: freq.threshold ? 1 / freq.threshold : 0,
            threshold: freq.threshold || 1.0
        }));

        const result: TestResult = {
            id: `csf_${Date.now()}`,
            testType: 'contrast',
            timestamp: this.test.startTime,
            score: Math.round(csfScore * 100),
            details: {
                csfCurve,
                peakSensitivity: Math.max(...csfCurve.map(c => c.sensitivity)),
                peakFrequency: csfCurve.find(c => c.sensitivity === Math.max(...csfCurve.map(cc => cc.sensitivity)))?.spatialFrequency,
                areaUnderCurve: this.calculateAreaUnderCurve(csfCurve),
                duration,
                totalTrials: this.test.frequencies.reduce((sum, freq) => sum + freq.trials.length, 0),
                frequencyResults: this.test.frequencies.map(freq => ({
                    spatialFrequency: freq.spatialFrequency,
                    threshold: freq.threshold,
                    sensitivity: freq.threshold ? 1 / freq.threshold : 0,
                    trialsCompleted: freq.trials.length,
                    averageReactionTime: this.calculateAverageReactionTime(freq.trials)
                })),
                interpretation: this.interpretCSFResults(csfCurve),
                recommendations: this.getCSFRecommendations(csfScore)
            }
        };

        // Validate result
        const validation = validateTestResult(result);
        if (!validation.isValid) {
            throw new Error(`Invalid test result: ${validation.errors.join(', ')}`);
        }

        return result;
    }

    private calculateCSFScore(): number {
        if (!this.test) return 0;

        // Calculate normalized score based on sensitivity values
        let totalSensitivity = 0;
        let validFrequencies = 0;

        for (const freq of this.test.frequencies) {
            if (freq.threshold && freq.threshold < 1.0) {
                totalSensitivity += 1 / freq.threshold;
                validFrequencies++;
            }
        }

        if (validFrequencies === 0) return 0;

        const averageSensitivity = totalSensitivity / validFrequencies;

        // Normalize to 0-1 scale (typical peak sensitivity is around 100-200)
        return Math.min(averageSensitivity / 200, 1.0);
    }

    private calculateAreaUnderCurve(csfCurve: Array<{ spatialFrequency: number; sensitivity: number }>): number {
        let area = 0;

        for (let i = 1; i < csfCurve.length; i++) {
            const prev = csfCurve[i - 1];
            const curr = csfCurve[i];

            // Trapezoidal integration
            const width = Math.log10(curr.spatialFrequency) - Math.log10(prev.spatialFrequency);
            const height = (prev.sensitivity + curr.sensitivity) / 2;
            area += width * height;
        }

        return area;
    }

    private calculateAverageReactionTime(trials: CSFTrial[]): number {
        const validTrials = trials.filter(t => t.reactionTime && t.reactionTime > 0);
        if (validTrials.length === 0) return 0;

        const totalTime = validTrials.reduce((sum, t) => sum + (t.reactionTime || 0), 0);
        return totalTime / validTrials.length;
    }

    private interpretCSFResults(csfCurve: Array<{ spatialFrequency: number; sensitivity: number }>): string {
        const peakSensitivity = Math.max(...csfCurve.map(c => c.sensitivity));

        if (peakSensitivity > 150) {
            return 'Excellent contrast sensitivity across all spatial frequencies';
        } else if (peakSensitivity > 100) {
            return 'Good contrast sensitivity with normal function';
        } else if (peakSensitivity > 50) {
            return 'Mild reduction in contrast sensitivity';
        } else if (peakSensitivity > 25) {
            return 'Moderate contrast sensitivity impairment';
        } else {
            return 'Significant contrast sensitivity deficits detected';
        }
    }

    private getCSFRecommendations(score: number): string[] {
        const recommendations: string[] = [];

        if (score > 0.8) {
            recommendations.push('Excellent contrast sensitivity function');
            recommendations.push('Continue regular eye health maintenance');
        } else if (score > 0.6) {
            recommendations.push('Good contrast sensitivity with minor variations');
            recommendations.push('Monitor for changes during regular eye exams');
        } else if (score > 0.4) {
            recommendations.push('Mild contrast sensitivity reduction detected');
            recommendations.push('Consider comprehensive eye examination');
            recommendations.push('May benefit from contrast enhancement training');
        } else if (score > 0.2) {
            recommendations.push('Moderate contrast sensitivity impairment');
            recommendations.push('Professional eye examination recommended');
            recommendations.push('Consider vision rehabilitation services');
        } else {
            recommendations.push('Significant contrast sensitivity deficits');
            recommendations.push('Urgent professional eye examination recommended');
            recommendations.push('May require specialized low vision services');
        }

        return recommendations;
    }

    // Generate CSF test display for canvas rendering
    generateCSFDisplay(width: number, height: number): ImageData {
        if (!this.test) {
            throw new Error('Test not initialized');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with neutral gray background
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, width, height);

        // Draw instructions
        ctx.fillStyle = '#000000';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Look at the center and press SPACE if you see the pattern', width / 2, 50);

        // Draw fixation cross
        this.drawFixationCross(ctx, width / 2, height / 2);

        return ctx.getImageData(0, 0, width, height);
    }

    // Generate Gabor patch for current stimulus
    generateGaborPatch(stimulus: CSFStimulus): ImageData {
        const canvas = document.createElement('canvas');
        canvas.width = stimulus.size;
        canvas.height = stimulus.size;
        const ctx = canvas.getContext('2d')!;

        const imageData = ctx.createImageData(stimulus.size, stimulus.size);
        const data = imageData.data;

        const centerX = stimulus.size / 2;
        const centerY = stimulus.size / 2;
        const sigma = stimulus.size / 6; // Gaussian envelope standard deviation

        for (let y = 0; y < stimulus.size; y++) {
            for (let x = 0; x < stimulus.size; x++) {
                const dx = x - centerX;
                const dy = y - centerY;

                // Rotate coordinates based on orientation
                const angle = (stimulus.orientation * Math.PI) / 180;
                const rotX = dx * Math.cos(angle) + dy * Math.sin(angle);
                const rotY = -dx * Math.sin(angle) + dy * Math.cos(angle);

                // Calculate Gabor function
                const gaussian = Math.exp(-(rotX * rotX + rotY * rotY) / (2 * sigma * sigma));
                const sinusoid = Math.sin(2 * Math.PI * stimulus.spatialFrequency * rotX / stimulus.size + stimulus.phase);
                const gabor = gaussian * sinusoid;

                // Convert to grayscale value
                const grayValue = 128 + stimulus.contrast * 127 * gabor;
                const clampedValue = Math.max(0, Math.min(255, grayValue));

                const index = (y * stimulus.size + x) * 4;
                data[index] = clampedValue;     // R
                data[index + 1] = clampedValue; // G
                data[index + 2] = clampedValue; // B
                data[index + 3] = 255;          // A
            }
        }

        return imageData;
    }

    private drawFixationCross(ctx: CanvasRenderingContext2D, x: number, y: number): void {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.beginPath();

        // Horizontal line
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x + 10, y);

        // Vertical line
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x, y + 10);

        ctx.stroke();
    }

    // Get current test state
    getTestState(): ContrastSensitivityTest | null {
        return this.test;
    }

    // Reset test
    reset(): void {
        this.test = null;
    }

    // Get CSF education information
    getCSFInfo(): {
        description: string;
        importance: string[];
        factors: string[];
    } {
        return {
            description: 'Contrast Sensitivity Function (CSF) measures your ability to detect differences in brightness across various spatial frequencies, providing a comprehensive assessment of visual function beyond simple acuity.',
            importance: [
                'Detects early vision problems not caught by standard eye charts',
                'Assesses real-world visual function like reading and driving',
                'Monitors progression of eye diseases and treatment effectiveness',
                'Evaluates visual quality after refractive surgery'
            ],
            factors: [
                'Age-related decline in contrast sensitivity',
                'Cataracts reduce contrast across all frequencies',
                'Glaucoma affects peripheral contrast detection',
                'Diabetic retinopathy impacts central vision contrast',
                'Dry eye can cause fluctuating contrast sensitivity'
            ]
        };
    }
}