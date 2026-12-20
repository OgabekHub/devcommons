import { act, renderHook } from "@testing-library/react";
import { usePaginatedList } from "@/lib/use-paginated-list";

const options = {
  type: "snippets" as const,
  initialItems: [{ id: "initial" }],
  initialTotal: 2,
  facet: "ALL",
  tags: [] as string[],
  sort: "newest" as const,
};

it("ignores the previous page while a new query is debouncing", async () => {
  jest.useFakeTimers();
  const originalFetch = global.fetch;
  let resolvePage!: (_response: Response) => void;
  const previous = new Promise<Response>((resolve) => { resolvePage = resolve; });
  const response = (id: string) =>
    ({ ok: true, json: async () => ({ items: [{ id }], total: 1 }) }) as Response;
  const fetchMock = jest.fn().mockReturnValueOnce(previous).mockResolvedValue(response("match"));
  global.fetch = fetchMock;
  try {
    const { result, rerender } = renderHook(
      (query: string) => usePaginatedList({ ...options, query }),
      { initialProps: "" }
    );
    act(() => result.current.loadMore());
    rerender("react");
    await act(async () => resolvePage(response("stale")));
    expect(result.current.items).toEqual(options.initialItems);
    act(() => result.current.loadMore());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => { jest.advanceTimersByTime(350); });
    expect(result.current.items).toEqual([{ id: "match" }]);
    expect(result.current.loading).toBe(false);
  } finally {
    global.fetch = originalFetch;
    jest.useRealTimers();
  }
});
