// Visual Field Test Implementation
import type { TestResult, ValidationResult } from '../types';
import { validateTestResult } from '../validation';

export interface FieldPoint {
    x: number; // degrees from center
    y: number; // degrees from center
    eccentricity: number; // distance from center in degrees
    threshold?: number; // threshold in dB
    tested: boolean;
    responses: number[]; // stimulus intensities presented
    seen: boolean[]; // whether stimulus was detected at each intensity
}

export interface VisualFieldTest {
    testPattern: 'central-24' | 'central-30' | 'peripheral';
    points: FieldPoint[];
    currentPoint: number;
    currentIntensity: number;
    fixationTarget: { x: number; y: number };
    testEye: 'left' | 'right';
    testComplete: boolean;
    startTime: number;
    fixationLosses: number;
    falsePositives: number;
    falseNegatives: number;
}

export interface FieldDefect {
    type: 'scotoma' | 'depression' | 'constriction';
    severity: 'mild' | 'moderate' | 'severe';
    location: string;
    points: FieldPoint[];
}

export class VisualFieldTestManager {
    private test: VisualFieldTest | null = null;

    // Standard test patterns
    private testPatterns = {
        'central-24': this.generateCentral24Pattern(),
        'central-30': this.generateCentral30Pattern(),
        'peripheral': this.generatePeripheralPattern()
    };

    // Stimulus intensities in dB (0 = brightest, 40 = dimmest visible)
    private intensityLevels = [0, 5, 10, 15, 20, 25, 30, 35, 40];

    initializeTest(
        testPattern: 'central-24' | 'central-30' | 'peripheral' = 'central-24',
        testEye: 'left' | 'right' = 'right'
    ): void {
        const startTime = Date.now();

        const points = this.testPatterns[testPattern].map(point => ({
            ...point,
            tested: false,
            responses: [],
            seen: []
        }));

        this.test = {
            testPattern,
            points,
            currentPoint: 0,
            currentIntensity: 20, // Start with moderate intensity
            fixationTarget: { x: 0, y: 0 },
            testEye,
            testComplete: false,
            startTime,
            fixationLosses: 0,
            falsePositives: 0,
            falseNegatives: 0
        };
    }

    private generateCentral24Pattern(): FieldPoint[] {
        const points: FieldPoint[] = [];

        // Central 24-2 pattern (54 points)
        const eccentricities = [6, 12, 18, 24];
        const meridians = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

        // Add central point
        points.push({ x: 0, y: 0, eccentricity: 0, tested: false, responses: [], seen: [] });

        // Add points at each eccentricity
        for (const ecc of eccentricities) {
            for (const meridian of meridians) {
                const x = ecc * Math.cos((meridian * Math.PI) / 180);
                const y = ecc * Math.sin((meridian * Math.PI) / 180);

                // Skip points outside central 24 degrees
                if (Math.abs(x) <= 24 && Math.abs(y) <= 24) {
                    points.push({
                        x: Math.round(x),
                        y: Math.round(y),
                        eccentricity: ecc,
                        tested: false,
                        responses: [],
                        seen: []
                    });
                }
            }
        }

        return points;
    }

    private generateCentral30Pattern(): FieldPoint[] {
        const points: FieldPoint[] = [];

        // Central 30-2 pattern (76 points)
        const eccentricities = [6, 12, 18, 24, 30];
        const meridians = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

        // Add central point
        points.push({ x: 0, y: 0, eccentricity: 0, tested: false, responses: [], seen: [] });

        // Add points at each eccentricity
        for (const ecc of eccentricities) {
            for (const meridian of meridians) {
                const x = ecc * Math.cos((meridian * Math.PI) / 180);
                const y = ecc * Math.sin((meridian * Math.PI) / 180);

                // Skip points outside central 30 degrees
                if (Math.abs(x) <= 30 && Math.abs(y) <= 30) {
                    points.push({
                        x: Math.round(x),
                        y: Math.round(y),
                        eccentricity: ecc,
                        tested: false,
                        responses: [],
                        seen: []
                    });
                }
            }
        }

        return points;
    }

    private generatePeripheralPattern(): FieldPoint[] {
        const points: FieldPoint[] = [];

        // Peripheral pattern (points from 30-60 degrees)
        const eccentricities = [30, 40, 50, 60];
        const meridians = [0, 45, 90, 135, 180, 225, 270, 315];

        for (const ecc of eccentricities) {
            for (const meridian of meridians) {
                const x = ecc * Math.cos((meridian * Math.PI) / 180);
                const y = ecc * Math.sin((meridian * Math.PI) / 180);

                points.push({
                    x: Math.round(x),
                    y: Math.round(y),
                    eccentricity: ecc,
                    tested: false,
                    responses: [],
                    seen: []
                });
            }
        }

        return points;
    }

    // Present stimulus at current point
    presentStimulus(): { point: FieldPoint; intensity: number } | null {
        if (!this.test || this.test.testComplete) return null;

        const currentPoint = this.test.points[this.test.currentPoint];
        if (!currentPoint || currentPoint.tested) {
            this.moveToNextPoint();
            return this.presentStimulus();
        }

        return {
            point: currentPoint,
            intensity: this.test.currentIntensity
        };
    }

    // Record response to stimulus
    recordResponse(seen: boolean, reactionTime?: number): boolean {
        if (!this.test) return false;

        const currentPoint = this.test.points[this.test.currentPoint];
        if (!currentPoint) return false;

        // Record response
        currentPoint.responses.push(this.test.currentIntensity);
        currentPoint.seen.push(seen);

        // Determine next intensity using staircase procedure
        if (seen) {
            // Stimulus seen - try dimmer stimulus
            this.test.currentIntensity = Math.min(this.test.currentIntensity + 4, 40);
        } else {
            // Stimulus not seen - try brighter stimulus
            this.test.currentIntensity = Math.max(this.test.currentIntensity - 4, 0);
        }

        // Check if point testing is complete
        if (this.isPointComplete(currentPoint)) {
            this.completePoint(currentPoint);
            this.moveToNextPoint();
        }

        return seen;
    }

    private isPointComplete(point: FieldPoint): boolean {
        // Complete after 4-6 presentations or when threshold is stable
        if (point.responses.length >= 6) return true;

        if (point.responses.length >= 4) {
            // Check for threshold stability
            const recentResponses = point.seen.slice(-3);
            const allSeen = recentResponses.every(r => r);
            const noneSeen = recentResponses.every(r => !r);

            return allSeen || noneSeen;
        }

        return false;
    }

    private completePoint(point: FieldPoint): void {
        // Calculate threshold using simple method
        let threshold = 40; // Default to maximum if never seen

        for (let i = 0; i < point.responses.length; i++) {
            if (point.seen[i]) {
                threshold = Math.min(threshold, point.responses[i]);
            }
        }

        point.threshold = threshold;
        point.tested = true;
    }

    private moveToNextPoint(): void {
        if (!this.test) return;

        // Find next untested point
        do {
            this.test.currentPoint++;
        } while (
            this.test.currentPoint < this.test.points.length &&
            this.test.points[this.test.currentPoint].tested
        );

        // Reset intensity for new point
        this.test.currentIntensity = 20;

        // Check if test is complete
        if (this.test.currentPoint >= this.test.points.length) {
            this.test.testComplete = true;
        }
    }

    // Present fixation check (catch trial)
    presentFixationCheck(): boolean {
        if (!this.test) return false;

        // Present stimulus at fixation point (should not be seen if fixating properly)
        // This is a simplified implementation
        return Math.random() > 0.9; // 10% chance of fixation loss
    }

    recordFixationResponse(seen: boolean): void {
        if (!this.test) return;

        if (seen) {
            this.test.fixationLosses++;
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

        // Calculate field statistics
        const fieldStats = this.calculateFieldStatistics();
        const defects = this.detectFieldDefects();
        const reliability = this.calculateReliability();

        const result: TestResult = {
            id: `field_${Date.now()}`,
            testType: 'field',
            timestamp: this.test.startTime,
            score: Math.round(fieldStats.meanDeviation + 30), // Convert MD to 0-100 scale
            details: {
                testPattern: this.test.testPattern,
                testEye: this.test.testEye,
                duration,
                meanDeviation: fieldStats.meanDeviation,
                patternStandardDeviation: fieldStats.patternStandardDeviation,
                visualFieldIndex: fieldStats.visualFieldIndex,
                defects,
                reliability: {
                    fixationLosses: this.test.fixationLosses,
                    falsePositives: this.test.falsePositives,
                    falseNegatives: this.test.falseNegatives,
                    reliable: reliability.reliable,
                    warnings: reliability.warnings
                },
                pointData: this.test.points.map(point => ({
                    x: point.x,
                    y: point.y,
                    eccentricity: point.eccentricity,
                    threshold: point.threshold,
                    deviation: this.calculatePointDeviation(point)
                })),
                interpretation: this.interpretFieldResults(fieldStats, defects),
                recommendations: this.getFieldRecommendations(fieldStats, defects)
            }
        };

        // Validate result
        const validation = validateTestResult(result);
        if (!validation.isValid) {
            throw new Error(`Invalid test result: ${validation.errors.join(', ')}`);
        }

        return result;
    }

    private calculateFieldStatistics(): {
        meanDeviation: number;
        patternStandardDeviation: number;
        visualFieldIndex: number;
    } {
        if (!this.test) return { meanDeviation: 0, patternStandardDeviation: 0, visualFieldIndex: 0 };

        const testedPoints = this.test.points.filter(p => p.tested && p.threshold !== undefined);
        if (testedPoints.length === 0) {
            return { meanDeviation: -30, patternStandardDeviation: 0, visualFieldIndex: 0 };
        }

        // Calculate mean deviation (MD)
        const deviations = testedPoints.map(point => this.calculatePointDeviation(point));
        const meanDeviation = deviations.reduce((sum, dev) => sum + dev, 0) / deviations.length;

        // Calculate pattern standard deviation (PSD)
        const meanOfDeviations = meanDeviation;
        const squaredDifferences = deviations.map(dev => Math.pow(dev - meanOfDeviations, 2));
        const patternStandardDeviation = Math.sqrt(
            squaredDifferences.reduce((sum, sq) => sum + sq, 0) / squaredDifferences.length
        );

        // Calculate Visual Field Index (VFI) - simplified
        const normalPoints = deviations.filter(dev => dev >= -5).length;
        const visualFieldIndex = (normalPoints / deviations.length) * 100;

        return {
            meanDeviation: Math.round(meanDeviation * 10) / 10,
            patternStandardDeviation: Math.round(patternStandardDeviation * 10) / 10,
            visualFieldIndex: Math.round(visualFieldIndex)
        };
    }

    private calculatePointDeviation(point: FieldPoint): number {
        if (!point.threshold) return -30;

        // Calculate deviation from age-adjusted normal values
        // This is a simplified calculation - real implementation would use normative database
        const expectedThreshold = this.getExpectedThreshold(point.eccentricity);
        return point.threshold - expectedThreshold;
    }

    private getExpectedThreshold(eccentricity: number): number {
        // Simplified normal threshold values based on eccentricity
        if (eccentricity === 0) return 32; // Fovea
        if (eccentricity <= 6) return 30;
        if (eccentricity <= 12) return 28;
        if (eccentricity <= 18) return 25;
        if (eccentricity <= 24) return 22;
        return 18; // Peripheral
    }

    private detectFieldDefects(): FieldDefect[] {
        if (!this.test) return [];

        const defects: FieldDefect[] = [];
        const testedPoints = this.test.points.filter(p => p.tested);

        // Detect scotomas (clusters of depressed points)
        const depressedPoints = testedPoints.filter(p => this.calculatePointDeviation(p) < -10);

        if (depressedPoints.length >= 3) {
            // Group nearby depressed points
            const clusters = this.clusterPoints(depressedPoints, 6); // 6 degree clustering

            for (const cluster of clusters) {
                if (cluster.length >= 3) {
                    const avgDeviation = cluster.reduce((sum, p) => sum + this.calculatePointDeviation(p), 0) / cluster.length;

                    let severity: 'mild' | 'moderate' | 'severe' = 'mild';
                    if (avgDeviation < -20) severity = 'severe';
                    else if (avgDeviation < -15) severity = 'moderate';

                    defects.push({
                        type: 'scotoma',
                        severity,
                        location: this.describeLocation(cluster),
                        points: cluster
                    });
                }
            }
        }

        // Detect general depression
        const avgDeviation = testedPoints.reduce((sum, p) => sum + this.calculatePointDeviation(p), 0) / testedPoints.length;
        if (avgDeviation < -5) {
            defects.push({
                type: 'depression',
                severity: avgDeviation < -15 ? 'severe' : avgDeviation < -10 ? 'moderate' : 'mild',
                location: 'generalized',
                points: testedPoints.filter(p => this.calculatePointDeviation(p) < -5)
            });
        }

        return defects;
    }

    private clusterPoints(points: FieldPoint[], maxDistance: number): FieldPoint[][] {
        const clusters: FieldPoint[][] = [];
        const used = new Set<FieldPoint>();

        for (const point of points) {
            if (used.has(point)) continue;

            const cluster = [point];
            used.add(point);

            // Find nearby points
            for (const otherPoint of points) {
                if (used.has(otherPoint)) continue;

                const distance = Math.sqrt(
                    Math.pow(point.x - otherPoint.x, 2) + Math.pow(point.y - otherPoint.y, 2)
                );

                if (distance <= maxDistance) {
                    cluster.push(otherPoint);
                    used.add(otherPoint);
                }
            }

            if (cluster.length >= 2) {
                clusters.push(cluster);
            }
        }

        return clusters;
    }

    private describeLocation(points: FieldPoint[]): string {
        const avgX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const avgY = points.reduce((sum, p) => sum + p.y, 0) / points.length;

        let location = '';

        // Vertical position
        if (avgY > 10) location += 'superior ';
        else if (avgY < -10) location += 'inferior ';
        else location += 'central ';

        // Horizontal position
        if (avgX > 10) location += 'temporal';
        else if (avgX < -10) location += 'nasal';
        else location += 'central';

        return location.trim();
    }

    private calculateReliability(): { reliable: boolean; warnings: string[] } {
        if (!this.test) return { reliable: false, warnings: ['Test not completed'] };

        const warnings: string[] = [];
        let reliable = true;

        // Check fixation losses
        const totalFixationChecks = Math.max(1, Math.floor(this.test.points.length / 10));
        const fixationLossRate = this.test.fixationLosses / totalFixationChecks;

        if (fixationLossRate > 0.2) {
            warnings.push('High fixation losses detected');
            reliable = false;
        }

        // Check false positives
        if (this.test.falsePositives > 3) {
            warnings.push('High false positive rate');
            reliable = false;
        }

        // Check false negatives
        if (this.test.falseNegatives > 3) {
            warnings.push('High false negative rate');
            reliable = false;
        }

        return { reliable, warnings };
    }

    private interpretFieldResults(
        stats: { meanDeviation: number; patternStandardDeviation: number; visualFieldIndex: number },
        defects: FieldDefect[]
    ): string {
        if (stats.meanDeviation > -2 && stats.patternStandardDeviation < 3 && defects.length === 0) {
            return 'Normal visual field with no significant defects detected';
        }

        if (stats.meanDeviation > -6 && defects.length <= 1) {
            return 'Mild visual field changes that may be within normal variation';
        }

        if (stats.meanDeviation > -12 || defects.some(d => d.severity === 'moderate')) {
            return 'Moderate visual field defects detected requiring monitoring';
        }

        return 'Significant visual field defects detected requiring immediate attention';
    }

    private getFieldRecommendations(
        stats: { meanDeviation: number; patternStandardDeviation: number; visualFieldIndex: number },
        defects: FieldDefect[]
    ): string[] {
        const recommendations: string[] = [];

        if (defects.length === 0 && stats.meanDeviation > -2) {
            recommendations.push('Normal visual field - continue routine eye care');
            recommendations.push('Repeat testing in 1-2 years or as recommended');
        } else if (defects.length > 0 || stats.meanDeviation < -6) {
            recommendations.push('Abnormal visual field detected');
            recommendations.push('Comprehensive eye examination recommended');
            recommendations.push('Consider glaucoma evaluation if not already diagnosed');

            if (defects.some(d => d.severity === 'severe')) {
                recommendations.push('Urgent ophthalmologic consultation recommended');
            }

            recommendations.push('Repeat visual field testing in 3-6 months to monitor progression');
        }

        return recommendations;
    }

    // Generate visual field display
    generateFieldDisplay(width: number, height: number): ImageData {
        if (!this.test) {
            throw new Error('Test not initialized');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with black background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);

        // Draw fixation target
        this.drawFixationTarget(ctx, width / 2, height / 2);

        // Draw instructions
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Keep looking at the center cross', width / 2, 30);
        ctx.fillText('Press SPACE when you see a light', width / 2, 50);

        return ctx.getImageData(0, 0, width, height);
    }

    private drawFixationTarget(ctx: CanvasRenderingContext2D, x: number, y: number): void {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();

        // Draw cross
        ctx.moveTo(x - 15, y);
        ctx.lineTo(x + 15, y);
        ctx.moveTo(x, y - 15);
        ctx.lineTo(x, y + 15);

        ctx.stroke();
    }

    // Convert field coordinates to screen coordinates
    fieldToScreen(fieldX: number, fieldY: number, screenWidth: number, screenHeight: number): { x: number; y: number } {
        const centerX = screenWidth / 2;
        const centerY = screenHeight / 2;
        const scale = 5; // pixels per degree

        return {
            x: centerX + fieldX * scale,
            y: centerY - fieldY * scale // Invert Y axis
        };
    }

    // Get current test state
    getTestState(): VisualFieldTest | null {
        return this.test;
    }

    // Reset test
    reset(): void {
        this.test = null;
    }

    // Get visual field education information
    getFieldInfo(): {
        description: string;
        importance: string[];
        conditions: string[];
    } {
        return {
            description: 'Visual field testing maps your complete area of vision, detecting blind spots and areas of reduced sensitivity that may indicate eye disease or neurological conditions.',
            importance: [
                'Early detection of glaucoma before vision loss is noticeable',
                'Monitoring progression of eye diseases',
                'Detecting neurological conditions affecting vision',
                'Assessing fitness for driving and other activities'
            ],
            conditions: [
                'Glaucoma - progressive peripheral vision loss',
                'Stroke - sudden vision loss in specific areas',
                'Brain tumors - vision loss patterns indicate location',
                'Retinal diseases - central or peripheral defects',
                'Optic nerve disorders - characteristic patterns'
            ]
        };
    }
}