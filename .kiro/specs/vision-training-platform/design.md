# Design Document: Vision Training Platform

## Overview

EyeCare Pro is a comprehensive web-based vision training platform that combines scientifically-validated training games, standardized diagnostic tests, and intelligent progress tracking to help users improve their visual capabilities and maintain eye health. The platform is built using Next.js 15+ with React 19, TypeScript, and Tailwind CSS, providing a modern, responsive, and accessible user experience across desktop, tablet, and mobile devices.

### Key Design Principles

1. **Scientific Validity**: All training games and tests are based on peer-reviewed research
2. **User-Centric Design**: Intuitive interfaces optimized for various devices and accessibility needs
3. **Data Privacy**: All user data stored locally in browser (LocalStorage) with no server dependency
4. **Progressive Enhancement**: Core functionality works offline with PWA support
5. **Performance First**: Fast load times, smooth animations, and responsive interactions

### Target Users

- Individuals seeking to improve visual acuity and contrast sensitivity
- People experiencing digital eye strain from prolonged screen time
- Users interested in preventive eye health measures
- Researchers and clinicians exploring perceptual learning interventions

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser Environment                      │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Next.js Application (SSR/CSR)            │  │
│  │  ┌─────────────────────────────────────────────────┐  │  │
│  │  │           React Component Tree                  │  │  │
│  │  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │  │  │
│  │  │  │  Pages   │  │Components│  │   Providers  │  │  │  │
│  │  │  │  (App    │  │   (UI)   │  │  (Context)   │  │  │  │
│  │  │  │  Router) │  │          │  │              │  │  │  │
│  │  │  └────┬─────┘  └────┬─────┘  └──────┬───────┘  │  │  │
│  │  │       │             │                │          │  │  │
│  │  │       └─────────────┴────────────────┘          │  │  │
│  │  │                     │                           │  │  │
│  │  └─────────────────────┼───────────────────────────┘  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────┴───────────────────────────┐  │  │
│  │  │              Business Logic Layer               │  │  │
│  │  │  ┌──────────────┐  ┌──────────────────────────┐ │  │  │
│  │  │  │ Progress     │  │  User Store              │ │  │  │
│  │  │  │ Tracker      │  │  (Authentication)        │ │  │  │
│  │  │  └──────────────┘  └──────────────────────────┘ │  │  │
│  │  │  ┌──────────────┐  ┌──────────────────────────┐ │  │  │
│  │  │  │ AI Analysis  │  │  Knowledge Base          │ │  │  │
│  │  │  └──────────────┘  └──────────────────────────┘ │  │  │
│  │  │  ┌──────────────┐  ┌──────────────────────────┐ │  │  │
│  │  │  │ Share Card   │  │  Calibration Manager     │ │  │  │
│  │  │  └──────────────┘  └──────────────────────────┘ │  │  │
│  │  └─────────────────────┬───────────────────────────┘  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────┴───────────────────────────┐  │  │
│  │  │           Data Persistence Layer                │  │  │
│  │  │              (LocalStorage API)                 │  │  │
│  │  │  ┌──────────────────────────────────────────┐   │  │  │
│  │  │  │  Keys:                                   │   │  │  │
│  │  │  │  - eyecare_user                          │   │  │  │
│  │  │  │  - eyecare_training_history              │   │  │  │
│  │  │  │  - eyecare_training_streak               │   │  │  │
│  │  │  │  - eyecare_test_results                  │   │  │  │
│  │  │  │  - eyecare_calibration                   │   │  │  │
│  │  │  │  - eyecare_preferences                   │   │  │  │
│  │  │  └──────────────────────────────────────────┘   │  │  │
│  │  └──────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

- **Framework**: Next.js 15+ (App Router)
- **UI Library**: React 19
- **Language**: TypeScript 5+
- **Styling**: Tailwind CSS 4
- **State Management**: React Context API + LocalStorage
- **Icons**: Lucide React
- **Animation**: Framer Motion (optional)
- **Theme**: next-themes
- **Charts**: Custom SVG-based charts or lightweight library
- **Testing**: Vitest + React Testing Library + fast-check (PBT)

## Components and Interfaces

### Core Modules

#### 1. User Management Module (`lib/user-store.ts`)

**Purpose**: Handle user authentication, profile management, and membership system.

**Key Interfaces**:

```typescript
interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  membershipTier: 'free' | 'basic' | 'premium' | 'professional';
  membershipExpiry?: number;
  createdAt: number;
  lastLoginAt: number;
  profile: UserProfile;
  preferences: UserPreferences;
}

interface UserProfile {
  age?: number;
  gender?: 'male' | 'female' | 'other';
  occupation?: string;
  eyeConditions?: string[];
  screenTime?: number;
  wearGlasses?: boolean;
  prescription?: { left?: number; right?: number };
}

interface UserPreferences {
  language: 'en' | 'zh';
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  dailyReminder: boolean;
  reminderTime?: string;
}
```

**Key Functions**:
- `createUser(email, name, password): User`
- `loginUser(email, password): User | null`
- `logoutUser(): void`
- `updateUserProfile(profile): User | null`
- `upgradeMembership(tier, days): User | null`
- `checkMembershipStatus(): MembershipStatus`

#### 2. Progress Tracking Module (`lib/progress-tracker.ts`)

**Purpose**: Record and analyze training sessions and test results.

**Key Interfaces**:

```typescript
interface GameSession {
  gameType: 'gabor' | 'mot' | 'contrast' | 'vernier' | 'crowding' | 
            'visual-search' | 'schulte' | 'change-detection';
  timestamp: number;
  duration: number; // seconds
  score: number;
  difficulty: number;
  accuracy: number; // 0-100
  rounds: number;
  metadata?: Record<string, any>;
}

interface GameStats {
  gameType: string;
  totalSessions: number;
  totalDuration: number;
  averageScore: number;
  averageAccuracy: number;
  bestScore: number;
  lastPlayed: number;
  improvement: number; // percentage
}

interface TrainingStreak {
  current: number;
  longest: number;
  lastTrainingDate: string; // YYYY-MM-DD
}
```

**Key Functions**:
- `saveTrainingSession(session): void`
- `getTrainingSessions(): GameSession[]`
- `getGameStats(gameType): GameStats | null`
- `getOverallStats(): OverallStats`
- `getTrainingStreak(): TrainingStreak`
- `exportTrainingData(): string`
- `importTrainingData(json): boolean`

#### 3. AI Analysis Module (`lib/ai-analysis.ts`)

**Purpose**: Provide intelligent health recommendations based on training data.

**Key Interfaces**:

```typescript
interface AnalysisInput {
  testType: string;
  testResults: Array<{
    score: number;
    accuracy?: number;
    details?: Record<string, any>;
  }>;
  userProfile?: UserProfile;
  historicalTrend?: {
    direction: 'improving' | 'stable' | 'declining';
    changePercent: number;
  };
}

interface AIAnalysisResult {
  summary: string;
  summaryEn: string;
  riskLevel: 'low' | 'medium' | 'high';
  scores: {
    overall: number;
    consistency: number;
    improvement: number;
  };
  recommendations: Array<{ zh: string; en: string }>;
  warnings: Array<{ zh: string; en: string }>;
  scientificBasis: string[];
  nextSteps: Array<{ zh: string; en: string }>;
  generatedAt: number;
}
```

**Key Functions**:
- `analyzeLocally(input): AIAnalysisResult`
- `analyzeWithAI(input, config): Promise<AIAnalysisResult>`

#### 4. Knowledge Base Module (`lib/knowledge-base.ts`)

**Purpose**: Provide educational content based on scientific research.

**Key Interfaces**:

```typescript
interface KnowledgeArticle {
  id: string;
  category: 'myopia' | 'presbyopia' | 'eye-strain' | 'nutrition' | 
            'training' | 'diseases' | 'research' | 'lifestyle';
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  content: string;
  contentEn: string;
  tags: string[];
  references: ScientificReference[];
  readTime: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  publishedAt: string;
  isPremium: boolean;
}

interface ScientificReference {
  authors: string;
  title: string;
  journal: string;
  year: number;
  doi?: string;
}
```

**Key Functions**:
- `getArticleById(id): KnowledgeArticle | undefined`
- `getArticlesByCategory(category): KnowledgeArticle[]`
- `searchArticles(query): KnowledgeArticle[]`

#### 5. Share Card Module (`lib/share-card.ts`)

**Purpose**: Generate shareable images of training achievements.

**Key Interface**:

```typescript
interface ShareCardData {
  gameName: string;
  score: number;
  accuracy: number;
  date: string;
  userName: string;
  difficulty?: number;
  rounds?: number;
}
```

**Key Functions**:
- `generateShareCard(data): Promise<Blob>`
- `downloadShareCard(blob, filename): void`

### Training Games Architecture

Each training game follows a consistent structure:

```typescript
interface GameState {
  isPlaying: boolean;
  score: number;
  round: number;
  difficulty: number;
  correctCount: number;
  startTime: number;
  feedback: 'correct' | 'wrong' | null;
}

interface GameConfig {
  name: string;
  description: string;
  scientificBasis: string[];
  difficultyLevels: number;
  adaptiveDifficulty: boolean;
}
```

**Common Game Flow**:
1. Display instructions and scientific context
2. User starts game
3. Present stimulus based on difficulty
4. Collect user response
5. Provide immediate feedback
6. Adjust difficulty based on performance
7. Save session data every N rounds
8. Display final results and offer share option

### Diagnostic Tests Architecture

Each diagnostic test implements:

```typescript
interface DiagnosticTest {
  type: 'acuity' | 'color' | 'contrast' | 'field' | 'micro';
  protocol: string; // e.g., "LogMAR", "Farnsworth D-15"
  calibrationRequired: boolean;
  estimatedDuration: number; // minutes
}

interface TestResult {
  id: string;
  testType: string;
  timestamp: number;
  score: number;
  details: Record<string, any>;
  aiAnalysis?: AIAnalysisResult;
}
```

## Data Models

### LocalStorage Schema

```typescript
// Key: eyecare_user
{
  id: string;
  email: string;
  name: string;
  membershipTier: string;
  membershipExpiry?: number;
  createdAt: number;
  lastLoginAt: number;
  profile: UserProfile;
  preferences: UserPreferences;
}

// Key: eyecare_training_history
GameSession[] // Max 500 sessions

// Key: eyecare_training_streak
{
  current: number;
  longest: number;
  lastTrainingDate: string;
}

// Key: eyecare_test_results
TestResult[] // Max 500 results

// Key: eyecare_calibration
{
  pixelsPerMm: number;
  calibratedAt: number;
  deviceInfo: string;
}

// Key: eyecare_preferences
{
  theme: string;
  language: string;
  hasSeenDisclaimer: boolean;
  hasCalibrated: boolean;
}
```

### Data Validation

All data stored in LocalStorage must be validated:

```typescript
function validateGameSession(session: any): boolean {
  return (
    typeof session.gameType === 'string' &&
    typeof session.timestamp === 'number' &&
    typeof session.duration === 'number' &&
    typeof session.score === 'number' &&
    typeof session.difficulty === 'number' &&
    typeof session.accuracy === 'number' &&
    session.accuracy >= 0 && session.accuracy <= 100 &&
    typeof session.rounds === 'number'
  );
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### User Management Properties

**Property 1: User Creation Completeness**
*For any* valid registration data (email, name, password), creating a user should result in a User object with all required fields populated (id, email, name, membershipTier='free', createdAt, lastLoginAt, profile, preferences).
**Validates: Requirements 1.1**

**Property 2: Authentication Round Trip**
*For any* valid user account, logging in with correct credentials should return the same user data that was stored during registration.
**Validates: Requirements 1.2**

**Property 3: Session Persistence**
*For any* authenticated user, their data should be retrievable from LocalStorage and match the original user object.
**Validates: Requirements 1.5**

**Property 4: Logout Cleanup**
*For any* authenticated session, logging out should clear all session data from LocalStorage and return the system to an unauthenticated state.
**Validates: Requirements 1.4**

### Training Game Properties

**Property 5: Game Session Persistence**
*For any* completed training session, the session data should be saved to LocalStorage with all required fields (gameType, timestamp, duration, score, difficulty, accuracy, rounds).
**Validates: Requirements 2.3**

**Property 6: Accuracy Calculation Correctness**
*For any* training session with N rounds and M correct responses, the accuracy should equal (M/N) * 100 and be between 0 and 100.
**Validates: Requirements 2.2**

**Property 7: Difficulty Adaptation**
*For any* training game supporting adaptive difficulty, consecutive correct responses should increase difficulty (up to maximum), and incorrect responses should decrease difficulty (down to minimum).
**Validates: Requirements 2.6**

**Property 8: Performance Feedback Completeness**
*For any* completed training session, the feedback display should include score, accuracy, and time values.
**Validates: Requirements 2.5**

### Progress Tracking Properties

**Property 9: Session Retrieval Completeness**
*For any* set of saved training sessions, retrieving all sessions should return every session that was previously saved.
**Validates: Requirements 4.1**

**Property 10: Statistics Calculation Accuracy**
*For any* set of training sessions, calculated statistics (total time, average accuracy, improvement rate) should match manual calculations from the raw session data.
**Validates: Requirements 4.2**

**Property 11: Data Export/Import Round Trip**
*For any* set of training data, exporting to JSON and then importing should result in identical data (sessions, streaks, timestamps).
**Validates: Requirements 4.5, 4.6**

**Property 12: Date Range Filtering Correctness**
*For any* date range [start, end] and set of sessions, filtering should return only sessions with timestamps within that range (inclusive).
**Validates: Requirements 4.4**

**Property 13: Streak Calculation Correctness**
*For any* sequence of training dates, the current streak should equal the number of consecutive days (including today) with at least one training session.
**Validates: Requirements 4.2**

### AI Analysis Properties

**Property 14: Analysis Trigger Threshold**
*For any* user with 5 or more training sessions, the AI analyzer should generate recommendations when requested.
**Validates: Requirements 5.1**

**Property 15: Recommendation Completeness**
*For any* AI analysis result, it should include summary, risk level, recommendations array, scientific basis array, and next steps array.
**Validates: Requirements 5.2, 5.3, 5.4**

**Property 16: Risk Level Consistency**
*For any* analysis with average score < 50 or accuracy < 60, risk level should be 'high'; for score < 70 or accuracy < 75, risk level should be 'medium'; otherwise 'low'.
**Validates: Requirements 5.2**

**Property 17: Decline Detection**
*For any* performance trend showing decline (recent average < previous average by 5%+), the analysis should include warning alerts.
**Validates: Requirements 5.5**

### Knowledge Base Properties

**Property 18: Article Categorization**
*For any* knowledge article, it should belong to exactly one of the defined categories (myopia, presbyopia, eye-strain, nutrition, training, diseases, research, lifestyle).
**Validates: Requirements 6.1, 6.2**

**Property 19: Scientific Reference Inclusion**
*For any* knowledge article, it should include at least one scientific reference with author, title, journal, and year fields.
**Validates: Requirements 6.3**

**Property 20: Publication Date Validity**
*For any* scientific reference in the knowledge base, the publication year should be 2024 or 2025.
**Validates: Requirements 6.4**

**Property 21: Search Result Relevance**
*For any* search query, all returned articles should contain the query string in their title, titleEn, or tags (case-insensitive).
**Validates: Requirements 6.5**

### Membership System Properties

**Property 22: Feature Unlocking**
*For any* membership tier upgrade, the user's accessible features should match the benefits defined for that tier.
**Validates: Requirements 7.2**

**Property 23: Subscription Expiration**
*For any* subscription with expiry timestamp in the past, the membership status should show isActive=false and tier should revert to 'free'.
**Validates: Requirements 7.4**

**Property 24: Subscription Tracking**
*For any* active subscription, the system should correctly calculate days remaining as ceiling((expiryTimestamp - currentTimestamp) / millisecondsPerDay).
**Validates: Requirements 7.3**

### Share Card Properties

**Property 25: Share Card Content Completeness**
*For any* training session, the generated share card should include game name, score, accuracy, date, and user name.
**Validates: Requirements 8.2**

**Property 26: Share Card Dimensions**
*For any* generated share card image, the dimensions should be 1200x630 pixels (optimized for social media).
**Validates: Requirements 8.5**

**Property 27: Share Card Download**
*For any* generated share card, the download function should produce a valid image file (PNG or JPEG) that can be saved to disk.
**Validates: Requirements 8.4**

### Responsive Design Properties

**Property 28: Viewport Adaptation**
*For any* screen width (mobile: <768px, tablet: 768-1024px, desktop: >1024px), the layout should adapt appropriately without horizontal scrolling.
**Validates: Requirements 9.1**

**Property 29: Mobile Navigation**
*For any* viewport width < 768px, the system should display a bottom navigation bar instead of top navigation.
**Validates: Requirements 9.2**

**Property 30: Touch Event Handling**
*For any* interactive element on touch devices, touch events (touchstart, touchend) should trigger the same actions as click events.
**Validates: Requirements 9.3**

### Theme and Internationalization Properties

**Property 31: Theme Persistence**
*For any* theme selection (light, dark, system), the preference should be saved to LocalStorage and restored on next visit.
**Validates: Requirements 10.3**

**Property 32: Theme Application**
*For any* theme switch action, all UI elements should update to the new theme without requiring a page reload.
**Validates: Requirements 10.2**

**Property 33: Language Switching**
*For any* language switch action (zh ↔ en), all interface text should update immediately to the selected language.
**Validates: Requirements 10.5**

### Data Persistence Properties

**Property 34: LocalStorage Validation**
*For any* data being saved to LocalStorage, it should pass validation checks before being stored.
**Validates: Requirements 11.3**

**Property 35: Storage Unavailability Handling**
*For any* attempt to access LocalStorage when unavailable, the system should display an error message and disable data-dependent features gracefully.
**Validates: Requirements 11.2**

**Property 36: Corruption Recovery**
*For any* corrupted data detected in LocalStorage, the system should attempt to parse valid portions or prompt user for backup restoration.
**Validates: Requirements 11.4**

### Accessibility Properties

**Property 37: ARIA Label Presence**
*For any* interactive element (buttons, links, inputs), it should have an appropriate ARIA label or aria-label attribute.
**Validates: Requirements 12.3**

**Property 38: Keyboard Navigation**
*For any* interactive element, it should be reachable and operable using only keyboard (Tab, Enter, Space, Arrow keys).
**Validates: Requirements 12.4**

### Scientific Validation Properties

**Property 39: Game Reference Completeness**
*For any* training game, it should display at least one scientific reference with citation information.
**Validates: Requirements 13.1**

**Property 40: DOI Link Validity**
*For any* scientific reference with a DOI, the DOI should follow the format "10.XXXX/..." and link to a valid DOI resolver.
**Validates: Requirements 13.2**

### Calibration Properties

**Property 41: Calibration Data Persistence**
*For any* completed calibration, the pixels-per-millimeter ratio should be saved to LocalStorage and used for all subsequent tests.
**Validates: Requirements 14.3, 14.4**

**Property 42: First-Time Calibration Prompt**
*For any* new user (no calibration data in LocalStorage), the system should prompt for calibration before allowing diagnostic tests.
**Validates: Requirements 14.1**

### Error Handling Properties

**Property 43: Error Message Display**
*For any* error condition (validation failure, storage error, network error), the system should display a user-friendly error message.
**Validates: Requirements 15.1**

**Property 44: Loading State Indication**
*For any* asynchronous operation (data loading, AI analysis, image generation), the system should display a loading indicator until completion.
**Validates: Requirements 15.2**

**Property 45: Success Feedback**
*For any* successful user action (save, update, delete), the system should display a success notification (toast message).
**Validates: Requirements 15.3**

**Property 46: Error Boundary Protection**
*For any* component error, the error boundary should catch it and display a fallback UI instead of crashing the entire application.
**Validates: Requirements 15.4**

**Property 47: Network Error Recovery**
*For any* network error (failed API call, timeout), the system should provide a retry button or offline mode guidance.
**Validates: Requirements 15.5**

## Error Handling

### Error Categories

1. **Validation Errors**
   - Invalid user input (empty fields, invalid email format)
   - Invalid game session data (negative scores, accuracy > 100)
   - Invalid date ranges (end before start)
   
2. **Storage Errors**
   - LocalStorage unavailable (private browsing, storage full)
   - Data corruption (invalid JSON, missing required fields)
   - Quota exceeded (>5MB storage limit)

3. **Runtime Errors**
   - Component rendering errors
   - Async operation failures
   - Canvas rendering errors (for games)

4. **Network Errors** (if AI API is used)
   - Connection timeout
   - API rate limiting
   - Invalid API responses

### Error Handling Strategy

```typescript
// Error Boundary Component
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Log to error tracking service if available
    // Display fallback UI
  }
}

// Storage Error Handling
function safeLocalStorageOperation<T>(
  operation: () => T,
  fallback: T,
  errorMessage: string
): T {
  try {
    return operation();
  } catch (error) {
    console.error(errorMessage, error);
    showToast(errorMessage, 'error');
    return fallback;
  }
}

// Validation Error Handling
function validateAndSave(data: any, validator: (d: any) => boolean): boolean {
  if (!validator(data)) {
    showToast('Invalid data format', 'error');
    return false;
  }
  return safeLocalStorageOperation(
    () => {
      localStorage.setItem('key', JSON.stringify(data));
      return true;
    },
    false,
    'Failed to save data'
  );
}
```

### User-Friendly Error Messages

| Error Type | Technical Message | User-Friendly Message (中文) | User-Friendly Message (English) |
|------------|-------------------|------------------------------|----------------------------------|
| Storage Full | QuotaExceededError | 存储空间已满，请清理浏览器数据 | Storage full, please clear browser data |
| Invalid Data | ValidationError | 数据格式不正确，请重试 | Invalid data format, please try again |
| Network Timeout | TimeoutError | 网络连接超时，请检查网络 | Network timeout, please check connection |
| Component Error | RenderError | 页面加载失败，请刷新重试 | Page failed to load, please refresh |

## Testing Strategy

### Dual Testing Approach

The platform uses both **unit testing** and **property-based testing** to ensure comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property Tests**: Verify universal properties across all inputs using randomized testing

Both approaches are complementary and necessary for high-quality software.

### Property-Based Testing Configuration

**Library**: `fast-check` (JavaScript/TypeScript property-based testing library)

**Configuration**:
```typescript
import fc from 'fast-check';

// Minimum 100 iterations per property test
fc.assert(
  fc.property(
    fc.record({
      gameType: fc.constantFrom('gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'),
      timestamp: fc.integer({ min: 0 }),
      duration: fc.integer({ min: 1, max: 7200 }),
      score: fc.integer({ min: 0, max: 10000 }),
      difficulty: fc.integer({ min: 1, max: 20 }),
      accuracy: fc.float({ min: 0, max: 100 }),
      rounds: fc.integer({ min: 1, max: 1000 })
    }),
    (session) => {
      // Test property here
    }
  ),
  { numRuns: 100 }
);
```

### Test Organization

```
tests/
├── unit/
│   ├── user-store.test.ts
│   ├── progress-tracker.test.ts
│   ├── ai-analysis.test.ts
│   ├── knowledge-base.test.ts
│   └── share-card.test.ts
├── property/
│   ├── user-management.property.test.ts
│   ├── progress-tracking.property.test.ts
│   ├── data-persistence.property.test.ts
│   └── validation.property.test.ts
├── integration/
│   ├── game-flow.test.ts
│   ├── auth-flow.test.ts
│   └── progress-flow.test.ts
└── e2e/
    ├── training-session.spec.ts
    └── user-journey.spec.ts
```

### Property Test Examples

**Example 1: Data Export/Import Round Trip (Property 11)**
```typescript
// Feature: vision-training-platform, Property 11: Data Export/Import Round Trip
describe('Progress Tracker - Round Trip Property', () => {
  it('should preserve data through export/import cycle', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          gameType: fc.constantFrom('gabor', 'mot', 'contrast'),
          timestamp: fc.integer({ min: 0 }),
          duration: fc.integer({ min: 1, max: 7200 }),
          score: fc.integer({ min: 0, max: 10000 }),
          difficulty: fc.integer({ min: 1, max: 20 }),
          accuracy: fc.float({ min: 0, max: 100 }),
          rounds: fc.integer({ min: 1, max: 1000 })
        }), { minLength: 1, maxLength: 100 }),
        (sessions) => {
          // Save sessions
          sessions.forEach(s => saveTrainingSession(s));
          
          // Export
          const exported = exportTrainingData();
          
          // Clear storage
          clearTrainingData();
          
          // Import
          const success = importTrainingData(exported);
          
          // Verify
          const imported = getTrainingSessions();
          expect(success).toBe(true);
          expect(imported).toHaveLength(sessions.length);
          expect(imported).toEqual(expect.arrayContaining(sessions));
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Example 2: Accuracy Calculation (Property 6)**
```typescript
// Feature: vision-training-platform, Property 6: Accuracy Calculation Correctness
describe('Training Game - Accuracy Calculation', () => {
  it('should calculate accuracy correctly for any number of rounds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }), // total rounds
        fc.integer({ min: 0, max: 100 }), // correct count
        (totalRounds, correctCount) => {
          fc.pre(correctCount <= totalRounds); // precondition
          
          const expectedAccuracy = (correctCount / totalRounds) * 100;
          const calculatedAccuracy = calculateAccuracy(correctCount, totalRounds);
          
          expect(calculatedAccuracy).toBeCloseTo(expectedAccuracy, 2);
          expect(calculatedAccuracy).toBeGreaterThanOrEqual(0);
          expect(calculatedAccuracy).toBeLessThanOrEqual(100);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Example 3: Theme Persistence (Property 31)**
```typescript
// Feature: vision-training-platform, Property 31: Theme Persistence
describe('Theme System - Persistence Property', () => {
  it('should persist and restore theme preference', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('light', 'dark', 'system'),
        (theme) => {
          // Set theme
          setTheme(theme);
          
          // Simulate page reload by clearing in-memory state
          clearInMemoryState();
          
          // Restore theme from storage
          const restoredTheme = getThemeFromStorage();
          
          expect(restoredTheme).toBe(theme);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Unit Test Examples

**Example 1: Specific Edge Cases**
```typescript
describe('User Store - Edge Cases', () => {
  it('should reject registration with empty email', () => {
    expect(() => createUser('', 'John', 'password123')).toThrow();
  });
  
  it('should reject login with incorrect password', () => {
    createUser('test@example.com', 'John', 'correct');
    const result = loginUser('test@example.com', 'wrong');
    expect(result).toBeNull();
  });
  
  it('should handle expired membership correctly', () => {
    const user = createUser('test@example.com', 'John', 'pass');
    upgradeMembership('premium', -1); // expired yesterday
    const status = checkMembershipStatus();
    expect(status.isActive).toBe(false);
    expect(status.tier).toBe('free');
  });
});
```

**Example 2: Integration Tests**
```typescript
describe('Training Session Flow', () => {
  it('should complete full training session workflow', () => {
    // Start game
    const game = startGame('gabor');
    expect(game.isPlaying).toBe(true);
    
    // Play rounds
    for (let i = 0; i < 10; i++) {
      const response = game.submitResponse('left');
      expect(response.feedback).toMatch(/correct|wrong/);
    }
    
    // End game
    const result = game.end();
    expect(result.score).toBeGreaterThan(0);
    expect(result.accuracy).toBeGreaterThanOrEqual(0);
    expect(result.accuracy).toBeLessThanOrEqual(100);
    
    // Verify saved
    const sessions = getGameSessions('gabor');
    expect(sessions).toHaveLength(1);
    expect(sessions[0].rounds).toBe(10);
  });
});
```

### Test Coverage Goals

- **Unit Test Coverage**: 80%+ of business logic functions
- **Property Test Coverage**: All 47 correctness properties implemented
- **Integration Test Coverage**: All major user flows (auth, training, progress)
- **E2E Test Coverage**: Critical paths (registration → training → progress view)

### Continuous Testing

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:property": "vitest run tests/property",
    "test:unit": "vitest run tests/unit",
    "test:integration": "vitest run tests/integration"
  }
}
```

### Performance Testing

- **Lighthouse CI**: Automated performance audits on every build
- **Target Metrics**:
  - Performance Score: 90+
  - First Contentful Paint: < 1.5s
  - Time to Interactive: < 3.5s
  - Cumulative Layout Shift: < 0.1

### Accessibility Testing

- **Tools**: axe-core, WAVE
- **Manual Testing**: Screen reader testing (NVDA, JAWS, VoiceOver)
- **Keyboard Navigation**: All features accessible via keyboard only

## Implementation Notes

### Development Workflow

1. **Feature Branch**: Create branch from `main`
2. **Write Tests First**: Implement property tests and unit tests
3. **Implement Feature**: Write minimal code to pass tests
4. **Run Tests**: Ensure all tests pass (unit + property)
5. **Manual Testing**: Test in browser across devices
6. **Code Review**: PR review focusing on test coverage
7. **Merge**: Merge to `main` after approval

### Code Quality Standards

- **TypeScript**: Strict mode enabled, no `any` types
- **ESLint**: Airbnb config with React hooks rules
- **Prettier**: Consistent code formatting
- **Commit Messages**: Conventional commits format

### Browser Support

- **Modern Browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Mobile Browsers**: iOS Safari 14+, Chrome Android 90+
- **No IE Support**: Internet Explorer not supported

### Deployment Strategy

- **Hosting**: Vercel or Netlify (static site hosting)
- **CDN**: Automatic via hosting platform
- **Environment**: Production build with optimizations
- **Monitoring**: Error tracking (Sentry optional)

### Future Enhancements

1. **Backend Integration**: Optional server for data sync across devices
2. **Social Features**: Leaderboards, friend challenges
3. **Advanced AI**: Integration with GPT-4 for personalized coaching
4. **Mobile Apps**: React Native versions for iOS/Android
5. **VR Training**: WebXR-based immersive training experiences

---

**Document Version**: 1.0  
**Last Updated**: 2025-01-30  
**Status**: Ready for Implementation

