import '@testing-library/jest-dom'

// Mock localStorage for tests with actual storage
const localStorageMock = (() => {
    let store: Record<string, string> = {}

    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => {
            store[key] = value
        },
        removeItem: (key: string) => {
            delete store[key]
        },
        clear: () => {
            store = {}
        },
    }
})()

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock
})

// Mock btoa/atob for Node.js environment
Object.defineProperty(global, 'btoa', {
    value: (str: string) => Buffer.from(str).toString('base64')
})

Object.defineProperty(global, 'atob', {
    value: (str: string) => Buffer.from(str, 'base64').toString()
})

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(), // deprecated
        removeListener: vi.fn(), // deprecated
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
    })),
})

// Reset localStorage before each test
beforeEach(() => {
    localStorageMock.clear()
})