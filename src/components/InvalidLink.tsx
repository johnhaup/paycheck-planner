import { useEffect } from "react";
import { useRouter } from "expo-router";

/**
 * What a sheet renders when its link points at nothing (a pay date that is no date, an unknown
 * income source or bill): the sheet closes and the screen under it stays as it was. A link that
 * started the app has nothing under it, so that one lands on Paychecks (#523).
 */
export function InvalidLink() {
  const router = useRouter();

  useEffect(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }, [router]);

  return null;
}
