// Performance Optimization and Monitoring
import type { ValidationResult } from './types';

export interface PerformanceMetrics {
    loadTime: number;
    renderTime: number;
    memoryUsage: number;
    fps: number;
    bundleSize: number;
    cacheHitRate: number;
}

export interface OptimizationConfig {
    enableLazyLoading: boolean;
    enableCodeSplitting: boolean;
    enableImageOptimization: boolean;
    enableCaching: boolean;
    targetFPS: number;
    maxMemoryUsage: number; // MB
}

// Performance monitoring
export class PerformanceMonitor {
    private metrics: PerformanceMetrics[] = [];
    private observers: PerformanceObserver[] = [];
    private animationFrameId: number | null = null;
    private fpsCounter = 0;
    private lastFPSTime = 0;

    constructor() {
        this.setupPerformanceObservers();
        this.startFPSMonitoring();
    }

    private setupPerformanceObservers(): void {
        if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

        // Monitor navigation timing
        try {
            const navObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    if (entry.entryType === 'navigation') {
                        const navEntry = entry as PerformanceNavigationTiming;
                        this.recordLoadTime(navEntry);
                    }
                });
            });
            navObserver.observe({ entryTypes: ['navigation'] });
            this.observers.push(navObserver);
        } catch (error) {
            console.warn('Navigation timing observer not supported');
        }

        // Monitor paint timing
        try {
            const paintObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    if (entry.name === 'first-contentful-paint') {
                        this.recordRenderTime(entry.startTime);
                    }
                });
            });
            paintObserver.observe({ entryTypes: ['paint'] });
            this.observers.push(paintObserver);
        } catch (error) {
            console.warn('Paint timing observer not supported');
        }

        // Monitor memory usage
        this.startMemoryMonitoring();
    }

    private recordLoadTime(entry: PerformanceNavigationTiming): void {
        const loadTime = entry.loadEventEnd - entry.navigationStart;
        console.log(`Page load time: ${loadTime}ms`);
    }

    private recordRenderTime(time: number): void {
        console.log(`First contentful paint: ${time}ms`);
    }

    private startMemoryMonitoring(): void {
        if ('memory' in performance) {
            setInterval(() => {
                const memory = (performance as any).memory;
                const memoryUsage = memory.usedJSHeapSize / (1024 * 1024); // MB

                if (memoryUsage > 100) { // Alert if over 100MB
                    console.warn(`High memory usage: ${memoryUsage.toFixed(2)}MB`);
                }
            }, 10000); // Check every 10 seconds
        }
    }

    private startFPSMonitoring(): void {
        const measureFPS = (timestamp: number) => {
            if (this.lastFPSTime === 0) {
                this.lastFPSTime = timestamp;
            }

            const delta = timestamp - this.lastFPSTime;
            if (delta >= 1000) { // Calculate FPS every second
                const fps = Math.round((this.fpsCounter * 1000) / delta);

                if (fps < 30) {
                    console.warn(`Low FPS detected: ${fps}`);
                }

                this.fpsCounter = 0;
                this.lastFPSTime = timestamp;
            }

            this.fpsCounter++;
            this.animationFrameId = requestAnimationFrame(measureFPS);
        };

        this.animationFrameId = requestAnimationFrame(measureFPS);
    }

    public getCurrentMetrics(): Partial<PerformanceMetrics> {
        const metrics: Partial<PerformanceMetrics> = {};

        // Get navigation timing
        if ('performance' in window && performance.timing) {
            const timing = performance.timing;
            metrics.loadTime = timing.loadEventEnd - timing.navigationStart;
        }

        // Get memory usage
        if ('memory' in performance) {
            const memory = (performance as any).memory;
            metrics.memoryUsage = memory.usedJSHeapSize / (1024 * 1024);
        }

        return metrics;
    }

    public destroy(): void {
        this.observers.forEach(observer => observer.disconnect());
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
    }
}

// Lazy loading utilities
export class LazyLoader {
    private intersectionObserver: IntersectionObserver | null = null;
    private loadedElements = new Set<Element>();

    constructor() {
        this.setupIntersectionObserver();
    }

    private setupIntersectionObserver(): void {
        if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

        this.intersectionObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && !this.loadedElements.has(entry.target)) {
                        this.loadElement(entry.target);
                        this.loadedElements.add(entry.target);
                    }
                });
            },
            {
                rootMargin: '50px' // Start loading 50px before element comes into view
            }
        );
    }

    private loadElement(element: Element): void {
        const htmlElement = element as HTMLElement;

        // Load images
        if (htmlElement.tagName === 'IMG') {
            const img = htmlElement as HTMLImageElement;
            const dataSrc = img.getAttribute('data-src');
            if (dataSrc) {
                img.src = dataSrc;
                img.removeAttribute('data-src');
            }
        }

        // Load components
        const componentName = htmlElement.getAttribute('data-lazy-component');
        if (componentName) {
            this.loadComponent(componentName, htmlElement);
        }
    }

    private async loadComponent(componentName: string, element: HTMLElement): Promise<void> {
        try {
            // Dynamic import for code splitting
            const module = await import(`../components/${componentName}`);
            const Component = module.default || module[componentName];

            // This would be handled by the React framework in a real implementation
            console.log(`Loaded component: ${componentName}`);
        } catch (error) {
            console.error(`Failed to load component ${componentName}:`, error);
        }
    }

    public observe(element: Element): void {
        if (this.intersectionObserver) {
            this.intersectionObserver.observe(element);
        }
    }

    public unobserve(element: Element): void {
        if (this.intersectionObserver) {
            this.intersectionObserver.unobserve(element);
        }
    }

    public destroy(): void {
        if (this.intersectionObserver) {
            this.intersectionObserver.disconnect();
        }
    }
}

// Image optimization
export class ImageOptimizer {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;

    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d')!;
    }

    public async optimizeImage(
        imageUrl: string,
        options: {
            maxWidth?: number;
            maxHeight?: number;
            quality?: number;
            format?: 'jpeg' | 'webp' | 'png';
        } = {}
    ): Promise<string> {
        const {
            maxWidth = 800,
            maxHeight = 600,
            quality = 0.8,
            format = 'jpeg'
        } = options;

        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';

            img.onload = () => {
                // Calculate new dimensions
                let { width, height } = this.calculateDimensions(
                    img.width,
                    img.height,
                    maxWidth,
                    maxHeight
                );

                // Set canvas size
                this.canvas.width = width;
                this.canvas.height = height;

                // Draw and compress
                this.ctx.drawImage(img, 0, 0, width, height);

                const mimeType = `image/${format}`;
                const optimizedDataUrl = this.canvas.toDataURL(mimeType, quality);

                resolve(optimizedDataUrl);
            };

            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = imageUrl;
        });
    }

    private calculateDimensions(
        originalWidth: number,
        originalHeight: number,
        maxWidth: number,
        maxHeight: number
    ): { width: number; height: number } {
        let width = originalWidth;
        let height = originalHeight;

        // Scale down if necessary
        if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
        }

        if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
        }

        return { width: Math.round(width), height: Math.round(height) };
    }

    public async createWebPVersion(imageUrl: string): Promise<string | null> {
        if (!this.supportsWebP()) {
            return null;
        }

        try {
            return await this.optimizeImage(imageUrl, { format: 'webp', quality: 0.8 });
        } catch (error) {
            console.error('WebP conversion failed:', error);
            return null;
        }
    }

    private supportsWebP(): boolean {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    }
}

// Caching system
export class CacheManager {
    private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
    private maxSize = 100; // Maximum number of cached items

    public set(key: string, data: any, ttlMinutes: number = 60): void {
        // Remove oldest items if cache is full
        if (this.cache.size >= this.maxSize) {
            const oldestKey = this.cache.keys().next().value;
            this.cache.delete(oldestKey);
        }

        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl: ttlMinutes * 60 * 1000 // Convert to milliseconds
        });
    }

    public get(key: string): any | null {
        const item = this.cache.get(key);

        if (!item) {
            return null;
        }

        // Check if item has expired
        if (Date.now() - item.timestamp > item.ttl) {
            this.cache.delete(key);
            return null;
        }

        return item.data;
    }

    public has(key: string): boolean {
        return this.get(key) !== null;
    }

    public delete(key: string): void {
        this.cache.delete(key);
    }

    public clear(): void {
        this.cache.clear();
    }

    public getStats(): { size: number; hitRate: number } {
        // This would track hit/miss ratio in a real implementation
        return {
            size: this.cache.size,
            hitRate: 0.85 // Placeholder
        };
    }
}

// Bundle analyzer (for development)
export class BundleAnalyzer {
    public static analyzeBundleSize(): Promise<{ totalSize: number; chunks: any[] }> {
        // This would integrate with webpack-bundle-analyzer in a real implementation
        return Promise.resolve({
            totalSize: 2.5 * 1024 * 1024, // 2.5MB placeholder
            chunks: []
        });
    }

    public static getLoadingPriorities(): { critical: string[]; deferred: string[] } {
        return {
            critical: [
                'main.js',
                'vendor.js',
                'styles.css'
            ],
            deferred: [
                'games.js',
                'diagnostics.js',
                'charts.js'
            ]
        };
    }
}

// Animation performance optimizer
export class AnimationOptimizer {
    private runningAnimations = new Set<number>();
    private frameCallbacks = new Map<number, () => void>();

    public requestOptimizedFrame(callback: () => void): number {
        const id = requestAnimationFrame(() => {
            this.runningAnimations.delete(id);
            callback();
        });

        this.runningAnimations.add(id);
        this.frameCallbacks.set(id, callback);

        return id;
    }

    public cancelOptimizedFrame(id: number): void {
        cancelAnimationFrame(id);
        this.runningAnimations.delete(id);
        this.frameCallbacks.delete(id);
    }

    public pauseAllAnimations(): void {
        this.runningAnimations.forEach(id => {
            cancelAnimationFrame(id);
        });
        // Keep callbacks for resuming
    }

    public resumeAllAnimations(): void {
        this.frameCallbacks.forEach((callback, id) => {
            if (this.runningAnimations.has(id)) {
                this.requestOptimizedFrame(callback);
            }
        });
    }

    public getActiveAnimationCount(): number {
        return this.runningAnimations.size;
    }
}

// Main performance optimizer
export class PerformanceOptimizer {
    private monitor: PerformanceMonitor;
    private lazyLoader: LazyLoader;
    private imageOptimizer: ImageOptimizer;
    private cacheManager: CacheManager;
    private animationOptimizer: AnimationOptimizer;
    private config: OptimizationConfig;

    constructor(config: Partial<OptimizationConfig> = {}) {
        this.config = {
            enableLazyLoading: true,
            enableCodeSplitting: true,
            enableImageOptimization: true,
            enableCaching: true,
            targetFPS: 60,
            maxMemoryUsage: 100,
            ...config
        };

        this.monitor = new PerformanceMonitor();
        this.lazyLoader = new LazyLoader();
        this.imageOptimizer = new ImageOptimizer();
        this.cacheManager = new CacheManager();
        this.animationOptimizer = new AnimationOptimizer();

        this.setupOptimizations();
    }

    private setupOptimizations(): void {
        // Setup lazy loading for images
        if (this.config.enableLazyLoading) {
            document.querySelectorAll('img[data-src]').forEach(img => {
                this.lazyLoader.observe(img);
            });
        }

        // Setup performance monitoring alerts
        this.setupPerformanceAlerts();
    }

    private setupPerformanceAlerts(): void {
        setInterval(() => {
            const metrics = this.monitor.getCurrentMetrics();

            if (metrics.memoryUsage && metrics.memoryUsage > this.config.maxMemoryUsage) {
                console.warn(`Memory usage high: ${metrics.memoryUsage.toFixed(2)}MB`);
                this.triggerGarbageCollection();
            }

            const animationCount = this.animationOptimizer.getActiveAnimationCount();
            if (animationCount > 10) {
                console.warn(`High animation count: ${animationCount}`);
            }
        }, 5000);
    }

    private triggerGarbageCollection(): void {
        // Clear caches
        this.cacheManager.clear();

        // Pause non-critical animations
        if (this.animationOptimizer.getActiveAnimationCount() > 5) {
            this.animationOptimizer.pauseAllAnimations();
            setTimeout(() => {
                this.animationOptimizer.resumeAllAnimations();
            }, 1000);
        }
    }

    public async optimizeForDevice(): Promise<void> {
        const deviceMemory = (navigator as any).deviceMemory || 4; // GB
        const connection = (navigator as any).connection;

        // Adjust settings based on device capabilities
        if (deviceMemory < 4) {
            this.config.maxMemoryUsage = 50;
            this.config.targetFPS = 30;
        }

        if (connection && connection.effectiveType === 'slow-2g') {
            this.config.enableImageOptimization = true;
            // Reduce image quality for slow connections
        }
    }

    public getPerformanceReport(): {
        metrics: Partial<PerformanceMetrics>;
        recommendations: string[];
    } {
        const metrics = this.monitor.getCurrentMetrics();
        const recommendations: string[] = [];

        if (metrics.loadTime && metrics.loadTime > 3000) {
            recommendations.push('Consider code splitting to reduce initial bundle size');
        }

        if (metrics.memoryUsage && metrics.memoryUsage > 50) {
            recommendations.push('High memory usage detected, consider optimizing data structures');
        }

        const cacheStats = this.cacheManager.getStats();
        if (cacheStats.hitRate < 0.7) {
            recommendations.push('Low cache hit rate, consider caching more frequently accessed data');
        }

        return { metrics, recommendations };
    }

    public destroy(): void {
        this.monitor.destroy();
        this.lazyLoader.destroy();
    }
}

// Lighthouse score optimizer
export class LighthouseOptimizer {
    public static getOptimizationChecklist(): {
        performance: string[];
        accessibility: string[];
        bestPractices: string[];
        seo: string[];
    } {
        return {
            performance: [
                'Minimize main-thread blocking time',
                'Eliminate render-blocking resources',
                'Properly size images',
                'Use efficient cache policies',
                'Minimize unused JavaScript',
                'Use modern image formats (WebP)',
                'Preload key requests',
                'Avoid enormous network payloads'
            ],
            accessibility: [
                'Ensure all images have alt text',
                'Add ARIA labels to interactive elements',
                'Maintain proper color contrast ratios',
                'Ensure keyboard navigation works',
                'Use semantic HTML elements',
                'Provide skip links for navigation'
            ],
            bestPractices: [
                'Use HTTPS for all resources',
                'Avoid deprecated APIs',
                'Use passive event listeners',
                'Avoid document.write()',
                'Include proper meta tags',
                'Use CSP headers'
            ],
            seo: [
                'Include meta description',
                'Use descriptive page titles',
                'Ensure text remains visible during webfont load',
                'Use structured data markup',
                'Include canonical URLs',
                'Optimize for mobile devices'
            ]
        };
    }

    public static async measurePerformance(): Promise<{
        fcp: number;
        lcp: number;
        cls: number;
        fid: number;
        ttfb: number;
    }> {
        // This would integrate with web-vitals library in a real implementation
        return {
            fcp: 1200, // First Contentful Paint
            lcp: 2100, // Largest Contentful Paint
            cls: 0.05, // Cumulative Layout Shift
            fid: 50,   // First Input Delay
            ttfb: 200  // Time to First Byte
        };
    }
}

// Validation function
export function validatePerformanceOptimization(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test performance monitor
        const monitor = new PerformanceMonitor();
        const metrics = monitor.getCurrentMetrics();
        monitor.destroy();

        // Test lazy loader
        const lazyLoader = new LazyLoader();
        lazyLoader.destroy();

        // Test image optimizer
        const imageOptimizer = new ImageOptimizer();
        // Should not throw an error

        // Test cache manager
        const cacheManager = new CacheManager();
        cacheManager.set('test', 'data', 1);
        const cached = cacheManager.get('test');
        if (cached !== 'data') {
            errors.push('Cache manager failed to store/retrieve data');
        }

        // Test animation optimizer
        const animationOptimizer = new AnimationOptimizer();
        const frameId = animationOptimizer.requestOptimizedFrame(() => { });
        animationOptimizer.cancelOptimizedFrame(frameId);

    } catch (error) {
        errors.push(`Performance optimization validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Export singleton instances
export const performanceOptimizer = new PerformanceOptimizer();
export const cacheManager = new CacheManager();
export const animationOptimizer = new AnimationOptimizer();