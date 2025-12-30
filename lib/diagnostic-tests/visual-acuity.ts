// Visual Acuity Test (LogMAR) Implementation
import type { TestResult, ValidationResult } from '../types';
import { validateTestResult } from '../validation';

export interface LogMARLetter {
    letter: string;
    size: number; // LogMAR size
    x: number;
    y: number;
    presented: boolean;
    correct?: boolean;
}

export interface LogMARLine {
    logmarSize: number; // LogMAR value (0.0, 0.1, 0.2, etc.)
    letters: LogMARLetter[];
    threshold: number; // Number of letters needed to pass this line
    passed?: boolean;
}

export interface VisualAcuityTest {
    lines: LogMARLine[];
    currentLine: number;
    currentLetter: number;
    viewingDistance: number; // in mm
    pixelsPerMm: number;
    testEye: 'left' | 'right' | 'both';
    finalAcuity?: number; // Final LogMAR acuity
}

export class VisualAcuityTestManager {
    private test: VisualAcuityTest | null = null;
    private letters = ['C', 'D', 'H', 'K', 'N', 'O', 'R', 'S', 'V', 'Z'];
    private startTime: number = 0;

    // LogMAR chart configuration
    private logmarSizes = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0.0, -0.1, -0.2];

    initializeTest(
        viewingDistance: number,
        pixelsPerMm: number,
        testEye: 'left' | 'right' | 'both' = 'both'
    ): void {
        this.startTime = Date.now();

        const lines: LogMARLine[] = this.logmarSizes.map(logmarSize => ({
            logmarSize,
            letters: this.generateLettersForLine(logmarSize, viewingDistance, pixelsPerMm),
            threshold: 3 // Need 3 out of 5 letters correct to pass
        }));

        this.test = {
            lines,
            currentLine: 0, // Start with largest letters (LogMAR 1.0)
            currentLetter: 0,
            viewingDistance,
            pixelsPerMm,
            testEye,
            finalAcuity: undefined
        };
    }

    private generateLettersForLine(
        logmarSize: number,
        viewingDistance: number,
        pixelsPerMm: number
    ): LogMARLetter[] {
        const letters: LogMARLetter[] = [];
        const letterSizeMm = this.calculateLetterSize(logmarSize, viewingDistance);
        const letterSizePx = letterSizeMm * pixelsPerMm;

        // Generate 5 random letters for this line
        const selectedLetters = this.getRandomLetters(5);
        const spacing = letterSizePx * 1.5; // Standard spacing
        const startX = 400 - (4 * spacing) / 2; // Center the line

        for (let i = 0; i < 5; i++) {
            letters.push({
                letter: selectedLetters[i],
                size: letterSizePx,
                x: startX + i * spacing,
                y: 300, // Center vertically
                presented: false
            });
        }

        return letters;
    }

    private calculateLetterSize(logmarSize: number, viewingDistance: number): number {
        // LogMAR formula: Letter height = 5 * 10^(LogMAR) arcminutes
        // Convert to mm at viewing distance
        const arcMinutes = 5 * Math.pow(10, logmarSize);
        const radians = (arcMinutes / 60) * (Math.PI / 180);
        const heightMm = viewingDistance * Math.tan(radians);
        return heightMm;
    }

    private getRandomLetters(count: number): string[] {
        const shuffled = [...this.letters].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }

    getCurrentLine(): LogMARLine | null {
        if (!this.test || this.test.currentLine >= this.test.lines.length) {
            return null;
        }
        return this.test.lines[this.test.currentLine];
    }

    getCurrentLetter(): LogMARLetter | null {
        const line = this.getCurrentLine();
        if (!line || this.test!.currentLetter >= line.letters.length) {
            return null;
        }
        return line.letters[this.test!.currentLetter];
    }

    presentNextLetter(): LogMARLetter | null {
        const letter = this.getCurrentLetter();
        if (letter) {
            letter.presented = true;
        }
        return letter;
    }

    recordResponse(response: string): boolean {
        const letter = this.getCurrentLetter();
        if (!letter || !letter.presented) {
            return false;
        }

        const correct = response.toUpperCase() === letter.letter;
        letter.correct = correct;

        // Move to next letter
        this.test!.currentLetter++;

        // Check if line is complete
        if (this.test!.currentLetter >= this.getCurrentLine()!.letters.length) {
            this.evaluateLine();
            this.moveToNextLine();
        }

        return correct;
    }

    private evaluateLine(): void {
        const line = this.getCurrentLine();
        if (!line) return;

        const correctCount = line.letters.filter(l => l.correct === true).length;
        line.passed = correctCount >= line.threshold;
    }

    private moveToNextLine(): void {
        if (!this.test) return;

        const currentLine = this.getCurrentLine();
        if (!currentLine) return;

        if (currentLine.passed && this.test.currentLine < this.test.lines.length - 1) {
            // Move to smaller letters (better acuity)
            this.test.currentLine++;
            this.test.currentLetter = 0;
        } else {
            // Test complete - calculate final acuity
            this.calculateFinalAcuity();
        }
    }

    private calculateFinalAcuity(): void {
        if (!this.test) return;

        // Find the smallest line that was passed
        let bestAcuity = 1.0; // Worst possible acuity

        for (let i = this.test.lines.length - 1; i >= 0; i--) {
            const line = this.test.lines[i];
            if (line.passed) {
                bestAcuity = line.logmarSize;
                break;
            }
        }

        // Apply interpolation for partial credit
        const currentLine = this.getCurrentLine();
        if (currentLine && !currentLine.passed) {
            const correctCount = currentLine.letters.filter(l => l.correct === true).length;
            const partialCredit = correctCount / currentLine.letters.length;
            const lineStep = 0.1; // LogMAR step between lines
            bestAcuity += lineStep * (1 - partialCredit);
        }

        this.test.finalAcuity = Math.round(bestAcuity * 10) / 10; // Round to 1 decimal place
    }

    isTestComplete(): boolean {
        if (!this.test) return false;

        const currentLine = this.getCurrentLine();
        return !currentLine || (currentLine && !currentLine.passed && this.test.currentLetter >= currentLine.letters.length);
    }

    getTestResult(): TestResult {
        if (!this.test || !this.isTestComplete()) {
            throw new Error('Test not complete');
        }

        const duration = (Date.now() - this.startTime) / 1000;
        const acuity = this.test.finalAcuity || 1.0;

        // Convert LogMAR to other formats
        const snellenEquivalent = this.logmarToSnellen(acuity);
        const decimalAcuity = Math.pow(10, -acuity);

        const result: TestResult = {
            id: `acuity_${Date.now()}`,
            testType: 'acuity',
            timestamp: this.startTime,
            score: Math.round((1.0 - Math.min(acuity, 1.0)) * 100), // Higher score for better acuity
            details: {
                logmarAcuity: acuity,
                snellenEquivalent,
                decimalAcuity: Math.round(decimalAcuity * 100) / 100,
                testEye: this.test.testEye,
                viewingDistance: this.test.viewingDistance,
                duration,
                linesCompleted: this.test.lines.filter(l => l.passed).length,
                totalLines: this.test.lines.length,
                lineResults: this.test.lines.map(line => ({
                    logmarSize: line.logmarSize,
                    passed: line.passed,
                    correctLetters: line.letters.filter(l => l.correct === true).length,
                    totalLetters: line.letters.length
                }))
            }
        };

        // Validate result
        const validation = validateTestResult(result);
        if (!validation.isValid) {
            throw new Error(`Invalid test result: ${validation.errors.join(', ')}`);
        }

        return result;
    }

    private logmarToSnellen(logmar: number): string {
        // Convert LogMAR to Snellen notation
        const snellenDenominator = Math.round(20 * Math.pow(10, logmar));

        if (snellenDenominator <= 20) {
            return `20/${snellenDenominator}`;
        } else if (snellenDenominator <= 200) {
            return `20/${snellenDenominator}`;
        } else {
            return `20/${Math.min(snellenDenominator, 400)}`;
        }
    }

    // Get current test state for rendering
    getTestState(): VisualAcuityTest | null {
        return this.test;
    }

    // Generate visual acuity chart for canvas rendering
    generateAcuityChart(width: number, height: number): ImageData {
        if (!this.test) {
            throw new Error('Test not initialized');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // Draw current line
        const currentLine = this.getCurrentLine();
        if (currentLine) {
            currentLine.letters.forEach((letter, index) => {
                if (index <= this.test!.currentLetter) {
                    this.drawLetter(ctx, letter);
                }
            });
        }

        // Draw instructions
        ctx.fillStyle = '#000000';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Read the letters from left to right', width / 2, 50);

        if (currentLine) {
            ctx.fillText(`LogMAR ${currentLine.logmarSize}`, width / 2, height - 50);
        }

        return ctx.getImageData(0, 0, width, height);
    }

    private drawLetter(ctx: CanvasRenderingContext2D, letter: LogMARLetter): void {
        ctx.fillStyle = '#000000';
        ctx.font = `${letter.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Highlight current letter
        if (letter.presented && letter.correct === undefined) {
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            ctx.strokeRect(letter.x - letter.size / 2, letter.y - letter.size / 2, letter.size, letter.size);
        }

        ctx.fillText(letter.letter, letter.x, letter.y);
    }

    // Get acuity interpretation
    getAcuityInterpretation(logmar: number): {
        category: string;
        description: string;
        recommendation: string;
    } {
        if (logmar <= 0.0) {
            return {
                category: 'Excellent',
                description: '20/20 or better vision',
                recommendation: 'Maintain good eye health habits'
            };
        } else if (logmar <= 0.3) {
            return {
                category: 'Good',
                description: '20/20 to 20/40 vision',
                recommendation: 'Regular eye exams recommended'
            };
        } else if (logmar <= 0.5) {
            return {
                category: 'Mild Impairment',
                description: '20/40 to 20/63 vision',
                recommendation: 'Consider eye examination'
            };
        } else if (logmar <= 0.7) {
            return {
                category: 'Moderate Impairment',
                description: '20/63 to 20/100 vision',
                recommendation: 'Eye examination recommended'
            };
        } else {
            return {
                category: 'Significant Impairment',
                description: 'Worse than 20/100 vision',
                recommendation: 'Professional eye examination strongly recommended'
            };
        }
    }

    // Reset test
    reset(): void {
        this.test = null;
        this.startTime = 0;
    }
}