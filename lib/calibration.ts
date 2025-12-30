// Display Calibration System for EyeCare Pro
import type { CalibrationData, ValidationResult } from './types';
import { validateCalibrationData } from './validation';

// Storage key
const CALIBRATION_KEY = 'eyecare_calibration';

// Standard reference sizes (in millimeters)
export const REFERENCE_SIZES = {
    creditCard: {
        width: 85.6,
        height: 53.98,
        name: 'Credit Card',
        nameZh: '信用卡'
    },
    businessCard: {
        width: 89,
        height: 51,
        name: 'Business Card',
        nameZh: '名片'
    },
    coin25mm: {
        width: 25,
        height: 25,
        name: '25mm Coin',
        nameZh: '25毫米硬币'
    },
    ruler: {
        width: 10, // 1cm segment
        height: 10,
        name: '1cm Ruler Segment',
        nameZh: '1厘米尺子刻度'
    }
};

// Get current calibration data
export function getCalibrationData(): CalibrationData | null {
    try {
        const calibrationData = localStorage.getItem(CALIBRATION_KEY);
        if (!calibrationData) {
            return null;
        }

        const calibration = JSON.parse(calibrationData);

        // Validate calibration data
        const validation = validateCalibrationData(calibration);
        if (!validation.isValid) {
            console.warn('Invalid calibration data found, removing');
            localStorage.removeItem(CALIBRATION_KEY);
            return null;
        }

        return calibration;
    } catch (error) {
        console.error('Error loading calibration data:', error);
        return null;
    }
}

// Save calibration data
export function saveCalibrationData(calibration: CalibrationData): void {
    // Validate calibration data
    const validation = validateCalibrationData(calibration);
    if (!validation.isValid) {
        throw new Error(`Invalid calibration data: ${validation.errors.join(', ')}`);
    }

    try {
        localStorage.setItem(CALIBRATION_KEY, JSON.stringify(calibration));
    } catch (error) {
        console.error('Error saving calibration data:', error);
        throw new Error('Failed to save calibration data');
    }
}

// Calculate pixels per millimeter from reference object
export function calculatePixelsPerMm(
    referenceWidthPx: number,
    referenceHeightPx: number,
    referenceType: keyof typeof REFERENCE_SIZES
): number {
    if (referenceWidthPx <= 0 || referenceHeightPx <= 0) {
        throw new Error('Reference dimensions must be positive');
    }

    if (!REFERENCE_SIZES[referenceType]) {
        throw new Error('Invalid reference type');
    }

    const reference = REFERENCE_SIZES[referenceType];

    // Calculate pixels per mm for both dimensions
    const pxPerMmWidth = referenceWidthPx / reference.width;
    const pxPerMmHeight = referenceHeightPx / reference.height;

    // Use the average for better accuracy
    const pixelsPerMm = (pxPerMmWidth + pxPerMmHeight) / 2;

    // Validate reasonable range (typical displays: 2-10 px/mm)
    if (pixelsPerMm < 1 || pixelsPerMm > 20) {
        throw new Error('Calculated pixels per mm is outside reasonable range (1-20)');
    }

    return Math.round(pixelsPerMm * 100) / 100; // Round to 2 decimal places
}

// Perform calibration with reference object
export function performCalibration(
    referenceWidthPx: number,
    referenceHeightPx: number,
    referenceType: keyof typeof REFERENCE_SIZES
): CalibrationData {
    const pixelsPerMm = calculatePixelsPerMm(referenceWidthPx, referenceHeightPx, referenceType);

    const calibration: CalibrationData = {
        pixelsPerMm,
        calibratedAt: Date.now(),
        deviceInfo: getDeviceInfo()
    };

    saveCalibrationData(calibration);
    return calibration;
}

// Check if calibration is required
export function isCalibrationRequired(): boolean {
    const calibration = getCalibrationData();

    if (!calibration) {
        return true;
    }

    // Check if calibration is too old (older than 30 days)
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    if (calibration.calibratedAt < thirtyDaysAgo) {
        return true;
    }

    // Check if device info has changed significantly
    const currentDeviceInfo = getDeviceInfo();
    if (calibration.deviceInfo !== currentDeviceInfo) {
        return true;
    }

    return false;
}

// Convert millimeters to pixels using current calibration
export function mmToPx(mm: number): number {
    const calibration = getCalibrationData();
    if (!calibration) {
        throw new Error('No calibration data available. Please calibrate your display first.');
    }

    return Math.round(mm * calibration.pixelsPerMm);
}

// Convert pixels to millimeters using current calibration
export function pxToMm(px: number): number {
    const calibration = getCalibrationData();
    if (!calibration) {
        throw new Error('No calibration data available. Please calibrate your display first.');
    }

    return Math.round((px / calibration.pixelsPerMm) * 100) / 100; // Round to 2 decimal places
}

// Get device information for calibration tracking
function getDeviceInfo(): string {
    const screen = window.screen;
    const devicePixelRatio = window.devicePixelRatio || 1;

    return `${screen.width}x${screen.height}@${devicePixelRatio}x`;
}

// Validate calibration accuracy by checking against known standards
export function validateCalibrationAccuracy(calibration: CalibrationData): {
    isAccurate: boolean;
    warnings: string[];
} {
    const warnings: string[] = [];
    let isAccurate = true;

    // Check if pixels per mm is in reasonable range
    if (calibration.pixelsPerMm < 2) {
        warnings.push('Pixels per mm seems too low. Check if you measured the reference object correctly.');
        isAccurate = false;
    }

    if (calibration.pixelsPerMm > 10) {
        warnings.push('Pixels per mm seems too high. Check if you measured the reference object correctly.');
        isAccurate = false;
    }

    // Check calibration age
    const daysSinceCalibration = (Date.now() - calibration.calibratedAt) / (24 * 60 * 60 * 1000);
    if (daysSinceCalibration > 30) {
        warnings.push('Calibration is older than 30 days. Consider recalibrating for better accuracy.');
    }

    return { isAccurate, warnings };
}

// Get calibration status and recommendations
export function getCalibrationStatus(): {
    isCalibrated: boolean;
    calibration: CalibrationData | null;
    isRequired: boolean;
    accuracy: { isAccurate: boolean; warnings: string[] } | null;
    recommendations: string[];
} {
    const calibration = getCalibrationData();
    const isCalibrated = calibration !== null;
    const isRequired = isCalibrationRequired();
    const accuracy = calibration ? validateCalibrationAccuracy(calibration) : null;

    const recommendations: string[] = [];

    if (!isCalibrated) {
        recommendations.push('Please calibrate your display using a reference object like a credit card.');
    } else if (isRequired) {
        recommendations.push('Your calibration may be outdated. Please recalibrate for better accuracy.');
    } else if (accuracy && !accuracy.isAccurate) {
        recommendations.push('Your calibration may be inaccurate. Consider recalibrating.');
    }

    if (accuracy && accuracy.warnings.length > 0) {
        recommendations.push(...accuracy.warnings);
    }

    return {
        isCalibrated,
        calibration,
        isRequired,
        accuracy,
        recommendations
    };
}

// Clear calibration data
export function clearCalibration(): void {
    try {
        localStorage.removeItem(CALIBRATION_KEY);
    } catch (error) {
        console.error('Error clearing calibration data:', error);
        throw new Error('Failed to clear calibration data');
    }
}

// Get display DPI estimate (for reference)
export function getDisplayDPI(): number {
    const calibration = getCalibrationData();
    if (!calibration) {
        return 96; // Default DPI assumption
    }

    // Convert pixels per mm to DPI (1 inch = 25.4 mm)
    return Math.round(calibration.pixelsPerMm * 25.4);
}

// Calculate visual angle in degrees
export function calculateVisualAngle(sizeMm: number, distanceMm: number): number {
    if (distanceMm <= 0) {
        throw new Error('Distance must be positive');
    }

    // Visual angle = 2 * arctan(size / (2 * distance))
    const angleRadians = 2 * Math.atan(sizeMm / (2 * distanceMm));
    const angleDegrees = (angleRadians * 180) / Math.PI;

    return Math.round(angleDegrees * 1000) / 1000; // Round to 3 decimal places
}

// Calculate size in mm for a given visual angle and distance
export function calculateSizeForVisualAngle(angleDegrees: number, distanceMm: number): number {
    if (distanceMm <= 0) {
        throw new Error('Distance must be positive');
    }

    if (angleDegrees <= 0) {
        throw new Error('Angle must be positive');
    }

    // size = 2 * distance * tan(angle / 2)
    const angleRadians = (angleDegrees * Math.PI) / 180;
    const sizeMm = 2 * distanceMm * Math.tan(angleRadians / 2);

    return Math.round(sizeMm * 100) / 100; // Round to 2 decimal places
}

// Standard viewing distances (in mm)
export const VIEWING_DISTANCES = {
    desktop: 600, // 60cm
    laptop: 500,  // 50cm
    tablet: 400,  // 40cm
    phone: 300    // 30cm
};

// Get recommended viewing distance based on screen size
export function getRecommendedViewingDistance(): number {
    const screenWidth = window.screen.width;
    const screenHeight = window.screen.height;
    const diagonal = Math.sqrt(screenWidth * screenWidth + screenHeight * screenHeight);

    // Estimate device type based on screen diagonal
    if (diagonal < 1000) {
        return VIEWING_DISTANCES.phone;
    } else if (diagonal < 1500) {
        return VIEWING_DISTANCES.tablet;
    } else if (diagonal < 2000) {
        return VIEWING_DISTANCES.laptop;
    } else {
        return VIEWING_DISTANCES.desktop;
    }
}