import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const WISHLIST_KEY = "miishkaah_wishlist_v1";

function readWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(WISHLIST_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function writeWishlist(ids: string[]) {
  window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(new Set(ids))));
}

// Returns the Set of product_ids currently in the user's wishlist.
export function useWishlistIds() {
  const query = useQuery({
    queryKey: ["wishlist-ids"],
    queryFn: async () => readWishlist(),
  });
  return new Set(query.data ?? []);
}

export function useToggleWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, on }: { productId: string; on: boolean }) => {
      const current = readWishlist();
      writeWishlist(on ? [...current, productId] : current.filter((id) => id !== productId));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wishlist-ids"] });
      qc.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}
