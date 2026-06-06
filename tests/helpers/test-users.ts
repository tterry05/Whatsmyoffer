export interface MockUser {
  id: string;
  email: string;
  user_metadata?: Record<string, unknown>;
}

export const TEST_USER_1: MockUser = {
  id: "usr_00000000000000000000000001",
  email: "test-user-1@whatsmyoffer.com",
  user_metadata: {
    fullName: "Test User One",
  },
};

export const TEST_USER_2: MockUser = {
  id: "usr_00000000000000000000000002",
  email: "test-user-2@whatsmyoffer.com",
  user_metadata: {
    fullName: "Test User Two",
  },
};

export const mockUserList = [TEST_USER_1, TEST_USER_2];

export function createMockUser(overrides?: Partial<MockUser>): MockUser {
  const index = Math.floor(Math.random() * 100000);
  const defaultMetadata = { fullName: `Test User ${index}` };
  return {
    id: `usr_${index.toString().padStart(26, "0")}`,
    email: `test-user-${index}@whatsmyoffer.com`,
    ...overrides,
    user_metadata: {
      ...defaultMetadata,
      ...overrides?.user_metadata,
    },
  };
}
