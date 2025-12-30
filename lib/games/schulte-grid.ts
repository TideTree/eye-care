// Schulte Grid Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface SchulteCell {
    number: number;
    x: number;
    y: number;
    width: number;
    height: number;
    found: boolean;
    isTarget: boolean;
}

export interface SchulteGridStimulus {
    cells: SchulteCell[];
    gridSize: number; // e.g., 5 for 5x5 grid
    currentTarget: number;
    cellSize: number;
    totalNumbers: number;
}

export class SchulteGridGame extends BaseGame {
    private currentStimulus: SchulteGridStimulus | null = null;
    private startTime: number = 0;
    private foundNumbers: number[] = [];

    constructor() {
        const config: GameConfig = {
            name: 'Schulte Grid Training',
            description: 'Improve attention and peripheral vision',
            scientificBasis: [
                'Seitz, A. R., & Watanabe, T. (2009). The phenomenon of task-irrelevant perceptual learning. Vision Research, 49(21), 2604-2610.',
                'Ball, K., & Sekuler, R. (1982). A specific and enduring improvement in visual motion discrimination. Science, 218(4573), 697-698.'
            ],
            difficultyLevels: 6,
            adaptiveDifficulty: false // Fixed progression
        };
        super(config);
    }

    generateStimulus(): void {
        // Grid size increases with difficulty
        const gridSize = Math.min(3 + this.state.difficulty, 8);
        const totalNumbers = gridSize * gridSize;

        // Cell size decreases with larger grids
        const maxCellSize = 80;
        const cellSize = Math.max(40, maxCellSize - (gridSize - 3) * 8);

        // Create shuffled array of numbers
        const numbers = Array.from({ length: totalNumbers }, (_, i) => i + 1);
        this.shuffleArray(numbers);

        // Calculate grid position (centered)
        const gridWidth = gridSize * cellSize;
        const gridHeight = gridSize * cellSize;
        const startX = (800 - gridWidth) / 2;
        const startY = (600 - gridHeight) / 2;

        // Create cells
        const cells: SchulteCell[] = [];
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const index = row * gridSize + col;
                cells.push({
                    number: numbers[index],
                    x: startX + col * cellSize,
                    y: startY + row * cellSize,
                    width: cellSize,
                    height: cellSize,
                    found: false,
                    isTarget: false
                });
            }
        }

        this.currentStimulus = {
            cells,
            gridSize,
            currentTarget: 1, // Start with number 1
            cellSize,
            totalNumbers
        };

        this.foundNumbers = [];
        this.startTime = Date.now();
        this.updateTargetCell();
    }

    private shuffleArray<T>(array: T[]): void {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    private updateTargetCell(): void {
        if (!this.currentStimulus) return;

        // Clear previous target
        this.currentStimulus.cells.forEach(cell => {
            cell.isTarget = false;
        });

        // Set new target
        const targetCell = this.currentStimulus.cells.find(
            cell => cell.number === this.currentStimulus!.currentTarget
        );
        if (targetCell) {
            targetCell.isTarget = true;
        }
    }

    processResponse(response: { x: number; y: number }): boolean {
        if (!this.currentStimulus) return false;

        // Find clicked cell
        const clickedCell = this.currentStimulus.cells.find(cell =>
            response.x >= cell.x &&
            response.x <= cell.x + cell.width &&
            response.y >= cell.y &&
            response.y <= cell.y + cell.height
        );

        if (!clickedCell) return false;

        // Check if clicked cell is the current target
        if (clickedCell.number === this.currentStimulus.currentTarget) {
            clickedCell.found = true;
            this.foundNumbers.push(clickedCell.number);

            // Move to next target
            this.currentStimulus.currentTarget++;

            if (this.currentStimulus.currentTarget <= this.currentStimulus.totalNumbers) {
                this.updateTargetCell();
                return true;
            } else {
                // All numbers found - game complete
                return true;
            }
        }

        return false; // Wrong number clicked
    }

    // Override to handle click coordinates instead of key presses
    submitResponse(response: { x: number; y: number }): { correct: boolean; feedback: string; nextRound: boolean } {
        if (!this.state.isPlaying) {
            throw new Error('No game in progress');
        }

        const correct = this.processResponse(response);

        if (correct) {
            this.state.correctCount++;
            this.state.score += this.calculateRoundScore();
        }

        this.state.feedback = correct ? 'correct' : 'wrong';

        // Check if game is complete
        const gameComplete = this.currentStimulus &&
            this.currentStimulus.currentTarget > this.currentStimulus.totalNumbers;

        if (gameComplete) {
            // Calculate final score based on time
            const totalTime = (Date.now() - this.startTime) / 1000;
            const timeBonus = Math.max(0, 100 - totalTime); // Bonus for speed
            this.state.score += Math.round(timeBonus);
        }

        return {
            correct,
            feedback: this.getFeedbackMessage(correct),
            nextRound: !gameComplete
        };
    }

    protected shouldContinue(): boolean {
        // Continue until all numbers are found
        return this.currentStimulus ?
            this.currentStimulus.currentTarget <= this.currentStimulus.totalNumbers :
            false;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Schulte Grid Training: Click on the numbers in ascending order (1, 2, 3, ...).
                 Keep your eyes focused on the center and use peripheral vision to find numbers.
                 Try to complete the grid as quickly as possible.
                 The grid size will increase as you progress.`,
            zh: `舒尔特方格训练：按升序点击数字（1, 2, 3, ...）。
                 保持眼睛专注于中心，使用周边视觉寻找数字。
                 尽量快速完成方格。
                 随着进步，方格大小会增加。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'schulte';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): SchulteGridStimulus | null {
        return this.currentStimulus;
    }

    // Generate Schulte grid display for canvas rendering
    generateSchulteData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with light gray background
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, 0, width, height);

        // Draw fixation point at center
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, 3, 0, 2 * Math.PI);
        ctx.fill();

        // Draw grid cells
        this.currentStimulus.cells.forEach(cell => {
            this.drawSchulteCell(ctx, cell);
        });

        // Draw current target indicator
        ctx.fillStyle = '#000000';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(
            `Find: ${this.currentStimulus.currentTarget}`,
            width / 2,
            50
        );

        return ctx.getImageData(0, 0, width, height);
    }

    private drawSchulteCell(ctx: CanvasRenderingContext2D, cell: SchulteCell): void {
        // Cell background
        if (cell.found) {
            ctx.fillStyle = '#90EE90'; // Light green for found numbers
        } else if (cell.isTarget) {
            ctx.fillStyle = '#FFE4B5'; // Light orange for current target
        } else {
            ctx.fillStyle = '#FFFFFF'; // White for unfound numbers
        }

        ctx.fillRect(cell.x, cell.y, cell.width, cell.height);

        // Cell border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);

        // Number text
        ctx.fillStyle = cell.found ? '#006400' : '#000000';
        ctx.font = `${Math.floor(cell.height * 0.4)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
            cell.number.toString(),
            cell.x + cell.width / 2,
            cell.y + cell.height / 2
        );
    }

    // Get completion statistics
    getCompletionStats(): {
        numbersFound: number;
        totalNumbers: number;
        currentTarget: number;
        elapsedTime: number;
        averageTimePerNumber: number;
    } {
        const elapsedTime = (Date.now() - this.startTime) / 1000;
        const numbersFound = this.foundNumbers.length;

        return {
            numbersFound,
            totalNumbers: this.currentStimulus?.totalNumbers || 0,
            currentTarget: this.currentStimulus?.currentTarget || 1,
            elapsedTime,
            averageTimePerNumber: numbersFound > 0 ? elapsedTime / numbersFound : 0
        };
    }

    // Get grid performance metrics
    getGridMetrics(): {
        gridSize: number;
        completionTime: number;
        errorsCount: number;
        efficiency: number; // numbers per second
    } {
        const stats = this.getCompletionStats();
        const errorsCount = this.state.round - this.state.correctCount;

        return {
            gridSize: this.currentStimulus?.gridSize || 0,
            completionTime: stats.elapsedTime,
            errorsCount,
            efficiency: stats.numbersFound / Math.max(1, stats.elapsedTime)
        };
    }

    // Check if grid is complete
    isGridComplete(): boolean {
        return this.currentStimulus ?
            this.currentStimulus.currentTarget > this.currentStimulus.totalNumbers :
            false;
    }

    // Get next number to find
    getNextTarget(): number {
        return this.currentStimulus?.currentTarget || 1;
    }

    // Get found numbers sequence
    getFoundSequence(): number[] {
        return [...this.foundNumbers];
    }
}