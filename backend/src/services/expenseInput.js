const groups = {
  expense: [
    "Food",
    "Petrol",
    "Travel",
    "Shopping",
    "Bills",
    "Health",
    "Entertainment",
    "Other"
  ],

  income: [
    "Salary",
    "Freelance",
    "Business",
    "Interest",
    "Bonus",
    "Gift",
    "Refund",
    "Investment",
    "Income"
  ]
};

const categories = [
  ...groups.expense,
  ...groups.income
];

function readExpense(body) {
  if (
    typeof body?.amount !== "string" &&
    typeof body?.amount !== "number"
  ) {
    return {
      error: "Enter a transaction amount."
    };
  }

  const amount = String(body.amount).trim();

  if (
    !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
    Number(amount) <= 0
  ) {
    return {
      error: "Enter a valid positive amount."
    };
  }

  if (
    !["expense", "income"].includes(body.type)
  ) {
    return {
      error: "Invalid transaction type."
    };
  }

  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  if (
    !description ||
    description.length > 160
  ) {
    return {
      error: "Enter a description of 1 to 160 characters."
    };
  }

  if (
    !groups[body.type].includes(body.category)
  ) {
    return {
      error: "Invalid category for this transaction type."
    };
  }

  const [whole, fraction = ""] =
    amount.split(".");

  const decimal =
    String(Number(whole)) +
    "." +
    fraction.padEnd(2, "0");

  const value = {
    type: body.type,
    amount: decimal,
    description,
    category: body.category
  };

  if (body.note !== undefined) {
    if (
      body.note !== null &&
      typeof body.note !== "string"
    ) {
      return {
        error: "Note must be text."
      };
    }

    const note = body.note?.trim() || null;

    if (note && note.length > 255) {
      return {
        error: "Use at most 255 characters for the note."
      };
    }

    value.note = note;
  }

  return { value };
}

module.exports = {
  readExpense,
  categories,
  groups
};