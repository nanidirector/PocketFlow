const categories = [
  "Food",
  "Petrol",
  "Travel",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Salary",
  "Other"
];

function readExpense(body) {
  if (
    typeof body?.amount !== "string" &&
    typeof body?.amount !== "number"
  ) {
    return {
      error: "Enter the amount you spent."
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

  if (!categories.includes(body.category)) {
    return {
      error: "Choose a valid category."
    };
  }

  const [whole, fraction = ""] = amount.split(".");

  const decimal =
    String(Number(whole)) +
    "." +
    fraction.padEnd(2, "0");

  const value = {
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

  return {
    value
  };
}

module.exports = {
  readExpense,
  categories
};