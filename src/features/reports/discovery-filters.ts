import { publicStatuses } from "./public-projection";

export function invalidDiscoveryFilters(params: URLSearchParams) {
  const checks: Record<string, (value: string) => boolean> = {
    category: value => /^[a-z0-9-]{1,80}$/.test(value),
    status: value => value === "all" || publicStatuses.some(status => status === value),
    date: value => ["all", "7", "30"].includes(value),
    distance: value => ["all", "1", "3"].includes(value),
    page: value => /^[1-9][0-9]{0,2}$/.test(value),
    view: value => ["list", "map"].includes(value),
  };
  return Object.entries(checks).filter(([key, valid]) => {
    const value = params.get(key);
    return value !== null && !valid(value);
  }).map(([key]) => key);
}
