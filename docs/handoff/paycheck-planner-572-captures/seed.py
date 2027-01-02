from pathlib import Path

path = Path("src/utils/demoData.ts")
source = path.read_text()
start = source.index("  return {\n    incomeSources: [brightline, mesa],")
end = source.index("\n}", start)
fixture = '''  const dates = [-1, 0, 1, 0].map((offset) =>
    format(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset), ISO_DATE)
  );
  const expenses: Expense[] = ["Yesterday bill", "Today bill", "Tomorrow bill", "Undated bill"].map(
    (payee, index) => ({
      id: `qa-bill-${index}`,
      payee,
      amount: (index + 1) * 11,
      isRecurring: index !== 3,
      linkSchedule: index === 3 ? undefined : "every-2-weeks",
      repeatStart: index === 3 ? undefined : dates[index],
    })
  );
  return {
    incomeSources: [brightline],
    expenses,
    assignments: expenses.map((expense, index) => ({
      id: `qa-assignment-${index}`,
      expenseId: expense.id,
      employerId: brightline.id,
      payDate: brightlineDate,
      dueDate: index === 3 ? undefined : dates[index],
    })),
  };'''
assert start < end
path.write_text(source[:start] + fixture + source[end:])
