// Property-based tests for calibration system
import fc from 'fast-check';
import {
    getCalibrationData,
    saveCalibrationData,
    calculatePixelsPerMm,
    performCalibration,
    isCalibrationRequired,
    mmToPx,
    pxToMm,
    clearCalibration,
    validateCalibrationAccuracy,
    calculateVisualAngle,
    calculateSizeForVisualAngle,
    REFERENCE_SIZES
} from '../../lib/calibration';
import type { CalibrationData } from '../../lib/types';

describe('Calibration Properties', () => {
    beforeEach(() => {
        clearCalibration();
        localStorage.clear();
    });

    // Feature: vision-training-platform, Property 41: Calibration Data Persistence
    describe('Property 41: Calibration Data Persistence', () => {
        it('should persist calibration data in localStorage', () => {
            fc.assert(
                fc.property(
                    fc.float({ min: Math.fround(1), max: Math.fround(20) }),
                    fc.integer({ min: 1640995200000, max: 2000000000000 }),
                    fc.string({ minLength: 1, maxLength: 50 }),
                    (pixelsPerMm, calibratedAt, deviceInfo) => {
                        const calibration: CalibrationData = {
                            pixelsPerMm,
                            calibratedAt,
                            deviceInfo
                        };

                        // Save calibration
                        saveCalibrationData(calibration);

                        // Retrieve calibration
                        const retrieved = getCalibrationData();
                        expect(retrieved).not.toBeNull();
                        expect(retrieved!.pixelsPerMm).toBeCloseTo(pixelsPerMm, 2);
                        expect(retrieved!.calibratedAt).toBe(calibratedAt);
                        expect(retrieved!.deviceInfo).toBe(deviceInfo);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should return null when no calibration data exists', () => {
            clearCalibration();
            const calibration = getCalibrationData();
            expect(calibration).toBeNull();
        });
    });

    // Feature: vision-training-platform, Property 42: First-Time Calibration Prompt
    describe('Property 42: First-Time Calibration Prompt', () => {
        it('should require calibration when no data exists', () => {
            clearCalibration();
            expect(isCalibrationRequired()).toBe(true);
        });

        it('should not require calibration when valid recent data exists', () => {
            // Mock device info to be consistent
            const originalGetDeviceInfo = window.screen;
            Object.defineProperty(window, 'screen', {
                value: { width: 1920, height: 1080 },
                writable: true
            });
            Object.defineProperty(window, 'devicePixelRatio', {
                value: 1,
                writable: true
            });

            const calibration: CalibrationData = {
                pixelsPerMm: 4.0,
                calibratedAt: Date.now() - (5 * 24 * 60 * 60 * 1000), // 5 days ago
                deviceInfo: '1920x1080@1x'
            };

            saveCalibrationData(calibration);
            expect(isCalibrationRequired()).toBe(false);
        });

        it('should require calibration when data is too old', () => {
            const calibration: CalibrationData = {
                pixelsPerMm: 4.0,
                calibratedAt: Date.now() - (35 * 24 * 60 * 60 * 1000), // 35 days ago
                deviceInfo: 'test-device'
            };

            saveCalibrationData(calibration);
            expect(isCalibrationRequired()).toBe(true);
        });
    });

    describe('Pixels Per MM Calculation', () => {
        it('should calculate pixels per mm correctly for all reference types', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('creditCard', 'businessCard', 'coin25mm', 'ruler'),
                    fc.float({ min: Math.fround(2), max: Math.fround(15), noNaN: true }), // reasonable scale factors
                    (referenceType, scaleFactor) => {
                        fc.pre(!isNaN(scaleFactor) && isFinite(scaleFactor)); // Precondition to filter out NaN/Infinity

                        const reference = REFERENCE_SIZES[referenceType as keyof typeof REFERENCE_SIZES];
                        const widthPx = reference.width * scaleFactor;
                        const heightPx = reference.height * scaleFactor;

                        const pixelsPerMm = calculatePixelsPerMm(widthPx, heightPx, referenceType as keyof typeof REFERENCE_SIZES);

                        // Should be close to the scale factor
                        expect(pixelsPerMm).toBeCloseTo(scaleFactor, 1);
                        expect(pixelsPerMm).toBeGreaterThan(0);
                        expect(pixelsPerMm).toBeLessThan(20); // Reasonable upper bound
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should reject invalid reference dimensions', () => {
            expect(() => calculatePixelsPerMm(0, 100, 'creditCard')).toThrow();
            expect(() => calculatePixelsPerMm(100, 0, 'creditCard')).toThrow();
            expect(() => calculatePixelsPerMm(-100, 100, 'creditCard')).toThrow();
        });

        it('should reject unreasonable pixel per mm values', () => {
            // Too small reference (would result in very high px/mm)
            expect(() => calculatePixelsPerMm(2000, 2000, 'creditCard')).toThrow();

            // Too large reference (would result in very low px/mm)
            expect(() => calculatePixelsPerMm(5, 5, 'creditCard')).toThrow();
        });
    });

    describe('Unit Conversion Properties', () => {
        it('should convert mm to px and back correctly', () => {
            fc.assert(
                fc.property(
                    fc.float({ min: Math.fround(2), max: Math.fround(10), noNaN: true }),
                    fc.float({ min: Math.fround(1), max: Math.fround(100), noNaN: true }),
                    (pixelsPerMm, originalMm) => {
                        fc.pre(!isNaN(pixelsPerMm) && !isNaN(originalMm) && isFinite(pixelsPerMm) && isFinite(originalMm)); // Precondition

                        const calibration: CalibrationData = {
                            pixelsPerMm,
                            calibratedAt: Date.now(),
                            deviceInfo: 'test'
                        };

                        saveCalibrationData(calibration);

                        // Convert mm to px and back
                        const px = mmToPx(originalMm);
                        const convertedMm = pxToMm(px);

                        // Should be approximately equal (allowing for rounding)
                        expect(convertedMm).toBeCloseTo(originalMm, 0); // Reduced precision due to rounding
                        expect(px).toBeGreaterThan(0);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should throw error when no calibration data exists', () => {
            clearCalibration();

            expect(() => mmToPx(10)).toThrow();
            expect(() => pxToMm(100)).toThrow();
        });
    });

    describe('Visual Angle Calculations', () => {
        it('should calculate visual angles correctly', () => {
            fc.assert(
                fc.property(
                    fc.float({ min: Math.fround(1), max: Math.fround(100), noNaN: true }), // size in mm
                    fc.float({ min: Math.fround(100), max: Math.fround(1000), noNaN: true }), // distance in mm
                    (sizeMm, distanceMm) => {
                        fc.pre(!isNaN(sizeMm) && !isNaN(distanceMm) && isFinite(sizeMm) && isFinite(distanceMm)); // Precondition

                        const angle = calculateVisualAngle(sizeMm, distanceMm);

                        expect(angle).toBeGreaterThan(0);
                        expect(angle).toBeLessThan(180); // Should be less than 180 degrees
                        expect(isFinite(angle)).toBe(true);

                        // Larger objects at same distance should have larger angles
                        const largerAngle = calculateVisualAngle(sizeMm * 2, distanceMm);
                        expect(largerAngle).toBeGreaterThan(angle);

                        // Same object at greater distance should have smaller angle
                        const smallerAngle = calculateVisualAngle(sizeMm, distanceMm * 2);
                        expect(smallerAngle).toBeLessThan(angle);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should calculate size for visual angle correctly', () => {
            fc.assert(
                fc.property(
                    fc.float({ min: Math.fround(0.1), max: Math.fround(10), noNaN: true }), // angle in degrees
                    fc.float({ min: Math.fround(100), max: Math.fround(1000), noNaN: true }), // distance in mm
                    (angleDegrees, distanceMm) => {
                        fc.pre(!isNaN(angleDegrees) && !isNaN(distanceMm) && isFinite(angleDegrees) && isFinite(distanceMm)); // Precondition

                        const sizeMm = calculateSizeForVisualAngle(angleDegrees, distanceMm);

                        expect(sizeMm).toBeGreaterThan(0);
                        expect(isFinite(sizeMm)).toBe(true);

                        // Verify round trip: angle -> size -> angle
                        const calculatedAngle = calculateVisualAngle(sizeMm, distanceMm);
                        expect(calculatedAngle).toBeCloseTo(angleDegrees, 2);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should reject invalid parameters for visual angle calculations', () => {
            expect(() => calculateVisualAngle(10, 0)).toThrow();
            expect(() => calculateVisualAngle(10, -100)).toThrow();
            expect(() => calculateSizeForVisualAngle(0, 100)).toThrow();
            expect(() => calculateSizeForVisualAngle(-5, 100)).toThrow();
            expect(() => calculateSizeForVisualAngle(5, 0)).toThrow();
        });
    });

    describe('Calibration Validation', () => {
        it('should validate calibration accuracy correctly', () => {
            fc.assert(
                fc.property(
                    fc.float({ min: Math.fround(0.5), max: Math.fround(15) }),
                    fc.integer({ min: Date.now() - (60 * 24 * 60 * 60 * 1000), max: Date.now() }),
                    (pixelsPerMm, calibratedAt) => {
                        const calibration: CalibrationData = {
                            pixelsPerMm,
                            calibratedAt,
                            deviceInfo: 'test'
                        };

                        const validation = validateCalibrationAccuracy(calibration);

                        expect(validation).toHaveProperty('isAccurate');
                        expect(validation).toHaveProperty('warnings');
                        expect(Array.isArray(validation.warnings)).toBe(true);

                        // Very low or high values should be flagged as inaccurate
                        if (pixelsPerMm < 2 || pixelsPerMm > 10) {
                            expect(validation.isAccurate).toBe(false);
                            expect(validation.warnings.length).toBeGreaterThan(0);
                        }

                        // Old calibrations should have warnings
                        const daysSince = (Date.now() - calibratedAt) / (24 * 60 * 60 * 1000);
                        if (daysSince > 30) {
                            expect(validation.warnings.length).toBeGreaterThan(0);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Perform Calibration Integration', () => {
        it('should perform complete calibration workflow', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('creditCard', 'businessCard'),
                    fc.float({ min: Math.fround(2), max: Math.fround(15), noNaN: true }), // reasonable scale factors
                    (referenceType, scaleFactor) => {
                        fc.pre(!isNaN(scaleFactor) && isFinite(scaleFactor)); // Precondition

                        clearCalibration();

                        const reference = REFERENCE_SIZES[referenceType as keyof typeof REFERENCE_SIZES];
                        const widthPx = reference.width * scaleFactor;
                        const heightPx = reference.height * scaleFactor;

                        // Perform calibration
                        const calibration = performCalibration(widthPx, heightPx, referenceType as keyof typeof REFERENCE_SIZES);

                        // Verify calibration was saved
                        const saved = getCalibrationData();
                        expect(saved).not.toBeNull();
                        expect(saved!.pixelsPerMm).toBe(calibration.pixelsPerMm);

                        // Should no longer require calibration
                        expect(isCalibrationRequired()).toBe(false);

                        // Should be able to convert units
                        const testMm = 10;
                        const px = mmToPx(testMm);
                        const convertedMm = pxToMm(px);
                        expect(convertedMm).toBeCloseTo(testMm, 0); // Reduced precision due to rounding
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    describe('Edge Cases and Error Conditions', () => {
        it('should handle corrupted calibration data gracefully', () => {
            // Corrupt the calibration data
            localStorage.setItem('eyecare_calibration', 'invalid json');

            const calibration = getCalibrationData();
            expect(calibration).toBeNull();
        });

        it('should validate calibration data before saving', () => {
            const invalidCalibration = {
                pixelsPerMm: -1, // Invalid: negative
                calibratedAt: -1, // Invalid: negative
                deviceInfo: '' // Invalid: empty
            };

            expect(() => saveCalibrationData(invalidCalibration as any)).toThrow();
        });

        it('should clear calibration data completely', () => {
            const calibration: CalibrationData = {
                pixelsPerMm: 4.0,
                calibratedAt: Date.now(),
                deviceInfo: 'test'
            };

            saveCalibrationData(calibration);
            expect(getCalibrationData()).not.toBeNull();

            clearCalibration();
            expect(getCalibrationData()).toBeNull();
            expect(isCalibrationRequired()).toBe(true);
        });
    });
});