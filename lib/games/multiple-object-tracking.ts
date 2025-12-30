// Multiple Object Tracking (MOT) Game Implementation
import { BaseGame } from '../game-framework';
import type { GameConfig, GameType } from '../types';

export interface MOTObject {
    id: number;
    x: number;
    y: number;
    vx: number; // velocity x
    vy: number; // velocity y
    isTarget: boolean;
    isSelected: boolean;
    color: string;
    radius: number;
}

export interface MOTState {
    objects: MOTObject[];
    phase: 'identification' | 'tracking' | 'selection';
    timeRemaining: number;
    trackingDuration: number;
}

export class MultipleObjectTrackingGame extends BaseGame {
    private motState: MOTState;
    private animationId: number | null = null;
    private canvasWidth = 800;
    private canvasHeight = 600;

    constructor() {
        const config: GameConfig = {
            name: 'Multiple Object Tracking',
            description: 'Enhance attention and tracking abilities',
            scientificBasis: [
                'Green, C. S., & Bavelier, D. (2003). Action video game modifies visual selective attention. Nature, 423(6939), 534-537.',
                'Pylyshyn, Z. W., & Storm, R. W. (1988). Tracking multiple independent targets: Evidence for a parallel tracking mechanism. Spatial Vision, 3(3), 179-197.'
            ],
            difficultyLevels: 8,
            adaptiveDifficulty: true
        };
        super(config);

        this.motState = {
            objects: [],
            phase: 'identification',
            timeRemaining: 0,
            trackingDuration: 0
        };
    }

    generateStimulus(): void {
        // Clear any existing animation
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        // Calculate parameters based on difficulty
        const numTargets = Math.min(2 + Math.floor(this.state.difficulty / 2), 6);
        const numDistractors = Math.min(4 + Math.floor(this.state.difficulty / 1.5), 12);
        const totalObjects = numTargets + numDistractors;
        const speed = 1 + (this.state.difficulty * 0.3); // Pixels per frame

        this.motState.trackingDuration = Math.max(3000, 5000 - (this.state.difficulty * 200)); // ms
        this.motState.phase = 'identification';
        this.motState.timeRemaining = 2000; // 2 seconds to identify targets
        this.motState.objects = [];

        // Generate objects with random positions
        for (let i = 0; i < totalObjects; i++) {
            let x, y;
            let attempts = 0;

            // Ensure objects don't overlap
            do {
                x = 50 + Math.random() * (this.canvasWidth - 100);
                y = 50 + Math.random() * (this.canvasHeight - 100);
                attempts++;
            } while (attempts < 50 && this.isPositionOccupied(x, y, 40));

            const angle = Math.random() * 2 * Math.PI;
            const velocity = speed * (0.5 + Math.random() * 0.5);

            this.motState.objects.push({
                id: i,
                x,
                y,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                isTarget: i < numTargets,
                isSelected: false,
                color: i < numTargets ? '#ff0000' : '#808080', // Red for targets, gray for distractors
                radius: 15
            });
        }

        // Start the identification phase
        this.startIdentificationPhase();
    }

    private isPositionOccupied(x: number, y: number, minDistance: number): boolean {
        return this.motState.objects.some(obj => {
            const dx = obj.x - x;
            const dy = obj.y - y;
            return Math.sqrt(dx * dx + dy * dy) < minDistance;
        });
    }

    private startIdentificationPhase(): void {
        this.motState.phase = 'identification';
        this.motState.timeRemaining = 2000;

        // Show targets in red for identification
        this.motState.objects.forEach(obj => {
            obj.color = obj.isTarget ? '#ff0000' : '#808080';
        });

        setTimeout(() => {
            this.startTrackingPhase();
        }, 2000);
    }

    private startTrackingPhase(): void {
        this.motState.phase = 'tracking';
        this.motState.timeRemaining = this.motState.trackingDuration;

        // Hide target identity - all objects become same color
        this.motState.objects.forEach(obj => {
            obj.color = '#808080';
        });

        // Start animation
        this.animate();

        setTimeout(() => {
            this.startSelectionPhase();
        }, this.motState.trackingDuration);
    }

    private startSelectionPhase(): void {
        this.motState.phase = 'selection';
        this.motState.timeRemaining = 0;

        // Stop animation
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        // Reset selections
        this.motState.objects.forEach(obj => {
            obj.isSelected = false;
        });
    }

    private animate(): void {
        if (this.motState.phase !== 'tracking') return;

        // Update object positions
        this.motState.objects.forEach(obj => {
            obj.x += obj.vx;
            obj.y += obj.vy;

            // Bounce off walls
            if (obj.x <= obj.radius || obj.x >= this.canvasWidth - obj.radius) {
                obj.vx = -obj.vx;
                obj.x = Math.max(obj.radius, Math.min(this.canvasWidth - obj.radius, obj.x));
            }
            if (obj.y <= obj.radius || obj.y >= this.canvasHeight - obj.radius) {
                obj.vy = -obj.vy;
                obj.y = Math.max(obj.radius, Math.min(this.canvasHeight - obj.radius, obj.y));
            }
        });

        // Handle collisions between objects
        for (let i = 0; i < this.motState.objects.length; i++) {
            for (let j = i + 1; j < this.motState.objects.length; j++) {
                const obj1 = this.motState.objects[i];
                const obj2 = this.motState.objects[j];
                const dx = obj2.x - obj1.x;
                const dy = obj2.y - obj1.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < obj1.radius + obj2.radius) {
                    // Simple elastic collision
                    const angle = Math.atan2(dy, dx);
                    const sin = Math.sin(angle);
                    const cos = Math.cos(angle);

                    // Rotate velocities
                    const vx1 = obj1.vx * cos + obj1.vy * sin;
                    const vy1 = obj1.vy * cos - obj1.vx * sin;
                    const vx2 = obj2.vx * cos + obj2.vy * sin;
                    const vy2 = obj2.vy * cos - obj2.vx * sin;

                    // Swap x velocities
                    const temp = vx1;
                    const newVx1 = vx2;
                    const newVx2 = temp;

                    // Rotate back
                    obj1.vx = newVx1 * cos - vy1 * sin;
                    obj1.vy = vy1 * cos + newVx1 * sin;
                    obj2.vx = newVx2 * cos - vy2 * sin;
                    obj2.vy = vy2 * cos + newVx2 * sin;

                    // Separate objects
                    const overlap = obj1.radius + obj2.radius - distance;
                    const separationX = (dx / distance) * overlap * 0.5;
                    const separationY = (dy / distance) * overlap * 0.5;
                    obj1.x -= separationX;
                    obj1.y -= separationY;
                    obj2.x += separationX;
                    obj2.y += separationY;
                }
            }
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    processResponse(response: { objectId: number; action: 'select' | 'deselect' }): boolean {
        if (this.motState.phase !== 'selection') return false;

        const obj = this.motState.objects.find(o => o.id === response.objectId);
        if (!obj) return false;

        if (response.action === 'select') {
            obj.isSelected = true;
            obj.color = '#00ff00'; // Green for selected
        } else {
            obj.isSelected = false;
            obj.color = '#808080'; // Gray for unselected
        }

        // Check if all targets are selected and no distractors are selected
        const selectedTargets = this.motState.objects.filter(o => o.isTarget && o.isSelected).length;
        const selectedDistractors = this.motState.objects.filter(o => !o.isTarget && o.isSelected).length;
        const totalTargets = this.motState.objects.filter(o => o.isTarget).length;

        return selectedTargets === totalTargets && selectedDistractors === 0;
    }

    getInstructions(language: 'en' | 'zh' = 'en'): string {
        const instructions = {
            en: `Multiple Object Tracking: 
                 1. Red objects will be shown briefly - remember them!
                 2. All objects will turn gray and start moving
                 3. Track the original red objects with your eyes
                 4. When they stop, click on the objects that were originally red
                 The number of objects and speed will increase with difficulty.`,
            zh: `多目标追踪：
                 1. 红色物体会短暂显示 - 记住它们！
                 2. 所有物体会变成灰色并开始移动
                 3. 用眼睛追踪原来的红色物体
                 4. 当它们停止时，点击原来是红色的物体
                 物体数量和速度会随难度增加。`
        };
        return instructions[language];
    }

    protected getGameType(): GameType {
        return 'mot';
    }

    // Get current MOT state for rendering
    getMOTState(): MOTState {
        return { ...this.motState };
    }

    // Handle object selection
    selectObject(x: number, y: number): boolean {
        if (this.motState.phase !== 'selection') return false;

        // Find clicked object
        const clickedObject = this.motState.objects.find(obj => {
            const dx = obj.x - x;
            const dy = obj.y - y;
            return Math.sqrt(dx * dx + dy * dy) <= obj.radius;
        });

        if (clickedObject) {
            const action = clickedObject.isSelected ? 'deselect' : 'select';
            return this.processResponse({ objectId: clickedObject.id, action });
        }

        return false;
    }

    // Clean up animation when game ends
    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        return super.stop();
    }
}