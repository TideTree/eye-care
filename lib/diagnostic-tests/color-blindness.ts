// Color Blindness Test (Farnsworth D-15) Implementation
import type { TestResult, ValidationResult } from '../types';
import { validateTestResult } from '../validation';

export interface ColorCap {
    id: number;
    hue: number; // Hue value in degrees (0-360)
    rgb: { r: number; g: number; b: number };
    position: number; // Current position in arrangement (0-14)
    correctPosition: number; // Correct position in sequence
    isReference: boolean; // Whether this is a fixed reference cap
}

export interface ColorBlindnessTest {
    caps: ColorCap[];
    arrangement: number[]; // Current arrangement of cap IDs
    testComplete: boolean;
    startTime: number;
    confusionLines: Array<{
        type: 'protan' | 'deutan' | 'tritan';
        crossings: number;
    }>;
}

export class ColorBlindnessTestManager {
    private test: ColorBlindnessTest | null = null;

    // Farnsworth D-15 color specifications (approximate)
    private d15Colors = [
        { hue: 0, rgb: { r: 136, g: 45, b: 96 } },      // Reference cap (fixed)
        { hue: 24, rgb: { r: 184, g: 82, b: 64 } },
        { hue: 48, rgb: { r: 201, g: 125, b: 44 } },
        { hue: 72, rgb: { r: 181, g: 151, b: 49 } },
        { hue: 96, rgb: { r: 140, g: 162, b: 60 } },
        { hue: 120, rgb: { r: 93, g: 161, b: 76 } },
        { hue: 144, rgb: { r: 57, g: 153, b: 102 } },
        { hue: 168, rgb: { r: 43, g: 142, b: 135 } },
        { hue: 192, rgb: { r: 50, g: 125, b: 168 } },
        { hue: 216, rgb: { r: 68, g: 102, b: 186 } },
        { hue: 240, rgb: { r: 96, g: 78, b: 184 } },
        { hue: 264, rgb: { r: 129, g: 60, b: 168 } },
        { hue: 288, rgb: { r: 158, g: 49, b: 142 } },
        { hue: 312, rgb: { r: 174, g: 47, b: 108 } },
        { hue: 336, rgb: { r: 168, g: 50, b: 78 } }
    ];

    initializeTest(): void {
        const startTime = Date.now();

        // Create caps with shuffled arrangement (except reference cap)
        const caps: ColorCap[] = this.d15Colors.map((color, index) => ({
            id: index,
            hue: color.hue,
            rgb: color.rgb,
            position: index,
            correctPosition: index,
            isReference: index === 0 // First cap is reference
        }));

        // Shuffle non-reference caps
        const nonReferenceCaps = caps.slice(1);
        this.shuffleArray(nonReferenceCaps);

        // Update positions after shuffle
        nonReferenceCaps.forEach((cap, index) => {
            cap.position = index + 1;
        });

        // Create initial arrangement
        const arrangement = [0, ...nonReferenceCaps.map(cap => cap.id)];

        this.test = {
            caps,
            arrangement,
            testComplete: false,
            startTime,
            confusionLines: []
        };
    }

    private shuffleArray<T>(array: T[]): void {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // Move a cap to a new position
    moveCapToPosition(capId: number, newPosition: number): boolean {
        if (!this.test || this.test.testComplete) return false;
        if (capId === 0) return false; // Cannot move reference cap
        if (newPosition === 0) return false; // Cannot place in reference position

        const cap = this.test.caps.find(c => c.id === capId);
        if (!cap) return false;

        // Remove cap from current position
        const currentIndex = this.test.arrangement.indexOf(capId);
        if (currentIndex === -1) return false;

        this.test.arrangement.splice(currentIndex, 1);

        // Insert at new position
        this.test.arrangement.splice(newPosition, 0, capId);

        // Update position values
        this.test.arrangement.forEach((id, index) => {
            const capToUpdate = this.test!.caps.find(c => c.id === id);
            if (capToUpdate) {
                capToUpdate.position = index;
            }
        });

        return true;
    }

    // Complete the test and analyze results
    completeTest(): void {
        if (!this.test || this.test.testComplete) return;

        this.test.testComplete = true;
        this.analyzeColorVision();
    }

    private analyzeColorVision(): void {
        if (!this.test) return;

        // Calculate confusion lines crossings
        const protanCrossings = this.calculateConfusionLineCrossings('protan');
        const deutanCrossings = this.calculateConfusionLineCrossings('deutan');
        const tritanCrossings = this.calculateConfusionLineCrossings('tritan');

        this.test.confusionLines = [
            { type: 'protan', crossings: protanCrossings },
            { type: 'deutan', crossings: deutanCrossings },
            { type: 'tritan', crossings: tritanCrossings }
        ];
    }

    private calculateConfusionLineCrossings(type: 'protan' | 'deutan' | 'tritan'): number {
        if (!this.test) return 0;

        let crossings = 0;
        const arrangement = this.test.arrangement;

        // Define confusion line pairs for each type of color blindness
        const confusionPairs = this.getConfusionPairs(type);

        // Check each adjacent pair in the arrangement
        for (let i = 0; i < arrangement.length - 1; i++) {
            const currentCap = arrangement[i];
            const nextCap = arrangement[i + 1];

            // Check if this transition crosses a confusion line
            if (this.isConfusionLineCrossing(currentCap, nextCap, confusionPairs)) {
                crossings++;
            }
        }

        return crossings;
    }

    private getConfusionPairs(type: 'protan' | 'deutan' | 'tritan'): number[][] {
        // Simplified confusion line definitions
        // In a real implementation, these would be more precise
        switch (type) {
            case 'protan':
                return [[1, 8], [2, 9], [3, 10], [4, 11], [5, 12], [6, 13], [7, 14]];
            case 'deutan':
                return [[1, 9], [2, 10], [3, 11], [4, 12], [5, 13], [6, 14], [7, 8]];
            case 'tritan':
                return [[1, 5], [2, 6], [3, 7], [4, 8], [9, 13], [10, 14], [11, 12]];
            default:
                return [];
        }
    }

    private isConfusionLineCrossing(cap1: number, cap2: number, confusionPairs: number[][]): boolean {
        return confusionPairs.some(pair =>
            (pair[0] === cap1 && pair[1] === cap2) ||
            (pair[0] === cap2 && pair[1] === cap1)
        );
    }

    getTestResult(): TestResult {
        if (!this.test || !this.test.testComplete) {
            throw new Error('Test not complete');
        }

        const duration = (Date.now() - this.test.startTime) / 1000;

        // Calculate error score (lower is better)
        const errorScore = this.calculateErrorScore();
        const normalizedScore = Math.max(0, 100 - errorScore * 10); // Convert to 0-100 scale

        // Determine color vision classification
        const classification = this.classifyColorVision();

        const result: TestResult = {
            id: `color_${Date.now()}`,
            testType: 'color',
            timestamp: this.test.startTime,
            score: Math.round(normalizedScore),
            details: {
                errorScore,
                classification: classification.type,
                severity: classification.severity,
                duration,
                confusionLines: this.test.confusionLines,
                arrangement: [...this.test.arrangement],
                correctArrangement: this.test.caps.map(cap => cap.id),
                totalErrors: this.calculateTotalErrors(),
                recommendations: this.getRecommendations(classification)
            }
        };

        // Validate result
        const validation = validateTestResult(result);
        if (!validation.isValid) {
            throw new Error(`Invalid test result: ${validation.errors.join(', ')}`);
        }

        return result;
    }

    private calculateErrorScore(): number {
        if (!this.test) return 0;

        let totalError = 0;
        const arrangement = this.test.arrangement;

        for (let i = 1; i < arrangement.length; i++) { // Skip reference cap
            const capId = arrangement[i];
            const correctPosition = capId; // In D-15, correct position equals cap ID
            const actualPosition = i;

            totalError += Math.abs(actualPosition - correctPosition);
        }

        return totalError;
    }

    private calculateTotalErrors(): number {
        if (!this.test) return 0;

        let errors = 0;
        const arrangement = this.test.arrangement;

        for (let i = 1; i < arrangement.length; i++) {
            if (arrangement[i] !== i) {
                errors++;
            }
        }

        return errors;
    }

    private classifyColorVision(): { type: string; severity: string } {
        if (!this.test) return { type: 'normal', severity: 'none' };

        const protanCrossings = this.test.confusionLines.find(cl => cl.type === 'protan')?.crossings || 0;
        const deutanCrossings = this.test.confusionLines.find(cl => cl.type === 'deutan')?.crossings || 0;
        const tritanCrossings = this.test.confusionLines.find(cl => cl.type === 'tritan')?.crossings || 0;

        const totalErrors = this.calculateTotalErrors();

        // Normal color vision
        if (totalErrors <= 2) {
            return { type: 'normal', severity: 'none' };
        }

        // Determine type based on confusion line crossings
        let dominantType = 'normal';
        let maxCrossings = 0;

        if (protanCrossings > maxCrossings) {
            maxCrossings = protanCrossings;
            dominantType = 'protan';
        }
        if (deutanCrossings > maxCrossings) {
            maxCrossings = deutanCrossings;
            dominantType = 'deutan';
        }
        if (tritanCrossings > maxCrossings) {
            maxCrossings = tritanCrossings;
            dominantType = 'tritan';
        }

        // Determine severity
        let severity = 'mild';
        if (totalErrors > 8) {
            severity = 'severe';
        } else if (totalErrors > 5) {
            severity = 'moderate';
        }

        return { type: dominantType, severity };
    }

    private getRecommendations(classification: { type: string; severity: string }): string[] {
        const recommendations: string[] = [];

        if (classification.type === 'normal') {
            recommendations.push('Your color vision appears normal.');
            recommendations.push('Continue regular eye health maintenance.');
        } else {
            recommendations.push(`${classification.type} color vision deficiency detected.`);
            recommendations.push('Consider consulting an eye care professional for comprehensive evaluation.');

            if (classification.severity === 'severe') {
                recommendations.push('Significant color discrimination difficulties may affect daily activities.');
                recommendations.push('Consider color vision aids or adaptive strategies.');
            } else if (classification.severity === 'moderate') {
                recommendations.push('Moderate color discrimination difficulties in certain situations.');
                recommendations.push('Be aware of potential challenges in color-critical tasks.');
            } else {
                recommendations.push('Mild color discrimination differences that may not significantly impact daily life.');
            }
        }

        return recommendations;
    }

    // Get current test state for rendering
    getTestState(): ColorBlindnessTest | null {
        return this.test;
    }

    // Generate color blindness test display for canvas rendering
    generateColorTestDisplay(width: number, height: number): ImageData {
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
        ctx.fillText('Arrange the colored caps in order of hue', width / 2, 30);
        ctx.fillText('Drag caps to rearrange them', width / 2, 50);

        // Draw caps in current arrangement
        const capSize = 40;
        const spacing = 50;
        const startX = (width - (this.test.caps.length * spacing)) / 2;
        const y = height / 2;

        this.test.arrangement.forEach((capId, index) => {
            const cap = this.test.caps.find(c => c.id === capId);
            if (cap) {
                const x = startX + index * spacing;
                this.drawColorCap(ctx, cap, x, y, capSize);
            }
        });

        // Draw reference indicator
        ctx.fillStyle = '#000000';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('REF', startX, y + capSize + 20);

        return ctx.getImageData(0, 0, width, height);
    }

    private drawColorCap(
        ctx: CanvasRenderingContext2D,
        cap: ColorCap,
        x: number,
        y: number,
        size: number
    ): void {
        // Draw cap circle
        ctx.fillStyle = `rgb(${cap.rgb.r}, ${cap.rgb.g}, ${cap.rgb.b})`;
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, 2 * Math.PI);
        ctx.fill();

        // Draw border
        ctx.strokeStyle = cap.isReference ? '#ff0000' : '#000000';
        ctx.lineWidth = cap.isReference ? 3 : 1;
        ctx.stroke();

        // Draw cap number
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cap.id.toString(), x, y);
    }

    // Check if a point is within a cap
    getCapAtPosition(x: number, y: number): ColorCap | null {
        if (!this.test) return null;

        const capSize = 40;
        const spacing = 50;
        const startX = (800 - (this.test.caps.length * spacing)) / 2; // Assuming 800px width
        const capY = 300; // Assuming 300px center

        for (let i = 0; i < this.test.arrangement.length; i++) {
            const capX = startX + i * spacing;
            const distance = Math.sqrt((x - capX) ** 2 + (y - capY) ** 2);

            if (distance <= capSize / 2) {
                const capId = this.test.arrangement[i];
                return this.test.caps.find(c => c.id === capId) || null;
            }
        }

        return null;
    }

    // Reset test
    reset(): void {
        this.test = null;
    }

    // Get color vision education information
    getColorVisionInfo(): {
        types: Array<{
            name: string;
            description: string;
            prevalence: string;
            characteristics: string[];
        }>;
    } {
        return {
            types: [
                {
                    name: 'Protanopia/Protanomaly',
                    description: 'Reduced sensitivity to red light',
                    prevalence: '~1% of males, <0.1% of females',
                    characteristics: [
                        'Difficulty distinguishing red from green',
                        'Red appears darker',
                        'May confuse red with brown or green'
                    ]
                },
                {
                    name: 'Deuteranopia/Deuteranomaly',
                    description: 'Reduced sensitivity to green light',
                    prevalence: '~5% of males, ~0.4% of females',
                    characteristics: [
                        'Most common form of color blindness',
                        'Difficulty distinguishing red from green',
                        'Green appears more red'
                    ]
                },
                {
                    name: 'Tritanopia/Tritanomaly',
                    description: 'Reduced sensitivity to blue light',
                    prevalence: '<0.1% of population',
                    characteristics: [
                        'Rare form affecting both sexes equally',
                        'Difficulty distinguishing blue from green',
                        'Yellow may appear pink or red'
                    ]
                }
            ]
        };
    }
}