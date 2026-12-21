import { getCachedUser } from "../bookmark-state";

const mockGetUser = jest.fn();
let mockInvalidate: () => void;

jest.mock("@/lib/supabase", () => ({
  createSupabaseBrowser: () => ({
    auth: {
      getUser: mockGetUser,
      onAuthStateChange: (callback: () => void) => { mockInvalidate = callback; },
    },
  }),
}));

const success = { data: { user: { id: "abc" } }, error: null };

afterEach(() => {
  mockInvalidate();
  mockGetUser.mockReset();
});

it("shares a failed lookup, then retries on the next call", async () => {
  mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: new Error("offline") })
    .mockResolvedValueOnce(success);
  const first = getCachedUser();
  expect(getCachedUser()).toBe(first);
  await expect(first).resolves.toBeNull();
  await expect(getCachedUser()).resolves.toEqual(success.data.user);
  expect(mockGetUser).toHaveBeenCalledTimes(2);
});

it("recovers after a rejected lookup", async () => {
  mockGetUser.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(success);
  await expect(getCachedUser()).resolves.toBeNull();
  await expect(getCachedUser()).resolves.toEqual(success.data.user);
});

it("keeps a newer session cached when an older request fails late", async () => {
  let fail!: (_error: Error) => void;
  mockGetUser.mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }))
    .mockResolvedValueOnce(success);
  const stale = getCachedUser();
  mockInvalidate();
  const current = getCachedUser();
  fail(new Error("offline"));
  await expect(stale).resolves.toBeNull();
  expect(getCachedUser()).toBe(current);
});

it("keeps anonymous results cached until auth changes", async () => {
  mockGetUser.mockResolvedValueOnce({
    data: { user: null }, error: { name: "AuthSessionMissingError" },
  });
  const guest = getCachedUser();
  await expect(guest).resolves.toBeNull();
  expect(getCachedUser()).toBe(guest);
});
