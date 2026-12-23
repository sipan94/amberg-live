/** Unknown address, e.g. from an old link. */
import { Stack } from "expo-router";

import { ErrorState } from "@/components/ui";
import { ApiError } from "@/lib/api";

export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ErrorState error={new ApiError("", 404)} />
    </>
  );
}
