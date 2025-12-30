// Vernier Acuity Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface VernierStimulus {
    offset: number; // offset in pixels (positive = right, negative = left)
    lineLength: number; // length of each line segment
    lineWidth: number; // width of lines
    gap: number; // gap between upper and lower segments
    x: number; // center x position
    y: number; // center y position
    orientation: number; // 0 = vertical, 90 = horizontal
}

export class VernierAcuityGame extends BaseGame {
    private currentStimulus: VernierStimulus | null = null;
    private correctDirection: 'left' | 'right' = 'left';

    constructor() {
        const config: GameConfig = {
            name: 'Vernier Acuity Training',
            description: 'Improve fine spatial discrimination',
            scientificBasis: [
                'McKee, S. P., & Westheimer, G. (1978). Improvement in vernier acuity with practice. Perception & Psychophysics, 24(3), 258-262.',
                'Fahle, M., & Edelman, S. (1993). Long-term learning in vernier acuity: Effects of stimulus orientation, range and of feedback. Vision Research, 33(3), 397-412.'
            ],
            difficultyLevels: 15,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Calculate offset based on difficulty (smaller offset = harder)
        const maxOffset = Math.max(1, 20 - this.state.difficulty);
        const offset = (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random() * maxOffset);

        this.correctDirection = offset > 0 ? 'right' : 'left';

        // Line parameters that get more challenging with difficulty
        const lineLength = Math.max(40, 80 - this.state.difficulty * 2);
        const lineWidth = Math.max(1, 4 - Math.floor(this.state.difficulty / 3));
        const gap = Math.max(2, 10 - Math.floor(this.state.difficulty / 2));

        this.currentStimulus = {
            offset: offset,
            lineLength: lineLength,
            lineWidth: lineWidth,
            gap: gap,
            x: 400 + (Math.random() - 0.5) * 200, // Center with jitter
            y: 300 + (Math.random() - 0.5) * 200,
            orientation: Math.random() > 0.5 ? 0 : 90 // Vertical or horizontal
        };
    }

    processResponse(response: 'left' | 'right'): boolean {
        if (!this.currentStimulus) return false;
        return response === this.correctDirection;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Vernier Acuity Training: Look at the two line segments and determine if the upper/right segment is offset to the left or right relative to the lower/left segment.
                 Press LEFT arrow if the offset is to the left, RIGHT arrow if offset is to the right.
                 The offsets will become smaller as you improve, requiring finer discrimination.`,
            zh: `游标视力训练：观察两条线段，判断上方/右侧线段相对于下方/左侧线段是向左还是向右偏移。
                 如果偏移向左按左箭头键，如果偏移向右按右箭头键。
                 随着你的进步，偏移量会变得更小，需要更精细的辨别能力。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'vernier';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): VernierStimulus | null {
        return this.currentStimulus;
    }

    // Generate vernier stimulus data for canvas rendering
    generateVernierData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        const imageData = ctx.createImageData(width, height);
        const data = imageData.data;

        const { offset, lineLength, lineWidth, gap, x, y, orientation } = this.currentStimulus;

        // Fill with gray background
        for (let i = 0; i < data.length; i += 4) {
            data[i] = 128;     // Red
            data[i + 1] = 128; // Green
            data[i + 2] = 128; // Blue
            data[i + 3] = 255; // Alpha
        }

        // Draw vernier stimulus
        if (orientation === 0) {
            // Vertical orientation
            this.drawVerticalVernier(data, width, height, x, y, offset, lineLength, lineWidth, gap);
        } else {
            // Horizontal orientation
            this.drawHorizontalVernier(data, width, height, x, y, offset, lineLength, lineWidth, gap);
        }

        return imageData;
    }

    private drawVerticalVernier(
        data: Uint8ClampedArray,
        width: number,
        height: number,
        centerX: number,
        centerY: number,
        offset: number,
        lineLength: number,
        lineWidth: number,
        gap: number
    ): void {
        const halfLength = lineLength / 2;
        const halfGap = gap / 2;
        const halfWidth = lineWidth / 2;

        // Upper line segment
        const upperY1 = centerY - halfGap - halfLength;
        const upperY2 = centerY - halfGap;
        this.drawLine(data, width, height, centerX, upperY1, centerX, upperY2, lineWidth, 0);

        // Lower line segment (offset)
        const lowerY1 = centerY + halfGap;
        const lowerY2 = centerY + halfGap + halfLength;
        this.drawLine(data, width, height, centerX + offset, lowerY1, centerX + offset, lowerY2, lineWidth, 0);
    }

    private drawHorizontalVernier(
        data: Uint8ClampedArray,
        width: number,
        height: number,
        centerX: number,
        centerY: number,
        offset: number,
        lineLength: number,
        lineWidth: number,
        gap: number
    ): void {
        const halfLength = lineLength / 2;
        const halfGap = gap / 2;

        // Left line segment
        const leftX1 = centerX - halfGap - halfLength;
        const leftX2 = centerX - halfGap;
        this.drawLine(data, width, height, leftX1, centerY, leftX2, centerY, lineWidth, 0);

        // Right line segment (offset)
        const rightX1 = centerX + halfGap;
        const rightX2 = centerX + halfGap + halfLength;
        this.drawLine(data, width, height, rightX1, centerY + offset, rightX2, centerY + offset, lineWidth, 0);
    }

    private drawLine(
        data: Uint8ClampedArray,
        width: number,
        height: number,
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        lineWidth: number,
        color: number
    ): void {
        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);
        const sx = x1 < x2 ? 1 : -1;
        const sy = y1 < y2 ? 1 : -1;
        let err = dx - dy;

        let x = Math.round(x1);
        let y = Math.round(y1);

        while (true) {
            // Draw thick line by drawing multiple pixels around the center line
            for (let i = -Math.floor(lineWidth / 2); i <= Math.floor(lineWidth / 2); i++) {
                for (let j = -Math.floor(lineWidth / 2); j <= Math.floor(lineWidth / 2); j++) {
                    const px = x + i;
                    const py = y + j;

                    if (px >= 0 && px < width && py >= 0 && py < height) {
                        const index = (py * width + px) * 4;
                        data[index] = color;     // Red
                        data[index + 1] = color; // Green
                        data[index + 2] = color; // Blue
                        data[index + 3] = 255;   // Alpha
                    }
                }
            }

            if (x === Math.round(x2) && y === Math.round(y2)) break;

            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
        }
    }

    // Get current offset for display/analysis
    getCurrentOffset(): number {
        return this.currentStimulus?.offset || 0;
    }

    // Get threshold estimate based on recent performance
    getThresholdEstimate(): number {
        // This would typically use a psychophysical procedure like QUEST
        // For now, return a simple estimate based on difficulty
        return Math.max(0.5, 20 - this.state.difficulty);
    }

    // Calculate vernier acuity in arc minutes
    getVernierAcuityArcMin(viewingDistanceMm: number, pixelsPerMm: number): number {
        const offsetPx = Math.abs(this.getCurrentOffset());
        const offsetMm = offsetPx / pixelsPerMm;
        const offsetDegrees = Math.atan(offsetMm / viewingDistanceMm) * (180 / Math.PI);
        const offsetArcMin = offsetDegrees * 60;
        return offsetArcMin;
    }
}