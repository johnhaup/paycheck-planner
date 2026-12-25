import { useLocalSearchParams } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ExpenseForm } from "@/components/expenseForm";
import { KeyboardBackdrop } from "@/components/KeyboardBackdrop";

// A modal reads its own safe area: iPhone Duo centres it clear of the status column when unfolded
export default function ExpenseFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <SafeAreaProvider>
      <ExpenseForm id={id} />
      <KeyboardBackdrop />
    </SafeAreaProvider>
  );
}
