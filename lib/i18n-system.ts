// Internationalization System for EyeCare Pro
import type { Language, ValidationResult } from './types';

// Storage key
const LANGUAGE_KEY = 'eyecare_language';

// Translation dictionary
export const TRANSLATIONS = {
    // Navigation
    'nav.home': {
        en: 'Home',
        zh: '首页'
    },
    'nav.training': {
        en: 'Training',
        zh: '训练'
    },
    'nav.tests': {
        en: 'Tests',
        zh: '测试'
    },
    'nav.progress': {
        en: 'Progress',
        zh: '进度'
    },
    'nav.knowledge': {
        en: 'Knowledge',
        zh: '知识库'
    },
    'nav.settings': {
        en: 'Settings',
        zh: '设置'
    },

    // Common actions
    'action.start': {
        en: 'Start',
        zh: '开始'
    },
    'action.stop': {
        en: 'Stop',
        zh: '停止'
    },
    'action.pause': {
        en: 'Pause',
        zh: '暂停'
    },
    'action.resume': {
        en: 'Resume',
        zh: '继续'
    },
    'action.save': {
        en: 'Save',
        zh: '保存'
    },
    'action.cancel': {
        en: 'Cancel',
        zh: '取消'
    },
    'action.confirm': {
        en: 'Confirm',
        zh: '确认'
    },
    'action.retry': {
        en: 'Retry',
        zh: '重试'
    },
    'action.download': {
        en: 'Download',
        zh: '下载'
    },
    'action.upload': {
        en: 'Upload',
        zh: '上传'
    },

    // Status messages
    'status.loading': {
        en: 'Loading...',
        zh: '加载中...'
    },
    'status.saving': {
        en: 'Saving...',
        zh: '保存中...'
    },
    'status.complete': {
        en: 'Complete',
        zh: '完成'
    },
    'status.error': {
        en: 'Error',
        zh: '错误'
    },
    'status.success': {
        en: 'Success',
        zh: '成功'
    },

    // Training games
    'game.gabor.name': {
        en: 'Gabor Patch Training',
        zh: 'Gabor斑块训练'
    },
    'game.gabor.description': {
        en: 'Improve visual acuity with orientation discrimination',
        zh: '通过方向辨别提升视觉敏锐度'
    },
    'game.mot.name': {
        en: 'Multiple Object Tracking',
        zh: '多目标追踪'
    },
    'game.mot.description': {
        en: 'Enhance attention and tracking abilities',
        zh: '增强注意力和追踪能力'
    },
    'game.contrast.name': {
        en: 'Contrast Sensitivity',
        zh: '对比敏感度'
    },
    'game.contrast.description': {
        en: 'Train contrast detection capabilities',
        zh: '训练对比度检测能力'
    },
    'game.vernier.name': {
        en: 'Vernier Acuity',
        zh: '游标视力'
    },
    'game.vernier.description': {
        en: 'Improve fine spatial discrimination',
        zh: '提升精细空间辨别能力'
    },
    'game.crowding.name': {
        en: 'Crowding Training',
        zh: '拥挤效应训练'
    },
    'game.crowding.description': {
        en: 'Reduce visual crowding effects',
        zh: '减少视觉拥挤效应'
    },
    'game.visual-search.name': {
        en: 'Visual Search',
        zh: '视觉搜索'
    },
    'game.visual-search.description': {
        en: 'Enhance visual search efficiency',
        zh: '提升视觉搜索效率'
    },
    'game.schulte.name': {
        en: 'Schulte Grid',
        zh: '舒尔特方格'
    },
    'game.schulte.description': {
        en: 'Improve attention and peripheral vision',
        zh: '提升注意力和周边视觉'
    },
    'game.change-detection.name': {
        en: 'Change Detection',
        zh: '变化检测'
    },
    'game.change-detection.description': {
        en: 'Train visual working memory',
        zh: '训练视觉工作记忆'
    },

    // Diagnostic tests
    'test.acuity.name': {
        en: 'Visual Acuity Test',
        zh: '视力测试'
    },
    'test.acuity.description': {
        en: 'Measure visual sharpness using LogMAR chart',
        zh: '使用LogMAR视力表测量视觉清晰度'
    },
    'test.color.name': {
        en: 'Color Blindness Test',
        zh: '色盲测试'
    },
    'test.color.description': {
        en: 'Assess color vision using Farnsworth D-15',
        zh: '使用Farnsworth D-15评估色觉'
    },
    'test.contrast.name': {
        en: 'Contrast Sensitivity Test',
        zh: '对比敏感度测试'
    },
    'test.contrast.description': {
        en: 'Measure contrast detection thresholds',
        zh: '测量对比度检测阈值'
    },
    'test.field.name': {
        en: 'Visual Field Test',
        zh: '视野测试'
    },
    'test.field.description': {
        en: 'Map visual field sensitivity',
        zh: '绘制视野敏感度图'
    },
    'test.micro.name': {
        en: 'Micro-perimetry Test',
        zh: '微视野测试'
    },
    'test.micro.description': {
        en: 'Assess macular function and fixation',
        zh: '评估黄斑功能和注视稳定性'
    },

    // Calibration
    'calibration.title': {
        en: 'Display Calibration',
        zh: '显示器校准'
    },
    'calibration.instruction': {
        en: 'Place a credit card on your screen and adjust the size to match',
        zh: '将信用卡放在屏幕上，调整大小使其匹配'
    },
    'calibration.required': {
        en: 'Calibration required for accurate measurements',
        zh: '需要校准以确保测量准确性'
    },

    // Progress tracking
    'progress.sessions': {
        en: 'Training Sessions',
        zh: '训练次数'
    },
    'progress.accuracy': {
        en: 'Average Accuracy',
        zh: '平均准确率'
    },
    'progress.improvement': {
        en: 'Improvement Rate',
        zh: '改善率'
    },
    'progress.streak': {
        en: 'Training Streak',
        zh: '连续训练天数'
    },

    // Membership
    'membership.free': {
        en: 'Free',
        zh: '免费版'
    },
    'membership.basic': {
        en: 'Basic',
        zh: '基础版'
    },
    'membership.premium': {
        en: 'Premium',
        zh: '高级版'
    },
    'membership.professional': {
        en: 'Professional',
        zh: '专业版'
    },

    // Themes
    'theme.light': {
        en: 'Light',
        zh: '浅色'
    },
    'theme.dark': {
        en: 'Dark',
        zh: '深色'
    },
    'theme.system': {
        en: 'System',
        zh: '跟随系统'
    },

    // Error messages
    'error.network': {
        en: 'Network connection error',
        zh: '网络连接错误'
    },
    'error.storage': {
        en: 'Storage error occurred',
        zh: '存储错误'
    },
    'error.validation': {
        en: 'Invalid data format',
        zh: '数据格式无效'
    },
    'error.calibration': {
        en: 'Calibration error',
        zh: '校准错误'
    },

    // Success messages
    'success.saved': {
        en: 'Data saved successfully',
        zh: '数据保存成功'
    },
    'success.exported': {
        en: 'Data exported successfully',
        zh: '数据导出成功'
    },
    'success.imported': {
        en: 'Data imported successfully',
        zh: '数据导入成功'
    },
    'success.calibrated': {
        en: 'Calibration completed',
        zh: '校准完成'
    }
};

// Get current language preference
export function getLanguagePreference(): Language {
    try {
        const language = localStorage.getItem(LANGUAGE_KEY);
        if (language && isValidLanguage(language)) {
            return language as Language;
        }

        // Try to detect browser language
        const browserLang = navigator.language.toLowerCase();
        if (browserLang.startsWith('zh')) {
            return 'zh';
        }

        return 'en'; // Default to English
    } catch (error) {
        console.error('Error loading language preference:', error);
        return 'en';
    }
}

// Set language preference
export function setLanguagePreference(language: Language): void {
    if (!isValidLanguage(language)) {
        throw new Error(`Invalid language: ${language}. Must be one of: en, zh`);
    }

    try {
        localStorage.setItem(LANGUAGE_KEY, language);
        applyLanguage(language);
    } catch (error) {
        console.error('Error saving language preference:', error);
        throw new Error('Failed to save language preference');
    }
}

// Apply language to document
export function applyLanguage(language: Language): void {
    // Set document language attribute
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en-US';

    // Set text direction (both languages are LTR)
    document.documentElement.dir = 'ltr';

    // Update page title if it exists
    const titleElement = document.querySelector('title');
    if (titleElement) {
        const titleKey = titleElement.getAttribute('data-i18n-key');
        if (titleKey) {
            const translation = translate(titleKey, language);
            if (translation) {
                titleElement.textContent = translation;
            }
        }
    }
}

// Translate a key to the specified language
export function translate(key: string, language?: Language): string {
    const lang = language || getLanguagePreference();
    const translation = TRANSLATIONS[key as keyof typeof TRANSLATIONS];

    if (!translation) {
        console.warn(`Translation not found for key: ${key}`);
        return key; // Return key as fallback
    }

    return translation[lang] || translation.en || key;
}

// Translate with parameters (simple string replacement)
export function translateWithParams(key: string, params: Record<string, string | number>, language?: Language): string {
    let translation = translate(key, language);

    Object.entries(params).forEach(([param, value]) => {
        translation = translation.replace(`{${param}}`, String(value));
    });

    return translation;
}

// Get all available languages
export function getAvailableLanguages(): Language[] {
    return ['en', 'zh'];
}

// Get language display name
export function getLanguageDisplayName(language: Language, displayLanguage?: Language): string {
    const displayLang = displayLanguage || getLanguagePreference();

    const names = {
        en: { en: 'English', zh: '英语' },
        zh: { en: 'Chinese', zh: '中文' }
    };

    return names[language][displayLang];
}

// Toggle between available languages
export function toggleLanguage(): Language {
    const current = getLanguagePreference();
    const newLanguage: Language = current === 'en' ? 'zh' : 'en';
    setLanguagePreference(newLanguage);
    return newLanguage;
}

// Initialize i18n system
export function initializeI18n(): void {
    const savedLanguage = getLanguagePreference();
    applyLanguage(savedLanguage);
}

// Validate language value
function isValidLanguage(language: string): language is Language {
    return ['en', 'zh'].includes(language);
}

// Get language status and information
export function getLanguageStatus(): {
    current: Language;
    available: Language[];
    browserLanguage: string;
    isRTL: boolean;
} {
    const current = getLanguagePreference();
    const available = getAvailableLanguages();
    const browserLanguage = navigator.language;
    const isRTL = false; // Both supported languages are LTR

    return {
        current,
        available,
        browserLanguage,
        isRTL
    };
}

// Clear language preference (reset to browser default)
export function clearLanguagePreference(): void {
    try {
        localStorage.removeItem(LANGUAGE_KEY);
        const defaultLanguage = getLanguagePreference(); // Will detect browser language
        applyLanguage(defaultLanguage);
    } catch (error) {
        console.error('Error clearing language preference:', error);
        throw new Error('Failed to clear language preference');
    }
}

// Validate language persistence
export function validateLanguagePersistence(): ValidationResult {
    const errors: string[] = [];

    try {
        // Test setting and getting language
        const originalLanguage = getLanguagePreference();
        const testLanguage: Language = 'zh';

        setLanguagePreference(testLanguage);
        const retrievedLanguage = getLanguagePreference();

        if (retrievedLanguage !== testLanguage) {
            errors.push('Language preference not persisted correctly');
        }

        // Restore original language
        setLanguagePreference(originalLanguage);

    } catch (error) {
        errors.push(`Language persistence validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Get all translations for a specific language
export function getAllTranslations(language: Language): Record<string, string> {
    const translations: Record<string, string> = {};

    Object.entries(TRANSLATIONS).forEach(([key, value]) => {
        translations[key] = value[language] || value.en || key;
    });

    return translations;
}

// Check if translation exists for a key
export function hasTranslation(key: string): boolean {
    return key in TRANSLATIONS;
}

// Get missing translations (keys that don't have translations)
export function getMissingTranslations(keys: string[]): string[] {
    return keys.filter(key => !hasTranslation(key));
}

// Format number according to language locale
export function formatNumber(number: number, language?: Language): string {
    const lang = language || getLanguagePreference();
    const locale = lang === 'zh' ? 'zh-CN' : 'en-US';

    try {
        return new Intl.NumberFormat(locale).format(number);
    } catch {
        return String(number);
    }
}

// Format date according to language locale
export function formatDate(date: Date, language?: Language): string {
    const lang = language || getLanguagePreference();
    const locale = lang === 'zh' ? 'zh-CN' : 'en-US';

    try {
        return new Intl.DateTimeFormat(locale, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(date);
    } catch {
        return date.toLocaleDateString();
    }
}

// Format relative time (e.g., "2 days ago")
export function formatRelativeTime(date: Date, language?: Language): string {
    const lang = language || getLanguagePreference();
    const locale = lang === 'zh' ? 'zh-CN' : 'en-US';

    try {
        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
        const diffInSeconds = (date.getTime() - Date.now()) / 1000;
        const diffInDays = Math.round(diffInSeconds / (60 * 60 * 24));

        if (Math.abs(diffInDays) < 1) {
            return translate('status.today', lang);
        } else if (Math.abs(diffInDays) < 7) {
            return rtf.format(diffInDays, 'day');
        } else {
            return formatDate(date, lang);
        }
    } catch {
        return formatDate(date, language);
    }
}