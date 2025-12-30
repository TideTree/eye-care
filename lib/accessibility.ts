// Comprehensive Accessibility Features
import type { ValidationResult } from './types';

export interface AccessibilityOptions {
    enableScreenReader: boolean;
    enableKeyboardNavigation: boolean;
    enableHighContrast: boolean;
    enableReducedMotion: boolean;
    fontSize: 'small' | 'medium' | 'large' | 'extra-large';
    announceChanges: boolean;
}

export interface AriaLiveRegion {
    id: string;
    politeness: 'polite' | 'assertive' | 'off';
    atomic: boolean;
    relevant: string;
}

// Screen reader support
export class ScreenReaderManager {
    private liveRegions: Map<string, HTMLElement> = new Map();
    private announcements: string[] = [];

    constructor() {
        this.createLiveRegions();
    }

    private createLiveRegions(): void {
        if (typeof window === 'undefined') return;

        // Create polite live region for general announcements
        this.createLiveRegion('polite-announcements', {
            id: 'polite-announcements',
            politeness: 'polite',
            atomic: true,
            relevant: 'additions text'
        });

        // Create assertive live region for urgent announcements
        this.createLiveRegion('assertive-announcements', {
            id: 'assertive-announcements',
            politeness: 'assertive',
            atomic: true,
            relevant: 'additions text'
        });
    }

    private createLiveRegion(id: string, config: AriaLiveRegion): void {
        const region = document.createElement('div');
        region.id = config.id;
        region.setAttribute('aria-live', config.politeness);
        region.setAttribute('aria-atomic', config.atomic.toString());
        region.setAttribute('aria-relevant', config.relevant);
        region.style.cssText = `
            position: absolute;
            left: -10000px;
            width: 1px;
            height: 1px;
            overflow: hidden;
        `;

        document.body.appendChild(region);
        this.liveRegions.set(id, region);
    }

    public announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
        const regionId = priority === 'assertive' ? 'assertive-announcements' : 'polite-announcements';
        const region = this.liveRegions.get(regionId);

        if (region) {
            // Clear previous content and add new message
            region.textContent = '';
            setTimeout(() => {
                region.textContent = message;
            }, 100);

            // Keep track of announcements
            this.announcements.push(message);
            if (this.announcements.length > 10) {
                this.announcements = this.announcements.slice(-10);
            }
        }
    }

    public announcePageChange(pageName: string): void {
        this.announce(`Navigated to ${pageName}`, 'polite');
    }

    public announceGameStart(gameName: string): void {
        this.announce(`Starting ${gameName} training game`, 'polite');
    }

    public announceGameEnd(gameName: string, score: number, accuracy: number): void {
        this.announce(`${gameName} completed. Score: ${score}, Accuracy: ${accuracy}%`, 'polite');
    }

    public announceError(message: string): void {
        this.announce(`Error: ${message}`, 'assertive');
    }

    public announceSuccess(message: string): void {
        this.announce(`Success: ${message}`, 'polite');
    }

    public getRecentAnnouncements(): string[] {
        return [...this.announcements];
    }
}

// Keyboard navigation enhancement
export class KeyboardNavigationEnhancer {
    private focusableSelectors = [
        'button:not([disabled])',
        'a[href]',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
        '[role="button"]:not([disabled])',
        '[role="link"]',
        '[role="menuitem"]',
        '[role="tab"]'
    ].join(', ');

    private skipLinks: HTMLElement[] = [];

    constructor() {
        this.createSkipLinks();
        this.enhanceKeyboardNavigation();
    }

    private createSkipLinks(): void {
        if (typeof window === 'undefined') return;

        const skipLinksContainer = document.createElement('div');
        skipLinksContainer.id = 'skip-links';
        skipLinksContainer.style.cssText = `
            position: absolute;
            top: -40px;
            left: 6px;
            z-index: 10000;
        `;

        const skipToMain = this.createSkipLink('Skip to main content', '#main-content');
        const skipToNav = this.createSkipLink('Skip to navigation', '#main-navigation');

        skipLinksContainer.appendChild(skipToMain);
        skipLinksContainer.appendChild(skipToNav);

        document.body.insertBefore(skipLinksContainer, document.body.firstChild);
    }

    private createSkipLink(text: string, target: string): HTMLElement {
        const link = document.createElement('a');
        link.href = target;
        link.textContent = text;
        link.style.cssText = `
            position: absolute;
            top: -40px;
            left: 6px;
            background: #000;
            color: #fff;
            padding: 8px;
            text-decoration: none;
            border-radius: 4px;
            z-index: 10001;
            transition: top 0.3s;
        `;

        link.addEventListener('focus', () => {
            link.style.top = '6px';
        });

        link.addEventListener('blur', () => {
            link.style.top = '-40px';
        });

        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetElement = document.querySelector(target);
            if (targetElement) {
                (targetElement as HTMLElement).focus();
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        });

        this.skipLinks.push(link);
        return link;
    }

    private enhanceKeyboardNavigation(): void {
        document.addEventListener('keydown', this.handleKeyboardNavigation.bind(this));
    }

    private handleKeyboardNavigation(event: KeyboardEvent): void {
        // Handle escape key to close modals/dropdowns
        if (event.key === 'Escape') {
            this.handleEscapeKey();
        }

        // Handle arrow keys for custom navigation
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
            this.handleArrowKeys(event);
        }

        // Handle Enter and Space for activation
        if (event.key === 'Enter' || event.key === ' ') {
            this.handleActivationKeys(event);
        }
    }

    private handleEscapeKey(): void {
        // Close any open modals or dropdowns
        const modals = document.querySelectorAll('[role="dialog"][aria-hidden="false"]');
        modals.forEach(modal => {
            (modal as HTMLElement).setAttribute('aria-hidden', 'true');
            // Focus should return to the element that opened the modal
        });

        // Close dropdowns
        const dropdowns = document.querySelectorAll('[aria-expanded="true"]');
        dropdowns.forEach(dropdown => {
            (dropdown as HTMLElement).setAttribute('aria-expanded', 'false');
        });
    }

    private handleArrowKeys(event: KeyboardEvent): void {
        const activeElement = document.activeElement as HTMLElement;
        if (!activeElement) return;

        // Handle arrow navigation in specific contexts
        const role = activeElement.getAttribute('role');
        const parent = activeElement.closest('[role="menu"], [role="tablist"], [role="grid"]');

        if (parent) {
            event.preventDefault();
            this.navigateInContainer(parent as HTMLElement, event.key, activeElement);
        }
    }

    private navigateInContainer(container: HTMLElement, key: string, currentElement: HTMLElement): void {
        const focusableElements = Array.from(container.querySelectorAll(this.focusableSelectors)) as HTMLElement[];
        const currentIndex = focusableElements.indexOf(currentElement);

        if (currentIndex === -1) return;

        let nextIndex = currentIndex;

        switch (key) {
            case 'ArrowUp':
                nextIndex = currentIndex > 0 ? currentIndex - 1 : focusableElements.length - 1;
                break;
            case 'ArrowDown':
                nextIndex = currentIndex < focusableElements.length - 1 ? currentIndex + 1 : 0;
                break;
            case 'ArrowLeft':
                nextIndex = currentIndex > 0 ? currentIndex - 1 : focusableElements.length - 1;
                break;
            case 'ArrowRight':
                nextIndex = currentIndex < focusableElements.length - 1 ? currentIndex + 1 : 0;
                break;
        }

        focusableElements[nextIndex]?.focus();
    }

    private handleActivationKeys(event: KeyboardEvent): void {
        const activeElement = document.activeElement as HTMLElement;
        if (!activeElement) return;

        const role = activeElement.getAttribute('role');

        // Handle custom interactive elements
        if (role === 'button' || role === 'link' || role === 'menuitem') {
            event.preventDefault();
            activeElement.click();
        }
    }

    public getFocusableElements(container: HTMLElement = document.body): HTMLElement[] {
        return Array.from(container.querySelectorAll(this.focusableSelectors)) as HTMLElement[];
    }

    public trapFocus(container: HTMLElement): () => void {
        const focusableElements = this.getFocusableElements(container);
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        const handleTabKey = (event: KeyboardEvent) => {
            if (event.key !== 'Tab') return;

            if (event.shiftKey) {
                if (document.activeElement === firstElement) {
                    event.preventDefault();
                    lastElement?.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    event.preventDefault();
                    firstElement?.focus();
                }
            }
        };

        container.addEventListener('keydown', handleTabKey);

        // Focus first element
        firstElement?.focus();

        // Return cleanup function
        return () => {
            container.removeEventListener('keydown', handleTabKey);
        };
    }
}

// ARIA label management
export class AriaLabelManager {
    private labelMap: Map<string, string> = new Map();

    public addAriaLabels(container: HTMLElement): void {
        const elements = container.querySelectorAll('button, a, input, select, textarea, [role]');

        elements.forEach((element) => {
            const el = element as HTMLElement;
            this.ensureAriaLabel(el);
        });
    }

    private ensureAriaLabel(element: HTMLElement): void {
        // Skip if already has aria-label or aria-labelledby
        if (element.getAttribute('aria-label') || element.getAttribute('aria-labelledby')) {
            return;
        }

        let label = this.generateLabel(element);

        if (label) {
            element.setAttribute('aria-label', label);
            this.labelMap.set(element.id || this.generateId(element), label);
        }
    }

    private generateLabel(element: HTMLElement): string {
        // Try to get label from various sources
        let label = '';

        // 1. Text content
        if (element.textContent?.trim()) {
            label = element.textContent.trim();
        }
        // 2. Title attribute
        else if (element.getAttribute('title')) {
            label = element.getAttribute('title')!;
        }
        // 3. Placeholder for inputs
        else if (element.tagName === 'INPUT' && element.getAttribute('placeholder')) {
            label = element.getAttribute('placeholder')!;
        }
        // 4. Alt text for images
        else if (element.tagName === 'IMG' && element.getAttribute('alt')) {
            label = element.getAttribute('alt')!;
        }
        // 5. Associated label
        else if (element.tagName === 'INPUT') {
            const associatedLabel = document.querySelector(`label[for="${element.id}"]`);
            if (associatedLabel) {
                label = associatedLabel.textContent?.trim() || '';
            }
        }
        // 6. Role-based labels
        else {
            label = this.getRoleBasedLabel(element);
        }

        return label;
    }

    private getRoleBasedLabel(element: HTMLElement): string {
        const role = element.getAttribute('role') || element.tagName.toLowerCase();

        switch (role) {
            case 'button':
                return 'Button';
            case 'link':
            case 'a':
                return 'Link';
            case 'input':
                const type = (element as HTMLInputElement).type;
                return `${type} input`;
            case 'select':
                return 'Select dropdown';
            case 'textarea':
                return 'Text area';
            case 'tab':
                return 'Tab';
            case 'menuitem':
                return 'Menu item';
            case 'dialog':
                return 'Dialog';
            default:
                return 'Interactive element';
        }
    }

    private generateId(element: HTMLElement): string {
        if (element.id) return element.id;

        const id = `aria-element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        element.id = id;
        return id;
    }

    public updateLabel(elementId: string, newLabel: string): void {
        const element = document.getElementById(elementId);
        if (element) {
            element.setAttribute('aria-label', newLabel);
            this.labelMap.set(elementId, newLabel);
        }
    }

    public getLabel(elementId: string): string | undefined {
        return this.labelMap.get(elementId);
    }
}

// High contrast mode support
export class HighContrastManager {
    private isHighContrast = false;
    private originalStyles: Map<HTMLElement, string> = new Map();

    constructor() {
        this.detectSystemPreference();
    }

    private detectSystemPreference(): void {
        if (typeof window === 'undefined') return;

        // Check for system high contrast preference
        const mediaQuery = window.matchMedia('(prefers-contrast: high)');
        this.isHighContrast = mediaQuery.matches;

        mediaQuery.addEventListener('change', (e) => {
            this.isHighContrast = e.matches;
            this.applyHighContrast(this.isHighContrast);
        });

        // Check for Windows high contrast mode
        if (window.matchMedia('(-ms-high-contrast: active)').matches) {
            this.isHighContrast = true;
        }
    }

    public enableHighContrast(enable: boolean = true): void {
        this.isHighContrast = enable;
        this.applyHighContrast(enable);
    }

    private applyHighContrast(enable: boolean): void {
        if (enable) {
            this.addHighContrastStyles();
        } else {
            this.removeHighContrastStyles();
        }
    }

    private addHighContrastStyles(): void {
        const styleId = 'high-contrast-styles';
        let styleElement = document.getElementById(styleId) as HTMLStyleElement;

        if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = styleId;
            document.head.appendChild(styleElement);
        }

        styleElement.textContent = `
            /* High contrast styles */
            * {
                background-color: black !important;
                color: white !important;
                border-color: white !important;
            }
            
            a, button, [role="button"] {
                background-color: black !important;
                color: yellow !important;
                border: 2px solid yellow !important;
            }
            
            a:hover, button:hover, [role="button"]:hover,
            a:focus, button:focus, [role="button"]:focus {
                background-color: yellow !important;
                color: black !important;
            }
            
            input, select, textarea {
                background-color: white !important;
                color: black !important;
                border: 2px solid white !important;
            }
            
            input:focus, select:focus, textarea:focus {
                outline: 3px solid yellow !important;
            }
            
            img {
                filter: contrast(200%) brightness(150%) !important;
            }
            
            .success {
                color: lime !important;
            }
            
            .error {
                color: red !important;
            }
            
            .warning {
                color: orange !important;
            }
        `;
    }

    private removeHighContrastStyles(): void {
        const styleElement = document.getElementById('high-contrast-styles');
        if (styleElement) {
            styleElement.remove();
        }
    }

    public isEnabled(): boolean {
        return this.isHighContrast;
    }
}

// Reduced motion support
export class ReducedMotionManager {
    private prefersReducedMotion = false;

    constructor() {
        this.detectSystemPreference();
    }

    private detectSystemPreference(): void {
        if (typeof window === 'undefined') return;

        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        this.prefersReducedMotion = mediaQuery.matches;

        mediaQuery.addEventListener('change', (e) => {
            this.prefersReducedMotion = e.matches;
            this.applyReducedMotion(this.prefersReducedMotion);
        });
    }

    public enableReducedMotion(enable: boolean = true): void {
        this.prefersReducedMotion = enable;
        this.applyReducedMotion(enable);
    }

    private applyReducedMotion(enable: boolean): void {
        const styleId = 'reduced-motion-styles';
        let styleElement = document.getElementById(styleId) as HTMLStyleElement;

        if (enable) {
            if (!styleElement) {
                styleElement = document.createElement('style');
                styleElement.id = styleId;
                document.head.appendChild(styleElement);
            }

            styleElement.textContent = `
                /* Reduced motion styles */
                *, *::before, *::after {
                    animation-duration: 0.01ms !important;
                    animation-iteration-count: 1 !important;
                    transition-duration: 0.01ms !important;
                    scroll-behavior: auto !important;
                }
            `;
        } else {
            if (styleElement) {
                styleElement.remove();
            }
        }
    }

    public isEnabled(): boolean {
        return this.prefersReducedMotion;
    }
}

// Font size management
export class FontSizeManager {
    private currentSize: AccessibilityOptions['fontSize'] = 'medium';
    private baseSize = 16; // Base font size in pixels

    public setFontSize(size: AccessibilityOptions['fontSize']): void {
        this.currentSize = size;
        this.applyFontSize(size);
    }

    private applyFontSize(size: AccessibilityOptions['fontSize']): void {
        const multipliers = {
            'small': 0.875,
            'medium': 1,
            'large': 1.125,
            'extra-large': 1.25
        };

        const multiplier = multipliers[size];
        const newSize = this.baseSize * multiplier;

        document.documentElement.style.fontSize = `${newSize}px`;
    }

    public getCurrentSize(): AccessibilityOptions['fontSize'] {
        return this.currentSize;
    }
}

// Main accessibility manager
export class AccessibilityManager {
    private screenReader: ScreenReaderManager;
    private keyboardNav: KeyboardNavigationEnhancer;
    private ariaLabels: AriaLabelManager;
    private highContrast: HighContrastManager;
    private reducedMotion: ReducedMotionManager;
    private fontSize: FontSizeManager;
    private options: AccessibilityOptions;

    constructor(options: Partial<AccessibilityOptions> = {}) {
        this.options = {
            enableScreenReader: true,
            enableKeyboardNavigation: true,
            enableHighContrast: false,
            enableReducedMotion: false,
            fontSize: 'medium',
            announceChanges: true,
            ...options
        };

        this.screenReader = new ScreenReaderManager();
        this.keyboardNav = new KeyboardNavigationEnhancer();
        this.ariaLabels = new AriaLabelManager();
        this.highContrast = new HighContrastManager();
        this.reducedMotion = new ReducedMotionManager();
        this.fontSize = new FontSizeManager();

        this.applyOptions();
    }

    private applyOptions(): void {
        if (this.options.enableHighContrast) {
            this.highContrast.enableHighContrast(true);
        }

        if (this.options.enableReducedMotion) {
            this.reducedMotion.enableReducedMotion(true);
        }

        this.fontSize.setFontSize(this.options.fontSize);
    }

    public updateOptions(newOptions: Partial<AccessibilityOptions>): void {
        this.options = { ...this.options, ...newOptions };
        this.applyOptions();
    }

    public getOptions(): AccessibilityOptions {
        return { ...this.options };
    }

    public announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
        if (this.options.announceChanges) {
            this.screenReader.announce(message, priority);
        }
    }

    public enhanceElement(element: HTMLElement): void {
        this.ariaLabels.addAriaLabels(element);
    }

    public trapFocus(container: HTMLElement): () => void {
        return this.keyboardNav.trapFocus(container);
    }

    public getScreenReader(): ScreenReaderManager {
        return this.screenReader;
    }

    public getKeyboardNav(): KeyboardNavigationEnhancer {
        return this.keyboardNav;
    }
}

// Validation function
export function validateAccessibility(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test screen reader manager
        const screenReader = new ScreenReaderManager();
        screenReader.announce('Test announcement');

        // Test keyboard navigation
        const keyboardNav = new KeyboardNavigationEnhancer();
        const focusableElements = keyboardNav.getFocusableElements();
        // Should not throw an error

        // Test ARIA label manager
        const ariaManager = new AriaLabelManager();
        const testDiv = document.createElement('div');
        testDiv.innerHTML = '<button>Test</button>';
        ariaManager.addAriaLabels(testDiv);

        // Test high contrast manager
        const highContrast = new HighContrastManager();
        highContrast.enableHighContrast(false); // Should not throw

        // Test reduced motion manager
        const reducedMotion = new ReducedMotionManager();
        reducedMotion.enableReducedMotion(false); // Should not throw

        // Test font size manager
        const fontSize = new FontSizeManager();
        fontSize.setFontSize('medium'); // Should not throw

    } catch (error) {
        errors.push(`Accessibility validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Export singleton instance
export const accessibilityManager = new AccessibilityManager();