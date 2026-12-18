const categories = [
  "Food",
  "Petrol",
  "Travel",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Salary",
  "Other",
];

function readExpense(body) {
  // Validate amount data type
  if (
    typeof body?.amount !== "string" &&
    typeof body?.amount !== "number"
  ) {
    return {
      error: "Enter the amount you spent.",
    };
  }

  const amount = String(body.amount).trim();

  // Validate positive amount and decimal places
  if (
    !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
    Number(amount) <= 0
  ) {
    return {
      error: "Enter a positive amount with up to two decimal places.",
    };
  }

  // Validate description
  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  if (!description || description.length > 160) {
    return {
      error: "Enter a description between 1 and 160 characters.",
    };
  }

  // Validate category
  if (!categories.includes(body.category)) {
    return {
      error: "Choose a valid expense category.",
    };
  }

  // Format amount to two decimal places
  const [whole, fraction = ""] = amount.split(".");

  const decimal =
    String(Number(whole)) +
    "." +
    fraction.padEnd(2, "0");

  // Return only validated fields
  return {
    value: {
      amount: decimal,
      description,
      category: body.category,
    },
  };
}

module.exports = {
  readExpense,
  categories,
};