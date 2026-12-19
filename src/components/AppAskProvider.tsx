import { useMemo, type ReactNode } from "react";
import { AskProvider, type AskRenderChoice, type AskTheme } from "@johnhaup/app-kit/ask";
import { AppButton } from "@/components/AppButton";
import { appTextStyle } from "@/components/AppText";
import { MEASUREMENTS } from "@/constants/measurements";
import { useColors } from "@/hooks/useColors";

const VARIANTS = { main: "primary", plain: "outline", destructive: "destructive", cancel: "quiet" } as const;

const renderChoice: AskRenderChoice = (choice, onPress) => (
  <AppButton
    title={choice.label}
    variant={VARIANTS[choice.role ?? "plain"]}
    onPress={onPress}
    testID={`askChoice-${choice.role ?? "plain"}`}
  />
);

/**
 * Draws `ask` (`@/services/ask`) as this app's sheet: the modal surface, AppText's title and body, AppButtons.
 * One at the root; a native modal that asks (Settings) needs its own, inside its layout.
 */
export function AppAskProvider({ children }: { children: ReactNode }) {
  const colors = useColors();
  const theme = useMemo<AskTheme>(
    () => ({
      scrim: colors.shadow,
      scrimOpacity: 0.5,
      sheet: {
        backgroundColor: colors.modalBackground,
        borderTopLeftRadius: MEASUREMENTS.radius.card,
        borderTopRightRadius: MEASUREMENTS.radius.card,
        paddingTop: MEASUREMENTS.spacing.xxl,
        paddingHorizontal: MEASUREMENTS.spacing.gutter,
        paddingBottom: MEASUREMENTS.spacing.base,
      },
      title: appTextStyle("title", colors.textDefault),
      message: appTextStyle("body", colors.textSecondary),
      gap: MEASUREMENTS.spacing.xxl,
    }),
    [colors]
  );
  return (
    <AskProvider theme={theme} renderChoice={renderChoice}>
      {children}
    </AskProvider>
  );
}
