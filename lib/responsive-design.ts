// Responsive Design and PWA Utilities
import type { ValidationResult } from './types';

export interface ViewportInfo {
    width: number;
    height: number;
    deviceType: 'mobile' | 'tablet' | 'desktop';
    orientation: 'portrait' | 'landscape';
    pixelRatio: number;
    touchSupported: boolean;
}

export interface ResponsiveBreakpoints {
    mobile: number;
    tablet: number;
    desktop: number;
}

export const defaultBreakpoints: ResponsiveBreakpoints = {
    mobile: 768,
    tablet: 1024,
    desktop: 1200
};

// Viewport detection and management
export class ViewportManager {
    private listeners: Array<(viewport: ViewportInfo) => void> = [];
    private currentViewport: ViewportInfo;

    constructor() {
        this.currentViewport = this.detectViewport();
        this.setupListeners();
    }

    private detectViewport(): ViewportInfo {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const pixelRatio = window.devicePixelRatio || 1;
        const touchSupported = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

        let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
        if (width < defaultBreakpoints.mobile) {
            deviceType = 'mobile';
        } else if (width < defaultBreakpoints.tablet) {
            deviceType = 'tablet';
        }

        const orientation = width > height ? 'landscape' : 'portrait';

        return {
            width,
            height,
            deviceType,
            orientation,
            pixelRatio,
            touchSupported
        };
    }

    private setupListeners(): void {
        const handleResize = () => {
            const newViewport = this.detectViewport();
            const changed = this.hasViewportChanged(this.currentViewport, newViewport);

            if (changed) {
                this.currentViewport = newViewport;
                this.notifyListeners(newViewport);
            }
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', () => {
            // Delay to allow orientation change to complete
            setTimeout(handleResize, 100);
        });
    }

    private hasViewportChanged(old: ViewportInfo, current: ViewportInfo): boolean {
        return (
            old.deviceType !== current.deviceType ||
            old.orientation !== current.orientation ||
            Math.abs(old.width - current.width) > 50 ||
            Math.abs(old.height - current.height) > 50
        );
    }

    private notifyListeners(viewport: ViewportInfo): void {
        this.listeners.forEach(listener => {
            try {
                listener(viewport);
            } catch (error) {
                console.error('Viewport listener error:', error);
            }
        });
    }

    public getViewport(): ViewportInfo {
        return { ...this.currentViewport };
    }

    public addListener(listener: (viewport: ViewportInfo) => void): () => void {
        this.listeners.push(listener);

        // Return unsubscribe function
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    public isMobile(): boolean {
        return this.currentViewport.deviceType === 'mobile';
    }

    public isTablet(): boolean {
        return this.currentViewport.deviceType === 'tablet';
    }

    public isDesktop(): boolean {
        return this.currentViewport.deviceType === 'desktop';
    }

    public isTouchDevice(): boolean {
        return this.currentViewport.touchSupported;
    }

    public isPortrait(): boolean {
        return this.currentViewport.orientation === 'portrait';
    }

    public isLandscape(): boolean {
        return this.currentViewport.orientation === 'landscape';
    }
}

// Touch event handling utilities
export class TouchEventManager {
    private element: HTMLElement;
    private touchStartPos: { x: number; y: number } | null = null;
    private touchMoveThreshold = 10; // pixels

    constructor(element: HTMLElement) {
        this.element = element;
        this.setupTouchEvents();
    }

    private setupTouchEvents(): void {
        this.element.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.element.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.element.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false });
    }

    private handleTouchStart(event: TouchEvent): void {
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.touchStartPos = { x: touch.clientX, y: touch.clientY };
        }
    }

    private handleTouchMove(event: TouchEvent): void {
        if (this.touchStartPos && event.touches.length === 1) {
            const touch = event.touches[0];
            const deltaX = Math.abs(touch.clientX - this.touchStartPos.x);
            const deltaY = Math.abs(touch.clientY - this.touchStartPos.y);

            // Prevent scrolling if touch movement is minimal (likely a tap)
            if (deltaX < this.touchMoveThreshold && deltaY < this.touchMoveThreshold) {
                event.preventDefault();
            }
        }
    }

    private handleTouchEnd(event: TouchEvent): void {
        if (this.touchStartPos && event.changedTouches.length === 1) {
            const touch = event.changedTouches[0];
            const deltaX = Math.abs(touch.clientX - this.touchStartPos.x);
            const deltaY = Math.abs(touch.clientY - this.touchStartPos.y);

            // Trigger click event if movement was minimal
            if (deltaX < this.touchMoveThreshold && deltaY < this.touchMoveThreshold) {
                const clickEvent = new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    clientX: touch.clientX,
                    clientY: touch.clientY
                });
                this.element.dispatchEvent(clickEvent);
            }
        }

        this.touchStartPos = null;
    }

    public destroy(): void {
        this.element.removeEventListener('touchstart', this.handleTouchStart.bind(this));
        this.element.removeEventListener('touchmove', this.handleTouchMove.bind(this));
        this.element.removeEventListener('touchend', this.handleTouchEnd.bind(this));
    }
}

// PWA utilities
export class PWAManager {
    private deferredPrompt: any = null;
    private isInstalled = false;

    constructor() {
        this.setupPWAListeners();
        this.checkInstallStatus();
    }

    private setupPWAListeners(): void {
        // Listen for beforeinstallprompt event
        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            this.deferredPrompt = event;
        });

        // Listen for app installed event
        window.addEventListener('appinstalled', () => {
            this.isInstalled = true;
            this.deferredPrompt = null;
        });
    }

    private checkInstallStatus(): void {
        // Check if app is running in standalone mode
        if (window.matchMedia('(display-mode: standalone)').matches) {
            this.isInstalled = true;
        }

        // Check for iOS standalone mode
        if ((window.navigator as any).standalone === true) {
            this.isInstalled = true;
        }
    }

    public canInstall(): boolean {
        return this.deferredPrompt !== null && !this.isInstalled;
    }

    public isAppInstalled(): boolean {
        return this.isInstalled;
    }

    public async promptInstall(): Promise<boolean> {
        if (!this.canInstall()) {
            return false;
        }

        try {
            this.deferredPrompt.prompt();
            const choiceResult = await this.deferredPrompt.userChoice;

            if (choiceResult.outcome === 'accepted') {
                this.deferredPrompt = null;
                return true;
            }
        } catch (error) {
            console.error('Install prompt error:', error);
        }

        return false;
    }

    public getInstallInstructions(): { platform: string; instructions: string[] } {
        const userAgent = navigator.userAgent.toLowerCase();

        if (userAgent.includes('iphone') || userAgent.includes('ipad')) {
            return {
                platform: 'iOS',
                instructions: [
                    '1. 点击分享按钮 (□↗)',
                    '2. 选择"添加到主屏幕"',
                    '3. 点击"添加"确认'
                ]
            };
        } else if (userAgent.includes('android')) {
            return {
                platform: 'Android',
                instructions: [
                    '1. 点击浏览器菜单 (⋮)',
                    '2. 选择"添加到主屏幕"',
                    '3. 点击"添加"确认'
                ]
            };
        } else {
            return {
                platform: 'Desktop',
                instructions: [
                    '1. 点击地址栏的安装图标',
                    '2. 或使用浏览器菜单中的"安装应用"',
                    '3. 确认安装'
                ]
            };
        }
    }
}

// Responsive layout utilities
export function getResponsiveGameSize(viewport: ViewportInfo): { width: number; height: number } {
    const { width, height, deviceType } = viewport;

    switch (deviceType) {
        case 'mobile':
            return {
                width: Math.min(width - 40, 360),
                height: Math.min(height - 200, 480)
            };
        case 'tablet':
            return {
                width: Math.min(width - 80, 600),
                height: Math.min(height - 200, 600)
            };
        default: // desktop
            return {
                width: Math.min(width - 200, 800),
                height: Math.min(height - 200, 600)
            };
    }
}

export function getResponsiveFontSize(viewport: ViewportInfo, baseSize: number): number {
    const { deviceType } = viewport;

    switch (deviceType) {
        case 'mobile':
            return baseSize * 0.9;
        case 'tablet':
            return baseSize * 0.95;
        default:
            return baseSize;
    }
}

export function shouldUseBottomNavigation(viewport: ViewportInfo): boolean {
    return viewport.deviceType === 'mobile';
}

// Keyboard navigation utilities
export class KeyboardNavigationManager {
    private focusableElements: HTMLElement[] = [];
    private currentIndex = -1;

    constructor(container: HTMLElement) {
        this.updateFocusableElements(container);
        this.setupKeyboardListeners();
    }

    private updateFocusableElements(container: HTMLElement): void {
        const selector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        this.focusableElements = Array.from(container.querySelectorAll(selector))
            .filter(el => !el.hasAttribute('disabled') && this.isVisible(el)) as HTMLElement[];
    }

    private isVisible(element: HTMLElement): boolean {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    }

    private setupKeyboardListeners(): void {
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
    }

    private handleKeyDown(event: KeyboardEvent): void {
        switch (event.key) {
            case 'Tab':
                this.handleTabNavigation(event);
                break;
            case 'ArrowUp':
            case 'ArrowDown':
            case 'ArrowLeft':
            case 'ArrowRight':
                this.handleArrowNavigation(event);
                break;
            case 'Enter':
            case ' ':
                this.handleActivation(event);
                break;
            case 'Escape':
                this.handleEscape(event);
                break;
        }
    }

    private handleTabNavigation(event: KeyboardEvent): void {
        if (this.focusableElements.length === 0) return;

        event.preventDefault();

        if (event.shiftKey) {
            this.currentIndex = this.currentIndex <= 0
                ? this.focusableElements.length - 1
                : this.currentIndex - 1;
        } else {
            this.currentIndex = this.currentIndex >= this.focusableElements.length - 1
                ? 0
                : this.currentIndex + 1;
        }

        this.focusableElements[this.currentIndex]?.focus();
    }

    private handleArrowNavigation(event: KeyboardEvent): void {
        // Custom arrow key navigation logic
        // This can be extended based on specific layout needs
        const activeElement = document.activeElement as HTMLElement;
        if (!activeElement || !this.focusableElements.includes(activeElement)) return;

        event.preventDefault();

        const currentIndex = this.focusableElements.indexOf(activeElement);
        let nextIndex = currentIndex;

        switch (event.key) {
            case 'ArrowUp':
                nextIndex = Math.max(0, currentIndex - 1);
                break;
            case 'ArrowDown':
                nextIndex = Math.min(this.focusableElements.length - 1, currentIndex + 1);
                break;
            case 'ArrowLeft':
                nextIndex = Math.max(0, currentIndex - 1);
                break;
            case 'ArrowRight':
                nextIndex = Math.min(this.focusableElements.length - 1, currentIndex + 1);
                break;
        }

        this.focusableElements[nextIndex]?.focus();
    }

    private handleActivation(event: KeyboardEvent): void {
        const activeElement = document.activeElement as HTMLElement;
        if (!activeElement) return;

        // Trigger click for buttons and links
        if (activeElement.tagName === 'BUTTON' || activeElement.tagName === 'A') {
            event.preventDefault();
            activeElement.click();
        }
    }

    private handleEscape(event: KeyboardEvent): void {
        // Close modals, dropdowns, etc.
        const escapeEvent = new CustomEvent('escape-pressed', { bubbles: true });
        document.dispatchEvent(escapeEvent);
    }

    public updateContainer(container: HTMLElement): void {
        this.updateFocusableElements(container);
        this.currentIndex = -1;
    }

    public focusFirst(): void {
        if (this.focusableElements.length > 0) {
            this.currentIndex = 0;
            this.focusableElements[0].focus();
        }
    }

    public destroy(): void {
        document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    }
}

// Accessibility utilities
export function addAriaLabels(container: HTMLElement): void {
    // Add ARIA labels to interactive elements that don't have them
    const interactiveElements = container.querySelectorAll('button, a, input, select, textarea');

    interactiveElements.forEach((element) => {
        const el = element as HTMLElement;

        if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
            // Generate aria-label based on element content or context
            let label = '';

            if (el.textContent?.trim()) {
                label = el.textContent.trim();
            } else if (el.getAttribute('title')) {
                label = el.getAttribute('title')!;
            } else if (el.getAttribute('placeholder')) {
                label = el.getAttribute('placeholder')!;
            } else {
                // Generate generic label based on element type
                switch (el.tagName.toLowerCase()) {
                    case 'button':
                        label = 'Button';
                        break;
                    case 'a':
                        label = 'Link';
                        break;
                    case 'input':
                        label = `${(el as HTMLInputElement).type} input`;
                        break;
                    default:
                        label = 'Interactive element';
                }
            }

            if (label) {
                el.setAttribute('aria-label', label);
            }
        }
    });
}

// Validation function for responsive design
export function validateResponsiveDesign(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test viewport detection
        const viewportManager = new ViewportManager();
        const viewport = viewportManager.getViewport();

        if (!viewport.width || !viewport.height) {
            errors.push('Failed to detect viewport dimensions');
        }

        if (!['mobile', 'tablet', 'desktop'].includes(viewport.deviceType)) {
            errors.push('Invalid device type detected');
        }

        // Test PWA capabilities
        const pwaManager = new PWAManager();
        // PWA manager should initialize without errors

        // Test touch support detection
        const touchSupported = 'ontouchstart' in window;
        // This should not throw an error

        // Test responsive utilities
        const gameSize = getResponsiveGameSize(viewport);
        if (gameSize.width <= 0 || gameSize.height <= 0) {
            errors.push('Invalid responsive game size calculation');
        }

    } catch (error) {
        errors.push(`Responsive design validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Singleton instances
export const viewportManager = new ViewportManager();
export const pwaManager = new PWAManager();