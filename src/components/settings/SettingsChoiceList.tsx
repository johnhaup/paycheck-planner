import { useCallback, useMemo, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useColumns } from "@/hooks/useColumns";
import { AppColumns } from "@/components/AppColumns";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useGutters } from "@/hooks/useGutters";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useColors } from "@/hooks/useColors";
import { useGroupedRowStyles } from "@/hooks/useGroupedRowStyles";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { highlightOnPress } from "@/constants/press";
import { useScrollKeptOnResize } from "@/hooks/useScrollKeptOnResize";
import { hapticSelection } from "@/utils/haptics";

export interface Choice {
  key: string;
  label: string;
  detail?: string;
}

interface Props {
  choices: Choice[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

/**
 * Single-select list with a checkmark, for the language and currency screens. On a regular-width
 * window (a foldable unfolded, tablets) the choices run down the first column, then the second, so
 * no row crosses the fold.
 */
export function SettingsChoiceList({ choices, selectedKey, onSelect }: Props) {
  const colors = useColors();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const keptScroll = useScrollKeptOnResize(scrollRef);
  const gutters = useGutters();
  const bottomPadding = useBottomPadding();
  const columns = useColumns();
  const contentStyle = useMemo(() => [styles.content, gutters, bottomPadding], [gutters, bottomPadding]);
  const listStyle = useMemo(() => ({ backgroundColor: colors.modalBackground }), [colors]);

  const split = columns ? Math.ceil(choices.length / 2) : choices.length;
  const renderGroup = (group: Choice[]) =>
    group.map((choice, index) => (
      <ChoiceRow
        key={choice.key}
        choice={choice}
        selected={choice.key === selectedKey}
        isFirst={index === 0}
        isLast={index === group.length - 1}
        onSelect={onSelect}
      />
    ));

  return (
    <ScrollView
      ref={scrollRef}
      {...keptScroll}
      style={listStyle}
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="automatic"
    >
      <AppColumns
        inner={MEASUREMENTS.spacing.gutter}
        first={renderGroup(choices.slice(0, split))}
        second={renderGroup(choices.slice(split))}
      />
    </ScrollView>
  );
}

interface ChoiceRowProps {
  choice: Choice;
  selected: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSelect: (key: string) => void;
}

function ChoiceRow({ choice, selected, isFirst, isLast, onSelect }: ChoiceRowProps) {
  const colors = useColors();
  const groupedStyles = useGroupedRowStyles(isFirst, isLast);

  const handlePress = useCallback(() => {
    if (!selected) hapticSelection();
    onSelect(choice.key);
  }, [onSelect, choice.key, selected]);

  const rowStyle = useMemo(
    () => highlightOnPress(groupedStyles.row, colors.rowPressed),
    [groupedStyles, colors]
  );

  const accessibilityState = useMemo(() => ({ selected }), [selected]);

  return (
    <View style={groupedStyles.container}>
      <Pressable
        style={rowStyle}
        onPress={handlePress}
        accessibilityRole="radio"
        accessibilityState={accessibilityState}
      >
        {/* One text node: as its own node the System default row's detail ("English") is a second
            element with a language's name, and on Android a tap on that name lands on this row (HAU-304) */}
        <AppText variant="body" style={styles.text}>
          {choice.label}
          {choice.detail ? <AppText variant="meta">{`\n${choice.detail}`}</AppText> : null}
        </AppText>
        {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  text: {
    flex: 1,
  },
});
