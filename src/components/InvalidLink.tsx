import { useEffect } from "react";
import { useRouter } from "expo-router";

/**
 * What a sheet renders when its link points at nothing (a pay date that is no date, an unknown
 * income source or bill): the sheet closes and the screen under it stays as it was. The tabs are
 * always under it, also when the link started the app (`unstable_settings.anchor`, #525).
 */
export function InvalidLink() {
  const router = useRouter();

  useEffect(() => {
    router.back();
  }, [router]);

  return null;
}
