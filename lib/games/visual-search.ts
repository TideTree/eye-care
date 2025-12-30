// Visual Search Training Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface SearchItem {
    id: number;
    x: number;
    y: number;
    isTarget: boolean;
    shape: 'circle' | 'square' | 'triangle';
    color: string;
    size: number;
    orientation?: number; // for triangles
}

export interface VisualSearchStimulus {
    items: SearchItem[];
    targetPresent: boolean;
    targetFeatures: {
        shape: 'circle' | 'square' | 'triangle';
        color: string;
    };
    setSize: number; // number of items
    searchType: 'feature' | 'conjunction'; // feature search or conjunction search
}

export class VisualSearchGame extends BaseGame {
    private currentStimulus: VisualSearchStimulus | null = null;
    private colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
    private shapes: Array<'circle' | 'square' | 'triangle'> = ['circle', 'square', 'triangle'];

    constructor() {
        const config: GameConfig = {
            name: 'Visual Search Training',
            description: 'Enhance visual search efficiency',
            scientificBasis: [
                'Ahissar, M., & Hochstein, S. (1997). Task difficulty and the specificity of perceptual learning. Nature, 387(6631), 401-406.',
                'Wang, R., Zhang, J. Y., Klein, S. A., Levi, D. M., & Yu, C. (2012). Task relevancy and demand modulate double-training enabled transfer of perceptual learning. Vision Research, 61, 33-38.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        };
        super(config);
    }

    generateStimulus(): void {
        // Determine search type based on difficulty
        const searchType: 'feature' | 'conjunction' = this.state.difficulty > 4 ? 'conjunction' : 'feature';

        // Set size increases with difficulty
        const setSize = Math.min(4 + this.state.difficulty * 2, 24);

        // Target present 50% of the time
        const targetPresent = Math.random() > 0.5;

        // Select target features
        const targetShape = this.shapes[Math.floor(Math.random() * this.shapes.length)];
        const targetColor = this.colors[Math.floor(Math.random() * this.colors.length)];

        const items: SearchItem[] = [];
        const canvasWidth = 800;
        const canvasHeight = 600;
        const itemSize = Math.max(15, 30 - this.state.difficulty);

        // Generate target if present
        if (targetPresent) {
            const targetItem = this.generateItem(
                0,
                canvasWidth,
                canvasHeight,
                itemSize,
                targetShape,
                targetColor,
                true,
                items
            );
            items.push(targetItem);
        }

        // Generate distractors
        const numDistractors = targetPresent ? setSize - 1 : setSize;
        for (let i = 0; i < numDistractors; i++) {
            let distractorShape: 'circle' | 'square' | 'triangle';
            let distractorColor: string;

            if (searchType === 'feature') {
                // Feature search: distractors differ in the target feature
                if (Math.random() > 0.5) {
                    // Different shape, same color
                    distractorShape = this.shapes.filter(s => s !== targetShape)[
                        Math.floor(Math.random() * (this.shapes.length - 1))
                    ];
                    distractorColor = targetColor;
                } else {
                    // Same shape, different color
                    distractorShape = targetShape;
                    distractorColor = this.colors.filter(c => c !== targetColor)[
                        Math.floor(Math.random() * (this.colors.length - 1))
                    ];
                }
            } else {
                // Conjunction search: distractors share one feature with target
                if (Math.random() > 0.5) {
                    // Same shape, different color
                    distractorShape = targetShape;
                    distractorColor = this.colors.filter(c => c !== targetColor)[
                        Math.floor(Math.random() * (this.colors.length - 1))
                    ];
                } else {
                    // Different shape, same color
                    distractorShape = this.shapes.filter(s => s !== targetShape)[
                        Math.floor(Math.random() * (this.shapes.length - 1))
                    ];
                    distractorColor = targetColor;
                }
            }

            const distractorItem = this.generateItem(
                i + 1,
                canvasWidth,
                canvasHeight,
                itemSize,
                distractorShape,
                distractorColor,
                false,
                items
            );
            items.push(distractorItem);
        }

        this.currentStimulus = {
            items,
            targetPresent,
            targetFeatures: {
                shape: targetShape,
                color: targetColor
            },
            setSize,
            searchType
        };
    }

    private generateItem(
        id: number,
        canvasWidth: number,
        canvasHeight: number,
        size: number,
        shape: 'circle' | 'square' | 'triangle',
        color: string,
        isTarget: boolean,
        existingItems: SearchItem[]
    ): SearchItem {
        let x, y;
        let attempts = 0;
        const minDistance = size * 2;

        // Find non-overlapping position
        do {
            x = size + Math.random() * (canvasWidth - 2 * size);
            y = size + Math.random() * (canvasHeight - 2 * size);
            attempts++;
        } while (attempts < 100 && this.isPositionOccupied(x, y, minDistance, existingItems));

        return {
            id,
            x,
            y,
            isTarget,
            shape,
            color,
            size,
            orientation: shape === 'triangle' ? Math.random() * 360 : undefined
        };
    }

    private isPositionOccupied(x: number, y: number, minDistance: number, items: SearchItem[]): boolean {
        return items.some(item => {
            const dx = item.x - x;
            const dy = item.y - y;
            return Math.sqrt(dx * dx + dy * dy) < minDistance;
        });
    }

    processResponse(response: 'present' | 'absent'): boolean {
        if (!this.currentStimulus) return false;

        const correct = this.currentStimulus.targetPresent ?
            response === 'present' :
            response === 'absent';

        return correct;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Visual Search Training: Look for the target item among distractors.
                 The target will be shown before each trial.
                 Press 'P' if the target is present, 'A' if absent.
                 Feature search: target differs in one feature (shape OR color)
                 Conjunction search: target has unique combination (shape AND color)`,
            zh: `视觉搜索训练：在干扰项中寻找目标项目。
                 每次试验前会显示目标。
                 如果目标存在按'P'键，如果不存在按'A'键。
                 特征搜索：目标在一个特征上不同（形状或颜色）
                 结合搜索：目标具有独特的组合（形状和颜色）`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'visual-search';
    }

    // Get current stimulus for rendering
    getCurrentStimulus(): VisualSearchStimulus | null {
        return this.currentStimulus;
    }

    // Generate visual search display for canvas rendering
    generateSearchData(width: number, height: number): ImageData {
        if (!this.currentStimulus) {
            throw new Error('No stimulus generated');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        // Fill with gray background
        ctx.fillStyle = '#c0c0c0';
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

        // Draw search items
        this.currentStimulus.items.forEach(item => {
            this.drawSearchItem(ctx, item);
        });

        return ctx.getImageData(0, 0, width, height);
    }

    private drawSearchItem(ctx: CanvasRenderingContext2D, item: SearchItem): void {
        ctx.fillStyle = item.color;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;

        switch (item.shape) {
            case 'circle':
                ctx.beginPath();
                ctx.arc(item.x, item.y, item.size / 2, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
                break;

            case 'square':
                const halfSize = item.size / 2;
                ctx.fillRect(item.x - halfSize, item.y - halfSize, item.size, item.size);
                ctx.strokeRect(item.x - halfSize, item.y - halfSize, item.size, item.size);
                break;

            case 'triangle':
                const radius = item.size / 2;
                const angle = (item.orientation || 0) * Math.PI / 180;

                ctx.beginPath();
                for (let i = 0; i < 3; i++) {
                    const vertexAngle = angle + (i * 2 * Math.PI / 3);
                    const x = item.x + radius * Math.cos(vertexAngle);
                    const y = item.y + radius * Math.sin(vertexAngle);

                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
        }
    }

    // Get search efficiency metrics
    getSearchMetrics(): {
        setSize: number;
        searchType: 'feature' | 'conjunction';
        targetPresent: boolean;
        expectedRT: number; // Expected reaction time based on search type
    } {
        if (!this.currentStimulus) {
            return { setSize: 0, searchType: 'feature', targetPresent: false, expectedRT: 0 };
        }

        // Feature search: RT independent of set size (parallel search)
        // Conjunction search: RT increases with set size (serial search)
        let expectedRT: number;

        if (this.currentStimulus.searchType === 'feature') {
            expectedRT = 500; // Base RT for feature search
        } else {
            // Conjunction search: ~50ms per item
            const slopePerItem = 50;
            expectedRT = 500 + (this.currentStimulus.setSize * slopePerItem);

            // Target absent trials take longer (exhaustive search)
            if (!this.currentStimulus.targetPresent) {
                expectedRT *= 1.5;
            }
        }

        return {
            setSize: this.currentStimulus.setSize,
            searchType: this.currentStimulus.searchType,
            targetPresent: this.currentStimulus.targetPresent,
            expectedRT
        };
    }

    // Calculate search slope (ms per item)
    calculateSearchSlope(reactionTimes: number[], setSizes: number[]): number {
        if (reactionTimes.length !== setSizes.length || reactionTimes.length < 2) {
            return 0;
        }

        // Simple linear regression
        const n = reactionTimes.length;
        const sumX = setSizes.reduce((a, b) => a + b, 0);
        const sumY = reactionTimes.reduce((a, b) => a + b, 0);
        const sumXY = setSizes.reduce((sum, x, i) => sum + x * reactionTimes[i], 0);
        const sumXX = setSizes.reduce((sum, x) => sum + x * x, 0);

        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
        return slope;
    }

    // Get target features for display
    getTargetFeatures(): { shape: string; color: string } | null {
        return this.currentStimulus?.targetFeatures || null;
    }
}