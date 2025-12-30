// Micro-perimetry Test Implementation
import type { TestResult, ValidationResult } from '../types';
import { validateTestResult } from '../validation';

export interface RetinalPoint {
    x: number; // degrees from fovea
    y: number; // degrees from fovea
    eccentricity: number; // distance from fovea
    sensitivity?: number; // threshold in dB
    tested: boolean;
    fixationStability?: number; // fixation deviation in degrees
}

export interface FixationData {
    x: number; // gaze position x
    y: number; // gaze position y
    timestamp: number;
    stable: boolean;
}

export interface MicroPerimetryTest {
    testPattern: 'macular-10' | 'macular-20' | 'custom';
    points: RetinalPoint[];
    currentPoint: number;
    fixationHistory: FixationData[];
    preferredRetinalLocus: { x: number; y: number } | null;
    fixationStability: 'stable' | 'relatively-unstable' | 'unstable';
    testComplete: boolean;
    startTime: number;
    eyeTracking: boolean;
}

export interface MacularFunction {
    centralSensitivity: number;
    averageSensitivity: number;
    fixationStability: number;
    preferredRetinalLocus: { x: number; y: number } | null;
    integrityIndex: number;
}

export class MicroPerimetryTestManager {
    private test: MicroPerimetryTest | null = null;
    private fixationCheckInterval: number = 100; // ms between fixation checks
    private lastFixationCheck: number = 0;

    // Test patterns for different macular areas
    private testPatterns = {
        'macular-10': this.generateMacular10Pattern(),
        'macular-20': this.generateMacular20Pattern(),
        'custom': this.generateCustomPattern()
    };

    initializeTest(
        testPattern: 'macular-10' | 'macular-20' | 'custom' = 'macular-10',
        eyeTracking: boolean = false
    ): void {
        const startTime = Date.now();

        const points = this.testPatterns[testPattern].map(point => ({
            ...point,
            tested: false
        }));

        this.test = {
            testPattern,
            points,
            currentPoint: 0,
            fixationHistory: [],
            preferredRetinalLocus: null,
            fixationStability: 'stable',
            testComplete: false,
            startTime,
            eyeTracking
        };
    }

    private generateMacular10Pattern(): RetinalPoint[] {
        const points: RetinalPoint[] = [];

        // Central 10-degree macular pattern (68 points)
        // Foveal point
        points.push({ x: 0, y: 0, eccentricity: 0, tested: false });

        // Concentric rings at 2, 4, 6, 8, 10 degrees
        const eccentricities = [2, 4, 6, 8, 10];
        const pointsPerRing = [8, 12, 16, 20, 24];

        for (let i = 0; i < eccentricities.length; i++) {
            const ecc = eccentricities[i];
            const numPoints = pointsPerRing[i];

            for (let j = 0; j < numPoints; j++) {
                const angle = (j * 360) / numPoints;
                const x = ecc * Math.cos((angle * Math.PI) / 180);
                const y = ecc * Math.sin((angle * Math.PI) / 180);

                points.push({
                    x: Math.round(x * 10) / 10,
                    y: Math.round(y * 10) / 10,
                    eccentricity: ecc,
                    tested: false
                });
            }
        }

        return points;
    }

    private generateMacular20Pattern(): RetinalPoint[] {
        const points: RetinalPoint[] = [];

        // Central 20-degree macular pattern (105 points)
        // Include 10-degree pattern plus additional peripheral points
        const macular10 = this.generateMacular10Pattern();
        points.push(...macular10);

        // Add additional rings at 12, 16, 20 degrees
        const additionalEccentricities = [12, 16, 20];
        const additionalPointsPerRing = [28, 32, 36];

        for (let i = 0; i < additionalEccentricities.length; i++) {
            const ecc = additionalEccentricities[i];
            const numPoints = additionalPointsPerRing[i];

            for (let j = 0; j < numPoints; j++) {
                const angle = (j * 360) / numPoints;
                const x = ecc * Math.cos((angle * Math.PI) / 180);
                const y = ecc * Math.sin((angle * Math.PI) / 180);

                points.push({
                    x: Math.round(x * 10) / 10,
                    y: Math.round(y * 10) / 10,
                    eccentricity: ecc,
                    tested: false
                });
            }
        }

        return points;
    }

    private generateCustomPattern(): RetinalPoint[] {
        // Custom pattern focusing on areas of interest
        const points: RetinalPoint[] = [];

        // Dense sampling in central 5 degrees
        for (let x = -5; x <= 5; x += 1) {
            for (let y = -5; y <= 5; y += 1) {
                const ecc = Math.sqrt(x * x + y * y);
                if (ecc <= 5) {
                    points.push({ x, y, eccentricity: ecc, tested: false });
                }
            }
        }

        return points;
    }

    // Record fixation position (simulated eye tracking)
    recordFixation(x: number, y: number): void {
        if (!this.test) return;

        const now = Date.now();
        if (now - this.lastFixationCheck < this.fixationCheckInterval) return;

        const fixationData: FixationData = {
            x,
            y,
            timestamp: now,
            stable: Math.sqrt(x * x + y * y) < 2 // Within 2 degrees of center
        };

        this.test.fixationHistory.push(fixationData);
        this.lastFixationCheck = now;

        // Update fixation stability classification
        this.updateFixationStability();
    }

    private updateFixationStability(): void {
        if (!this.test || this.test.fixationHistory.length < 10) return;

        const recentFixations = this.test.fixationHistory.slice(-20);
        const deviations = recentFixations.map(f => Math.sqrt(f.x * f.x + f.y * f.y));
        const avgDeviation = deviations.reduce((sum, dev) => sum + dev, 0) / deviations.length;

        if (avgDeviation < 1) {
            this.test.fixationStability = 'stable';
        } else if (avgDeviation < 2) {
            this.test.fixationStability = 'relatively-unstable';
        } else {
            this.test.fixationStability = 'unstable';
        }
    }

    // Present stimulus at current point
    presentStimulus(): { point: RetinalPoint; intensity: number } | null {
        if (!this.test || this.test.testComplete) return null;

        const currentPoint = this.test.points[this.test.currentPoint];
        if (!currentPoint || currentPoint.tested) {
            this.moveToNextPoint();
            return this.presentStimulus();
        }

        // Start with moderate intensity based on eccentricity
        const intensity = this.getInitialIntensity(currentPoint.eccentricity);

        return { point: currentPoint, intensity };
    }

    private getInitialIntensity(eccentricity: number): number {
        // Initial intensity based on expected normal values
        if (eccentricity === 0) return 25; // Fovea
        if (eccentricity <= 2) return 22;
        if (eccentricity <= 5) return 20;
        if (eccentricity <= 10) return 18;
        return 15; // Peripheral
    }

    // Record response using adaptive staircase
    recordResponse(seen: boolean, currentIntensity: number): boolean {
        if (!this.test) return false;

        const currentPoint = this.test.points[this.test.currentPoint];
        if (!currentPoint) return false;

        // Simple threshold estimation (in real implementation, use proper staircase)
        if (seen) {
            currentPoint.sensitivity = currentIntensity;
        } else {
            currentPoint.sensitivity = Math.max(0, currentIntensity - 5);
        }

        currentPoint.tested = true;
        this.moveToNextPoint();

        return seen;
    }

    private moveToNextPoint(): void {
        if (!this.test) return;

        this.test.currentPoint++;

        if (this.test.currentPoint >= this.test.points.length) {
            this.completeTest();
        }
    }

    private completeTest(): void {
        if (!this.test) return;

        this.test.testComplete = true;
        this.calculatePreferredRetinalLocus();
    }

    private calculatePreferredRetinalLocus(): void {
        if (!this.test) return;

        // Find the point with highest sensitivity (simplified PRL detection)
        const testedPoints = this.test.points.filter(p => p.tested && p.sensitivity !== undefined);

        if (testedPoints.length === 0) return;

        const maxSensitivity = Math.max(...testedPoints.map(p => p.sensitivity!));
        const prlCandidates = testedPoints.filter(p => p.sensitivity === maxSensitivity);

        if (prlCandidates.length > 0) {
            // Use the candidate closest to fovea
            const prl = prlCandidates.reduce((closest, current) =>
                current.eccentricity < closest.eccentricity ? current : closest
            );

            this.test.preferredRetinalLocus = { x: prl.x, y: prl.y };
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
        const macularFunction = this.calculateMacularFunction();
        const fixationAnalysis = this.analyzeFixationStability();

        const result: TestResult = {
            id: `micro_${Date.now()}`,
            testType: 'micro',
            timestamp: this.test.startTime,
            score: Math.round(macularFunction.integrityIndex),
            details: {
                testPattern: this.test.testPattern,
                duration,
                macularFunction,
                fixationAnalysis,
                preferredRetinalLocus: this.test.preferredRetinalLocus,
                pointData: this.test.points
                    .filter(p => p.tested)
                    .map(point => ({
                        x: point.x,
                        y: point.y,
                        eccentricity: point.eccentricity,
                        sensitivity: point.sensitivity,
                        normalDeviation: this.calculateNormalDeviation(point)
                    })),
                sensitivityMap: this.generateSensitivityMap(),
                interpretation: this.interpretMicroPerimetryResults(macularFunction, fixationAnalysis),
                recommendations: this.getMicroPerimetryRecommendations(macularFunction, fixationAnalysis)
            }
        };

        // Validate result
        const validation = validateTestResult(result);
        if (!validation.isValid) {
            throw new Error(`Invalid test result: ${validation.errors.join(', ')}`);
        }

        return result;
    }

    private calculateMacularFunction(): MacularFunction {
        if (!this.test) {
            return {
                centralSensitivity: 0,
                averageSensitivity: 0,
                fixationStability: 0,
                preferredRetinalLocus: null,
                integrityIndex: 0
            };
        }

        const testedPoints = this.test.points.filter(p => p.tested && p.sensitivity !== undefined);

        if (testedPoints.length === 0) {
            return {
                centralSensitivity: 0,
                averageSensitivity: 0,
                fixationStability: 0,
                preferredRetinalLocus: null,
                integrityIndex: 0
            };
        }

        // Central sensitivity (foveal or within 2 degrees)
        const centralPoints = testedPoints.filter(p => p.eccentricity <= 2);
        const centralSensitivity = centralPoints.length > 0
            ? Math.max(...centralPoints.map(p => p.sensitivity!))
            : 0;

        // Average sensitivity
        const averageSensitivity = testedPoints.reduce((sum, p) => sum + p.sensitivity!, 0) / testedPoints.length;

        // Fixation stability (based on fixation history)
        const fixationStability = this.calculateFixationStabilityScore();

        // Macular integrity index (0-100)
        const normalizedSensitivities = testedPoints.map(p => Math.min(p.sensitivity! / 30, 1));
        const integrityIndex = (normalizedSensitivities.reduce((sum, s) => sum + s, 0) / normalizedSensitivities.length) * 100;

        return {
            centralSensitivity: Math.round(centralSensitivity * 10) / 10,
            averageSensitivity: Math.round(averageSensitivity * 10) / 10,
            fixationStability: Math.round(fixationStability * 10) / 10,
            preferredRetinalLocus: this.test.preferredRetinalLocus,
            integrityIndex: Math.round(integrityIndex)
        };
    }

    private calculateFixationStabilityScore(): number {
        if (!this.test || this.test.fixationHistory.length === 0) return 0;

        const deviations = this.test.fixationHistory.map(f => Math.sqrt(f.x * f.x + f.y * f.y));
        const avgDeviation = deviations.reduce((sum, dev) => sum + dev, 0) / deviations.length;

        // Convert to 0-100 scale (lower deviation = higher score)
        return Math.max(0, 100 - avgDeviation * 20);
    }

    private analyzeFixationStability(): {
        classification: string;
        averageDeviation: number;
        stablePercentage: number;
        bivariateCEA: number;
    } {
        if (!this.test || this.test.fixationHistory.length === 0) {
            return {
                classification: 'insufficient-data',
                averageDeviation: 0,
                stablePercentage: 0,
                bivariateCEA: 0
            };
        }

        const fixations = this.test.fixationHistory;
        const deviations = fixations.map(f => Math.sqrt(f.x * f.x + f.y * f.y));
        const averageDeviation = deviations.reduce((sum, dev) => sum + dev, 0) / deviations.length;

        const stableFixations = fixations.filter(f => f.stable).length;
        const stablePercentage = (stableFixations / fixations.length) * 100;

        // Bivariate Contour Ellipse Area (BCEA) - simplified calculation
        const xValues = fixations.map(f => f.x);
        const yValues = fixations.map(f => f.y);
        const xStd = this.calculateStandardDeviation(xValues);
        const yStd = this.calculateStandardDeviation(yValues);
        const bivariateCEA = Math.PI * xStd * yStd * 2.28; // 68% confidence ellipse

        let classification = 'stable';
        if (averageDeviation > 2) classification = 'unstable';
        else if (averageDeviation > 1) classification = 'relatively-unstable';

        return {
            classification,
            averageDeviation: Math.round(averageDeviation * 100) / 100,
            stablePercentage: Math.round(stablePercentage),
            bivariateCEA: Math.round(bivariateCEA * 100) / 100
        };
    }

    private calculateStandardDeviation(values: number[]): number {
        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
        const variance = squaredDiffs.reduce((sum, sq) => sum + sq, 0) / squaredDiffs.length;
        return Math.sqrt(variance);
    }

    private calculateNormalDeviation(point: RetinalPoint): number {
        if (!point.sensitivity) return -30;

        // Expected normal sensitivity based on eccentricity
        const expectedSensitivity = this.getExpectedSensitivity(point.eccentricity);
        return point.sensitivity - expectedSensitivity;
    }

    private getExpectedSensitivity(eccentricity: number): number {
        // Normal sensitivity values based on eccentricity
        if (eccentricity === 0) return 30; // Fovea
        if (eccentricity <= 2) return 28;
        if (eccentricity <= 5) return 25;
        if (eccentricity <= 10) return 22;
        return 18; // Peripheral
    }

    private generateSensitivityMap(): Array<{ x: number; y: number; sensitivity: number }> {
        if (!this.test) return [];

        return this.test.points
            .filter(p => p.tested && p.sensitivity !== undefined)
            .map(p => ({
                x: p.x,
                y: p.y,
                sensitivity: p.sensitivity!
            }));
    }

    private interpretMicroPerimetryResults(
        macularFunction: MacularFunction,
        fixationAnalysis: { classification: string; averageDeviation: number }
    ): string {
        if (macularFunction.integrityIndex > 90 && fixationAnalysis.classification === 'stable') {
            return 'Normal macular function with stable fixation';
        }

        if (macularFunction.integrityIndex > 70 && fixationAnalysis.classification !== 'unstable') {
            return 'Good macular function with adequate fixation stability';
        }

        if (macularFunction.integrityIndex > 50) {
            return 'Moderate macular dysfunction detected';
        }

        return 'Significant macular impairment with reduced function';
    }

    private getMicroPerimetryRecommendations(
        macularFunction: MacularFunction,
        fixationAnalysis: { classification: string; averageDeviation: number }
    ): string[] {
        const recommendations: string[] = [];

        if (macularFunction.integrityIndex > 90) {
            recommendations.push('Normal macular function detected');
            recommendations.push('Continue routine monitoring');
        } else if (macularFunction.integrityIndex > 70) {
            recommendations.push('Mild macular changes detected');
            recommendations.push('Regular monitoring recommended');
            recommendations.push('Consider lifestyle modifications for macular health');
        } else {
            recommendations.push('Significant macular dysfunction detected');
            recommendations.push('Comprehensive retinal evaluation recommended');
            recommendations.push('Consider low vision rehabilitation services');
        }

        if (fixationAnalysis.classification === 'unstable') {
            recommendations.push('Unstable fixation detected');
            recommendations.push('Consider fixation training exercises');
            recommendations.push('Evaluate for preferred retinal locus development');
        }

        if (macularFunction.preferredRetinalLocus &&
            (macularFunction.preferredRetinalLocus.x !== 0 || macularFunction.preferredRetinalLocus.y !== 0)) {
            recommendations.push('Eccentric preferred retinal locus detected');
            recommendations.push('Consider eccentric viewing training');
        }

        return recommendations;
    }

    // Generate micro-perimetry display
    generateMicroPerimetryDisplay(width: number, height: number): ImageData {
        if (!this.test) {
            throw new Error('Test not initialized');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with dark background
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, 0, width, height);

        // Draw fixation target
        this.drawFixationTarget(ctx, width / 2, height / 2);

        // Draw instructions
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Maintain fixation on the cross', width / 2, 30);
        ctx.fillText('Press SPACE when you see a light', width / 2, 50);

        return ctx.getImageData(0, 0, width, height);
    }

    private drawFixationTarget(ctx: CanvasRenderingContext2D, x: number, y: number): void {
        // Draw cross with circle
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.beginPath();

        // Cross
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x + 10, y);
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x, y + 10);

        // Circle
        ctx.arc(x, y, 5, 0, 2 * Math.PI);

        ctx.stroke();
    }

    // Convert retinal coordinates to screen coordinates
    retinalToScreen(retinalX: number, retinalY: number, screenWidth: number, screenHeight: number): { x: number; y: number } {
        const centerX = screenWidth / 2;
        const centerY = screenHeight / 2;
        const scale = 10; // pixels per degree

        return {
            x: centerX + retinalX * scale,
            y: centerY - retinalY * scale // Invert Y axis
        };
    }

    // Get current test state
    getTestState(): MicroPerimetryTest | null {
        return this.test;
    }

    // Reset test
    reset(): void {
        this.test = null;
    }

    // Get micro-perimetry education information
    getMicroPerimetryInfo(): {
        description: string;
        applications: string[];
        advantages: string[];
    } {
        return {
            description: 'Micro-perimetry combines visual field testing with fundus imaging to precisely map retinal sensitivity and monitor fixation stability, providing detailed assessment of macular function.',
            applications: [
                'Macular degeneration monitoring and progression tracking',
                'Diabetic macular edema assessment and treatment response',
                'Central serous retinopathy evaluation',
                'Macular hole and epiretinal membrane assessment',
                'Low vision rehabilitation and preferred retinal locus training'
            ],
            advantages: [
                'Real-time fundus tracking compensates for eye movements',
                'Precise correlation between anatomy and function',
                'Quantitative fixation stability measurement',
                'Sensitive detection of early macular changes',
                'Objective monitoring of treatment outcomes'
            ]
        };
    }
}