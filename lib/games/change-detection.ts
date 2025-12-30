// Change Detection Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface ChangeDetectionItem {
    id: number;
    x: number;
    y: number;
    color: string;
    shape: 'circle' | 'square';
    size: number;
    changed?: boolean; // Whether this item changed between displays
}

export interface ChangeDetectionStimulus {
    originalItems: ChangeDetectionItem[];
    changedItems: ChangeDetectionItem[];
    changePresent: boolean;
    changedItemId?: number;
    setSize: number;
    phase: 'study' | 'blank' | 'test';
    studyDuration: number;
    blankDuration: number;
}

export class ChangeDetectionGame extends BaseGame {
    private currentStimulus: ChangeDetectionStimulus | null = null;
    private phaseStartTime: number = 0;
    private colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#800080'];

    constructor() {
        const config: GameConfig = {
            name: 'Change Detection Training',
            description: 'Train visual working memory',
            scientificBasis: [
                'Klingberg, T. (2010). Training and plasticity of working memory. Trends in Cognitive Sciences, 14(7), 317-324.',
                'Jaeggi, S. M., Buschkuehl, M., Jonides, J., & Perrig, W. J. (2008). Improving fluid intelligence with training on working memory: a meta-analysis. Psychonomic Bulletin & Review, 15(4), 692-712.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Set size increases with difficulty (working memory capacity)
        const setSize = Math.min(2 + this.state.difficulty, 8);

        // Timing parameters
        const studyDuration = Math.max(500, 1000 - this.state.difficulty * 50); // Shorter study time = harder
        const blankDuration = Math.max(200, 500 - this.state.difficulty * 30); // Shorter blank = easier

        // Generate original display
        const originalItems = this.generateItems(setSize);

        // Decide if change is present (50% probability)
        const changePresent = Math.random() > 0.5;

        let changedItems: ChangeDetectionItem[];
        let changedItemId: number | undefined;

        if (changePresent) {
            // Create changed version
            changedItems = [...originalItems];
            const changeIndex = Math.floor(Math.random() * setSize);
            changedItemId = originalItems[changeIndex].id;

            // Change color or shape
            const changeType = Math.random() > 0.5 ? 'color' : 'shape';

            if (changeType === 'color') {
                // Change to a different color
                const availableColors = this.colors.filter(c => c !== originalItems[changeIndex].color);
                changedItems[changeIndex] = {
                    ...originalItems[changeIndex],
                    color: availableColors[Math.floor(Math.random() * availableColors.length)],
                    changed: true
                };
            } else {
                // Change shape
                changedItems[changeIndex] = {
                    ...originalItems[changeIndex],
                    shape: originalItems[changeIndex].shape === 'circle' ? 'square' : 'circle',
                    changed: true
                };
            }
        } else {
            // No change - identical displays
            changedItems = [...originalItems];
        }

        this.currentStimulus = {
            originalItems,
            changedItems,
            changePresent,
            changedItemId,
            setSize,
            phase: 'study',
            studyDuration,
            blankDuration
        };

        this.phaseStartTime = Date.now();
        this.startPhaseSequence();
    }

    private generateItems(setSize: number): ChangeDetectionItem[] {
        const items: ChangeDetectionItem[] = [];
        const canvasWidth = 800;
        const canvasHeight = 600;
        const itemSize = 40;
        const minDistance = itemSize * 2;

        for (let i = 0; i < setSize; i++) {
            let x, y;
            let attempts = 0;

            // Find non-overlapping position
            do {
                x = itemSize + Math.random() * (canvasWidth - 2 * itemSize);
                y = itemSize + Math.random() * (canvasHeight - 2 * itemSize);
                attempts++;
            } while (attempts < 100 && this.isPositionOccupied(x, y, minDistance, items));

            items.push({
                id: i,
                x,
                y,
                color: this.colors[Math.floor(Math.random() * this.colors.length)],
                shape: Math.random() > 0.5 ? 'circle' : 'square',
                size: itemSize
            });
        }

        return items;
    }

    private isPositionOccupied(x: number, y: number, minDistance: number, items: ChangeDetectionItem[]): boolean {
        return items.some(item => {
            const dx = item.x - x;
            const dy = item.y - y;
            return Math.sqrt(dx * dx + dy * dy) < minDistance;
        });
    }

    private startPhaseSequence(): void {
        if (!this.currentStimulus) return;

        // Study phase
        setTimeout(() => {
            if (this.currentStimulus) {
                this.currentStimulus.phase = 'blank';
                this.phaseStartTime = Date.now();
            }
        }, this.currentStimulus.studyDuration);

        // Blank phase
        setTimeout(() => {
            if (this.currentStimulus) {
                this.currentStimulus.phase = 'test';
                this.phaseStartTime = Date.now();
            }
        }, this.currentStimulus.studyDuration + this.currentStimulus.blankDuration);
    }

    processResponse(response: 'change' | 'no-change'): boolean {
        if (!this.currentStimulus || this.currentStimulus.phase !== 'test') return false;

        const correct = this.currentStimulus.changePresent ?
            response === 'change' :
            response === 'no-change';

        return correct;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Change Detection Training: Remember the colors and shapes of all items in the first display.
                 After a brief blank screen, a second display will appear.
                 Press 'C' if you detect any change, 'N' if no change occurred.
                 Changes can be in color or shape of any item.
                 The number of items will increase as you improve.`,
            zh: `变化检测训练：记住第一个显示中所有项目的颜色和形状。
                 短暂的空白屏幕后，会出现第二个显示。
                 如果检测到任何变化按'C'键，如果没有变化按'N'键。
                 变化可能是任何项目的颜色或形状。
                 随着你的进步，项目数量会增加。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'change-detection';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): ChangeDetectionStimulus | null {
        return this.currentStimulus;
    }

    // Generate change detection display for canvas rendering
    generateChangeDetectionData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with gray background
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, width, height);

        // Draw fixation cross at center
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        const centerX = width / 2;
        const centerY = height / 2;
        const crossSize = 8;

        ctx.beginPath();
        ctx.moveTo(centerX - crossSize, centerY);
        ctx.lineTo(centerX + crossSize, centerY);
        ctx.moveTo(centerX, centerY - crossSize);
        ctx.lineTo(centerX, centerY + crossSize);
        ctx.stroke();

        // Draw items based on current phase
        let itemsToDraw: ChangeDetectionItem[] = [];

        switch (this.currentStimulus.phase) {
            case 'study':
                itemsToDraw = this.currentStimulus.originalItems;
                break;
            case 'blank':
                // Only fixation cross (no items)
                break;
            case 'test':
                itemsToDraw = this.currentStimulus.changedItems;
                break;
        }

        // Draw items
        itemsToDraw.forEach(item => {
            this.drawChangeDetectionItem(ctx, item);
        });

        // Draw phase indicator
        ctx.fillStyle = '#000000';
        ctx.font = '16px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`Phase: ${this.currentStimulus.phase}`, 10, 30);

        if (this.currentStimulus.phase === 'test') {
            ctx.fillText('Change or No Change?', 10, 50);
        }

        return ctx.getImageData(0, 0, width, height);
    }

    private drawChangeDetectionItem(ctx: CanvasRenderingContext2D, item: ChangeDetectionItem): void {
        ctx.fillStyle = item.color;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;

        const halfSize = item.size / 2;

        if (item.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(item.x, item.y, halfSize, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillRect(item.x - halfSize, item.y - halfSize, item.size, item.size);
            ctx.strokeRect(item.x - halfSize, item.y - halfSize, item.size, item.size);
        }

        // Highlight changed item (for debugging - remove in production)
        if (item.changed && this.currentStimulus?.phase === 'test') {
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 4;
            ctx.strokeRect(item.x - halfSize - 5, item.y - halfSize - 5, item.size + 10, item.size + 10);
        }
    }

    // Get current phase timing
    getPhaseInfo(): {
        phase: 'study' | 'blank' | 'test';
        timeInPhase: number;
        totalPhaseTime: number;
    } {
        if (!this.currentStimulus) {
            return { phase: 'study', timeInPhase: 0, totalPhaseTime: 0 };
        }

        const timeInPhase = Date.now() - this.phaseStartTime;
        let totalPhaseTime: number;

        switch (this.currentStimulus.phase) {
            case 'study':
                totalPhaseTime = this.currentStimulus.studyDuration;
                break;
            case 'blank':
                totalPhaseTime = this.currentStimulus.blankDuration;
                break;
            case 'test':
                totalPhaseTime = Infinity; // Wait for response
                break;
        }

        return {
            phase: this.currentStimulus.phase,
            timeInPhase,
            totalPhaseTime
        };
    }

    // Calculate working memory capacity estimate (K)
    calculateCapacity(hitRate: number, falseAlarmRate: number, setSize: number): number {
        // Cowan's K formula: K = S * (H - F) / (1 - F)
        // Where S = set size, H = hit rate, F = false alarm rate
        const k = setSize * (hitRate - falseAlarmRate) / (1 - falseAlarmRate);
        return Math.max(0, Math.min(setSize, k));
    }

    // Get memory performance metrics
    getMemoryMetrics(): {
        setSize: number;
        studyTime: number;
        blankTime: number;
        changePresent: boolean;
        estimatedCapacity?: number;
    } {
        if (!this.currentStimulus) {
            return { setSize: 0, studyTime: 0, blankTime: 0, changePresent: false };
        }

        return {
            setSize: this.currentStimulus.setSize,
            studyTime: this.currentStimulus.studyDuration,
            blankTime: this.currentStimulus.blankDuration,
            changePresent: this.currentStimulus.changePresent
        };
    }

    // Check if response phase is active
    isResponsePhase(): boolean {
        return this.currentStimulus?.phase === 'test';
    }

    // Get changed item information (for analysis)
    getChangeInfo(): { itemId?: number; changeType?: 'color' | 'shape' } | null {
        if (!this.currentStimulus?.changePresent || !this.currentStimulus.changedItemId) {
            return null;
        }

        const originalItem = this.currentStimulus.originalItems.find(
            item => item.id === this.currentStimulus!.changedItemId
        );
        const changedItem = this.currentStimulus.changedItems.find(
            item => item.id === this.currentStimulus!.changedItemId
        );

        if (!originalItem || !changedItem) return null;

        const changeType = originalItem.color !== changedItem.color ? 'color' : 'shape';

        return {
            itemId: this.currentStimulus.changedItemId,
            changeType
        };
    }
}