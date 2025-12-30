// Comprehensive Error Handling and User Feedback System
import type { AppError, ToastMessage, ValidationResult } from './types';

export interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: any;
    errorId: string;
}

export interface LoadingState {
    isLoading: boolean;
    message?: string;
    progress?: number;
}

export interface NotificationOptions {
    duration?: number;
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
    showCloseButton?: boolean;
    persistent?: boolean;
}

// Error classification and handling
export class ErrorManager {
    private errorLog: AppError[] = [];
    private maxLogSize = 100;
    private listeners: Array<(error: AppError) => void> = [];

    public logError(
        type: AppError['type'],
        message: string,
        details?: any,
        source?: string
    ): AppError {
        const error: AppError = {
            type,
            message,
            details,
            timestamp: Date.now()
        };

        // Add to log
        this.errorLog.unshift(error);
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog = this.errorLog.slice(0, this.maxLogSize);
        }

        // Store in localStorage for persistence
        this.persistErrorLog();

        // Notify listeners
        this.notifyListeners(error);

        // Log to console in development
        if (process.env.NODE_ENV === 'development') {
            console.error(`[${type.toUpperCase()}] ${message}`, details);
        }

        return error;
    }

    private persistErrorLog(): void {
        try {
            const recentErrors = this.errorLog.slice(0, 20); // Keep only recent errors
            localStorage.setItem('eyecare_error_log', JSON.stringify(recentErrors));
        } catch (error) {
            // Ignore localStorage errors
        }
    }

    public getErrorLog(): AppError[] {
        return [...this.errorLog];
    }

    public clearErrorLog(): void {
        this.errorLog = [];
        try {
            localStorage.removeItem('eyecare_error_log');
        } catch (error) {
            // Ignore localStorage errors
        }
    }

    public addErrorListener(listener: (error: AppError) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    private notifyListeners(error: AppError): void {
        this.listeners.forEach(listener => {
            try {
                listener(error);
            } catch (err) {
                console.error('Error listener failed:', err);
            }
        });
    }

    // Load persisted errors on initialization
    public loadPersistedErrors(): void {
        try {
            const stored = localStorage.getItem('eyecare_error_log');
            if (stored) {
                const errors = JSON.parse(stored) as AppError[];
                this.errorLog = errors.filter(e => Date.now() - e.timestamp < 24 * 60 * 60 * 1000); // Keep only last 24h
            }
        } catch (error) {
            // Ignore parsing errors
        }
    }
}

// Storage error handling
export class StorageErrorHandler {
    public static handleStorageOperation<T>(
        operation: () => T,
        fallback: T,
        errorMessage: string
    ): T {
        try {
            return operation();
        } catch (error) {
            const errorManager = ErrorManager.getInstance();

            if (error instanceof DOMException) {
                if (error.code === DOMException.QUOTA_EXCEEDED_ERR) {
                    errorManager.logError('storage', 'Storage quota exceeded', { error });
                    ToastManager.getInstance().showToast({
                        type: 'error',
                        title: '存储空间不足',
                        message: '请清理浏览器数据或删除一些历史记录'
                    });
                } else if (error.code === DOMException.SECURITY_ERR) {
                    errorManager.logError('storage', 'Storage access denied', { error });
                    ToastManager.getInstance().showToast({
                        type: 'error',
                        title: '存储访问被拒绝',
                        message: '请检查浏览器隐私设置'
                    });
                } else {
                    errorManager.logError('storage', errorMessage, { error });
                    ToastManager.getInstance().showToast({
                        type: 'error',
                        title: '存储错误',
                        message: errorMessage
                    });
                }
            } else {
                errorManager.logError('storage', errorMessage, { error });
                ToastManager.getInstance().showToast({
                    type: 'error',
                    title: '操作失败',
                    message: errorMessage
                });
            }

            return fallback;
        }
    }

    public static isStorageAvailable(): boolean {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            return false;
        }
    }

    public static getStorageInfo(): {
        available: boolean;
        quota?: number;
        usage?: number;
        percentage?: number;
    } {
        const available = this.isStorageAvailable();

        if (!available) {
            return { available: false };
        }

        try {
            // Estimate storage usage
            let usage = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    usage += localStorage[key].length + key.length;
                }
            }

            // Most browsers have ~5-10MB localStorage limit
            const estimatedQuota = 5 * 1024 * 1024; // 5MB
            const percentage = (usage / estimatedQuota) * 100;

            return {
                available: true,
                quota: estimatedQuota,
                usage,
                percentage: Math.min(percentage, 100)
            };
        } catch (error) {
            return { available: true };
        }
    }
}

// Toast notification system
export class ToastManager {
    private static instance: ToastManager;
    private toasts: Map<string, ToastMessage> = new Map();
    private container: HTMLElement | null = null;
    private listeners: Array<(toasts: ToastMessage[]) => void> = [];

    public static getInstance(): ToastManager {
        if (!ToastManager.instance) {
            ToastManager.instance = new ToastManager();
        }
        return ToastManager.instance;
    }

    private constructor() {
        this.createContainer();
    }

    private createContainer(): void {
        if (typeof window === 'undefined') return;

        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        this.container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            pointer-events: none;
        `;
        document.body.appendChild(this.container);
    }

    public showToast(
        toast: Omit<ToastMessage, 'id'>,
        options: NotificationOptions = {}
    ): string {
        const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const fullToast: ToastMessage = {
            ...toast,
            id,
            duration: options.duration || this.getDefaultDuration(toast.type)
        };

        this.toasts.set(id, fullToast);
        this.renderToast(fullToast, options);
        this.notifyListeners();

        // Auto-remove toast
        if (!options.persistent) {
            setTimeout(() => {
                this.removeToast(id);
            }, fullToast.duration);
        }

        return id;
    }

    private getDefaultDuration(type: ToastMessage['type']): number {
        switch (type) {
            case 'error':
                return 8000;
            case 'warning':
                return 6000;
            case 'success':
                return 4000;
            case 'info':
            default:
                return 5000;
        }
    }

    private renderToast(toast: ToastMessage, options: NotificationOptions): void {
        if (!this.container) return;

        const toastElement = document.createElement('div');
        toastElement.id = `toast-${toast.id}`;
        toastElement.style.cssText = `
            background: ${this.getToastColor(toast.type)};
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            pointer-events: auto;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
            position: relative;
        `;

        const icon = this.getToastIcon(toast.type);
        const closeButton = options.showCloseButton !== false ?
            `<button onclick="window.toastManager?.removeToast('${toast.id}')" style="
                position: absolute;
                top: 8px;
                right: 8px;
                background: none;
                border: none;
                color: white;
                cursor: pointer;
                font-size: 16px;
                padding: 0;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            ">×</button>` : '';

        toastElement.innerHTML = `
            <div style="display: flex; align-items: flex-start; gap: 8px;">
                <span style="font-size: 18px; flex-shrink: 0;">${icon}</span>
                <div style="flex: 1; ${options.showCloseButton !== false ? 'padding-right: 24px;' : ''}">
                    <div style="font-weight: 600; margin-bottom: 4px;">${toast.title}</div>
                    <div style="font-size: 14px; opacity: 0.9;">${toast.message}</div>
                </div>
            </div>
            ${closeButton}
        `;

        // Add CSS animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        if (!document.head.querySelector('#toast-styles')) {
            style.id = 'toast-styles';
            document.head.appendChild(style);
        }

        this.container.appendChild(toastElement);

        // Make removeToast globally accessible for close button
        (window as any).toastManager = this;
    }

    private getToastColor(type: ToastMessage['type']): string {
        switch (type) {
            case 'success':
                return '#10b981';
            case 'error':
                return '#ef4444';
            case 'warning':
                return '#f59e0b';
            case 'info':
            default:
                return '#3b82f6';
        }
    }

    private getToastIcon(type: ToastMessage['type']): string {
        switch (type) {
            case 'success':
                return '✅';
            case 'error':
                return '❌';
            case 'warning':
                return '⚠️';
            case 'info':
            default:
                return 'ℹ️';
        }
    }

    public removeToast(id: string): void {
        const toastElement = document.getElementById(`toast-${id}`);
        if (toastElement) {
            toastElement.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                toastElement.remove();
            }, 300);
        }

        this.toasts.delete(id);
        this.notifyListeners();
    }

    public clearAllToasts(): void {
        this.toasts.clear();
        if (this.container) {
            this.container.innerHTML = '';
        }
        this.notifyListeners();
    }

    public getToasts(): ToastMessage[] {
        return Array.from(this.toasts.values());
    }

    public addListener(listener: (toasts: ToastMessage[]) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    private notifyListeners(): void {
        const toasts = this.getToasts();
        this.listeners.forEach(listener => {
            try {
                listener(toasts);
            } catch (error) {
                console.error('Toast listener error:', error);
            }
        });
    }
}

// Loading state management
export class LoadingManager {
    private static instance: LoadingManager;
    private loadingStates: Map<string, LoadingState> = new Map();
    private listeners: Array<(states: Map<string, LoadingState>) => void> = [];

    public static getInstance(): LoadingManager {
        if (!LoadingManager.instance) {
            LoadingManager.instance = new LoadingManager();
        }
        return LoadingManager.instance;
    }

    public setLoading(key: string, isLoading: boolean, message?: string, progress?: number): void {
        if (isLoading) {
            this.loadingStates.set(key, { isLoading, message, progress });
        } else {
            this.loadingStates.delete(key);
        }
        this.notifyListeners();
    }

    public isLoading(key?: string): boolean {
        if (key) {
            return this.loadingStates.get(key)?.isLoading || false;
        }
        return this.loadingStates.size > 0;
    }

    public getLoadingState(key: string): LoadingState | undefined {
        return this.loadingStates.get(key);
    }

    public getAllLoadingStates(): Map<string, LoadingState> {
        return new Map(this.loadingStates);
    }

    public addListener(listener: (states: Map<string, LoadingState>) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    private notifyListeners(): void {
        this.listeners.forEach(listener => {
            try {
                listener(new Map(this.loadingStates));
            } catch (error) {
                console.error('Loading listener error:', error);
            }
        });
    }
}

// Network error handling
export class NetworkErrorHandler {
    private retryAttempts: Map<string, number> = new Map();
    private maxRetries = 3;

    public async handleNetworkOperation<T>(
        operation: () => Promise<T>,
        operationId: string,
        options: {
            maxRetries?: number;
            retryDelay?: number;
            showToast?: boolean;
        } = {}
    ): Promise<T> {
        const maxRetries = options.maxRetries || this.maxRetries;
        const retryDelay = options.retryDelay || 1000;
        const showToast = options.showToast !== false;

        let lastError: Error;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const result = await operation();
                this.retryAttempts.delete(operationId);
                return result;
            } catch (error) {
                lastError = error as Error;

                if (attempt < maxRetries) {
                    this.retryAttempts.set(operationId, attempt + 1);

                    if (showToast) {
                        ToastManager.getInstance().showToast({
                            type: 'warning',
                            title: '网络错误',
                            message: `操作失败，正在重试 (${attempt + 1}/${maxRetries})`
                        });
                    }

                    await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
                } else {
                    this.retryAttempts.delete(operationId);

                    if (showToast) {
                        ToastManager.getInstance().showToast({
                            type: 'error',
                            title: '网络错误',
                            message: '操作失败，请检查网络连接后重试'
                        });
                    }

                    ErrorManager.getInstance().logError('network', 'Network operation failed', {
                        operationId,
                        attempts: maxRetries + 1,
                        error: lastError
                    });
                }
            }
        }

        throw lastError!;
    }

    public isRetrying(operationId: string): boolean {
        return this.retryAttempts.has(operationId);
    }

    public getRetryCount(operationId: string): number {
        return this.retryAttempts.get(operationId) || 0;
    }
}

// Error boundary utilities
export function createErrorBoundary(): {
    hasError: boolean;
    error: Error | null;
    resetError: () => void;
    captureError: (error: Error, errorInfo?: any) => void;
} {
    let state: ErrorBoundaryState = {
        hasError: false,
        error: null,
        errorInfo: null,
        errorId: ''
    };

    const resetError = () => {
        state = {
            hasError: false,
            error: null,
            errorInfo: null,
            errorId: ''
        };
    };

    const captureError = (error: Error, errorInfo?: any) => {
        const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        state = {
            hasError: true,
            error,
            errorInfo,
            errorId
        };

        // Log error
        ErrorManager.getInstance().logError('runtime', error.message, {
            stack: error.stack,
            errorInfo,
            errorId
        });

        // Show user-friendly error message
        ToastManager.getInstance().showToast({
            type: 'error',
            title: '应用错误',
            message: '应用遇到了一个错误，请刷新页面重试'
        });
    };

    return {
        get hasError() { return state.hasError; },
        get error() { return state.error; },
        resetError,
        captureError
    };
}

// Validation for error handling system
export function validateErrorHandling(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test error manager
        const errorManager = ErrorManager.getInstance();
        const testError = errorManager.logError('validation', 'Test error', { test: true });

        if (!testError.timestamp || !testError.message) {
            errors.push('Error manager failed to create proper error object');
        }

        // Test storage error handler
        const storageAvailable = StorageErrorHandler.isStorageAvailable();
        // This should not throw an error

        // Test toast manager
        const toastManager = ToastManager.getInstance();
        const toastId = toastManager.showToast({
            type: 'info',
            title: 'Test',
            message: 'Test message'
        });

        if (!toastId) {
            errors.push('Toast manager failed to create toast');
        }

        // Clean up test toast
        toastManager.removeToast(toastId);

        // Test loading manager
        const loadingManager = LoadingManager.getInstance();
        loadingManager.setLoading('test', true, 'Testing');

        if (!loadingManager.isLoading('test')) {
            errors.push('Loading manager failed to set loading state');
        }

        loadingManager.setLoading('test', false);

    } catch (error) {
        errors.push(`Error handling validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Singleton instances
ErrorManager.getInstance().loadPersistedErrors();

// Make error manager singleton
ErrorManager.getInstance = (() => {
    let instance: ErrorManager;
    return () => {
        if (!instance) {
            instance = new ErrorManager();
        }
        return instance;
    };
})();

export const errorManager = ErrorManager.getInstance();
export const toastManager = ToastManager.getInstance();
export const loadingManager = LoadingManager.getInstance();
export const networkErrorHandler = new NetworkErrorHandler();