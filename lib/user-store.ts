// User Management System for EyeCare Pro
import type {
  User,
  UserProfile,
  UserPreferences,
  MembershipStatus,
  MembershipTier,
  ValidationResult
} from './types';
import { validateUser } from './validation';

// Storage keys
const USER_KEY = 'eyecare_user';
const PREFERENCES_KEY = 'eyecare_preferences';

// Current user state
let currentUser: User | null = null;

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Hash password (simple implementation for demo - in production use proper hashing)
function hashPassword(password: string): string {
  // Simple hash for demo purposes - in production use bcrypt or similar
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// Create new user
export function createUser(email: string, name: string, password: string): User {
  if (!email || !name || !password) {
    throw new Error('Email, name, and password are required');
  }

  // Check if user already exists
  const existingUsers = getAllUsers();
  if (existingUsers.some(u => u.email === email)) {
    throw new Error('User with this email already exists');
  }

  const now = Date.now();
  const user: User = {
    id: generateId(),
    email: email.trim(),
    name: name.trim(),
    membershipTier: 'free',
    createdAt: now,
    lastLoginAt: now,
    profile: {
      age: undefined,
      gender: undefined,
      occupation: undefined,
      eyeConditions: [],
      screenTime: undefined,
      wearGlasses: undefined,
      prescription: undefined
    },
    preferences: {
      language: 'zh',
      theme: 'system',
      notifications: true,
      dailyReminder: false,
      reminderTime: undefined
    }
  };

  // Validate user data
  const validation = validateUser(user);
  if (!validation.isValid) {
    throw new Error(`Invalid user data: ${validation.errors.join(', ')}`);
  }

  // Store user data
  const users = getAllUsers();
  users.push(user);
  localStorage.setItem('eyecare_users', JSON.stringify(users));

  // Store password separately (hashed)
  const passwords = getStoredPasswords();
  passwords[user.id] = hashPassword(password);
  localStorage.setItem('eyecare_passwords', JSON.stringify(passwords));

  // Set as current user
  currentUser = user;
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  return user;
}

// Login user
export function loginUser(email: string, password: string): User | null {
  if (!email || !password) {
    return null;
  }

  const users = getAllUsers();
  const user = users.find(u => u.email === email);

  if (!user) {
    return null;
  }

  // Check password
  const passwords = getStoredPasswords();
  const hashedPassword = hashPassword(password);

  if (passwords[user.id] !== hashedPassword) {
    return null;
  }

  // Update last login time
  user.lastLoginAt = Date.now();
  updateUserInStorage(user);

  // Set as current user
  currentUser = user;
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  return user;
}

// Logout user
export function logoutUser(): void {
  currentUser = null;
  localStorage.removeItem(USER_KEY);
}

// Get current user
export function getCurrentUser(): User | null {
  if (currentUser) {
    return currentUser;
  }

  // Try to load from localStorage
  try {
    const userData = localStorage.getItem(USER_KEY);
    if (userData) {
      const user = JSON.parse(userData);
      const validation = validateUser(user);
      if (validation.isValid) {
        currentUser = user;
        return user;
      }
    }
  } catch (error) {
    console.error('Error loading user from localStorage:', error);
  }

  return null;
}

// Update user profile
export function updateUserProfile(profile: Partial<UserProfile>): User | null {
  const user = getCurrentUser();
  if (!user) {
    return null;
  }

  // Update profile
  user.profile = { ...user.profile, ...profile };

  // Validate updated user
  const validation = validateUser(user);
  if (!validation.isValid) {
    throw new Error(`Invalid profile data: ${validation.errors.join(', ')}`);
  }

  // Update storage
  updateUserInStorage(user);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  currentUser = user;

  return user;
}

// Update user preferences
export function updateUserPreferences(preferences: Partial<UserPreferences>): User | null {
  const user = getCurrentUser();
  if (!user) {
    return null;
  }

  // Update preferences
  user.preferences = { ...user.preferences, ...preferences };

  // Validate updated user
  const validation = validateUser(user);
  if (!validation.isValid) {
    throw new Error(`Invalid preferences data: ${validation.errors.join(', ')}`);
  }

  // Update storage
  updateUserInStorage(user);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  currentUser = user;

  return user;
}

// Upgrade membership
export function upgradeMembership(tier: MembershipTier, days: number): User | null {
  const user = getCurrentUser();
  if (!user) {
    return null;
  }

  if (!['free', 'basic', 'premium', 'professional'].includes(tier)) {
    throw new Error('Invalid membership tier');
  }

  if (days < -365) {
    throw new Error('Days must be greater than -365');
  }

  // Calculate expiry date
  const now = Date.now();
  const expiryDate = days !== 0 ? now + (days * 24 * 60 * 60 * 1000) : undefined;

  user.membershipTier = tier;
  user.membershipExpiry = expiryDate;

  // Update storage
  updateUserInStorage(user);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  currentUser = user;

  return user;
}

// Check membership status
export function checkMembershipStatus(): MembershipStatus {
  const user = getCurrentUser();
  if (!user) {
    return {
      tier: 'free',
      isActive: false,
      features: getFeaturesForTier('free')
    };
  }

  const now = Date.now();
  let isActive = true;
  let tier = user.membershipTier;

  // Check if membership has expired
  if (user.membershipExpiry && user.membershipExpiry < now) {
    isActive = false;
    tier = 'free';

    // Update user to free tier
    user.membershipTier = 'free';
    user.membershipExpiry = undefined;
    updateUserInStorage(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    currentUser = user;
  }

  const daysRemaining = user.membershipExpiry
    ? Math.ceil((user.membershipExpiry - now) / (24 * 60 * 60 * 1000))
    : undefined;

  return {
    tier,
    isActive,
    expiryDate: user.membershipExpiry,
    daysRemaining,
    features: getFeaturesForTier(tier)
  };
}

// Get features for membership tier
function getFeaturesForTier(tier: MembershipTier): string[] {
  const features = {
    free: [
      'Basic training games (3)',
      'Basic diagnostic tests (2)',
      'Limited progress tracking',
      'Basic knowledge base'
    ],
    basic: [
      'All training games (8)',
      'All diagnostic tests (5)',
      'Full progress tracking',
      'Complete knowledge base',
      'Data export/import',
      'Basic AI analysis'
    ],
    premium: [
      'All Basic features',
      'Advanced AI analysis',
      'Personalized recommendations',
      'Share cards generation',
      'Priority support',
      'Advanced statistics'
    ],
    professional: [
      'All Premium features',
      'Clinical reports',
      'Multi-user management',
      'API access',
      'Custom training protocols',
      'Research data access'
    ]
  };

  return features[tier] || features.free;
}

// Helper functions
function getAllUsers(): User[] {
  try {
    const usersData = localStorage.getItem('eyecare_users');
    return usersData ? JSON.parse(usersData) : [];
  } catch (error) {
    console.error('Error loading users:', error);
    return [];
  }
}

function getStoredPasswords(): Record<string, string> {
  try {
    const passwordsData = localStorage.getItem('eyecare_passwords');
    return passwordsData ? JSON.parse(passwordsData) : {};
  } catch (error) {
    console.error('Error loading passwords:', error);
    return {};
  }
}

function updateUserInStorage(user: User): void {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === user.id);

  if (index >= 0) {
    users[index] = user;
    localStorage.setItem('eyecare_users', JSON.stringify(users));
  }
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getCurrentUser() !== null;
}

// Get user by ID (for admin purposes)
export function getUserById(id: string): User | null {
  const users = getAllUsers();
  return users.find(u => u.id === id) || null;
}

// Delete user account
export function deleteUser(password: string): boolean {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }

  // Verify password
  const passwords = getStoredPasswords();
  const hashedPassword = hashPassword(password);

  if (passwords[user.id] !== hashedPassword) {
    return false;
  }

  // Remove user from storage
  const users = getAllUsers();
  const filteredUsers = users.filter(u => u.id !== user.id);
  localStorage.setItem('eyecare_users', JSON.stringify(filteredUsers));

  // Remove password
  delete passwords[user.id];
  localStorage.setItem('eyecare_passwords', JSON.stringify(passwords));

  // Clear current user
  logoutUser();

  return true;
}

// Change password
export function changePassword(currentPassword: string, newPassword: string): boolean {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }

  // Verify current password
  const passwords = getStoredPasswords();
  const hashedCurrentPassword = hashPassword(currentPassword);

  if (passwords[user.id] !== hashedCurrentPassword) {
    return false;
  }

  // Update password
  passwords[user.id] = hashPassword(newPassword);
  localStorage.setItem('eyecare_passwords', JSON.stringify(passwords));

  return true;
}

// Export user data
export function exportUserData(): string {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('No user logged in');
  }

  const exportData = {
    user: { ...user },
    exportedAt: Date.now(),
    version: '1.0'
  };

  // Remove sensitive data
  delete (exportData.user as any).id;

  return JSON.stringify(exportData, null, 2);
}

// Import user data (merge with existing)
export function importUserData(jsonData: string): boolean {
  try {
    const importData = JSON.parse(jsonData);

    if (!importData.user || !importData.version) {
      throw new Error('Invalid import data format');
    }

    const user = getCurrentUser();
    if (!user) {
      throw new Error('No user logged in');
    }

    // Merge profile data (keep existing ID and auth info)
    if (importData.user.profile) {
      user.profile = { ...user.profile, ...importData.user.profile };
    }

    if (importData.user.preferences) {
      user.preferences = { ...user.preferences, ...importData.user.preferences };
    }

    // Validate merged data
    const validation = validateUser(user);
    if (!validation.isValid) {
      throw new Error(`Invalid imported data: ${validation.errors.join(', ')}`);
    }

    // Update storage
    updateUserInStorage(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    currentUser = user;

    return true;
  } catch (error) {
    console.error('Error importing user data:', error);
    return false;
  }
}