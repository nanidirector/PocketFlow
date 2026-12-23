const { Op } = require("sequelize");

const Expense = require("../models/Expense");

const {
  uploadExpenseReport
} = require("./s3Service");

const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

function reportError(status, message) {
  const error = new Error(message);

  error.status = status;

  return error;
}

function validDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function csvCell(value) {
  const text = String(value ?? "");

  const safe = /^[\s\u0000-\u001f]*[=+@＝＋＠－-]/u.test(text)
    ? "'" + text
    : text;

  return '"' + safe.replaceAll('"', '""') + '"';
}

function formatAmount(amount) {
  const value = String(amount);

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error(
      "Invalid stored transaction amount."
    );
  }

  const [whole, fraction = ""] = value.split(".");

  return whole + "." + fraction.padEnd(2, "0");
}

function buildCSV(rows) {
  const lines = [
    [
      "Date",
      "Description",
      "Category",
      "Income (INR)",
      "Expense (INR)",
      "Notes"
    ].map(csvCell).join(",")
  ];

  for (const row of rows) {
    if (
      row.type !== "income" &&
      row.type !== "expense"
    ) {
      throw new Error(
        "Invalid stored transaction type."
      );
    }

    const amount = formatAmount(row.amount);

    lines.push(
      [
        dateFormat.format(new Date(row.createdAt)),
        row.description,
        row.category,
        row.type === "income" ? amount : "0.00",
        row.type === "expense" ? amount : "0.00",
        row.note
      ].map(csvCell).join(",")
    );
  }

  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

async function generateExpenseReport({
  user,
  start,
  end
}) {
  if (
    !Number.isSafeInteger(user?.id) ||
    user.id < 1
  ) {
    throw reportError(
      401,
      "Please log in again."
    );
  }

  if (
    user.isPremium !== true &&
    user.isPremium !== 1
  ) {
    throw reportError(
      401,
      "Premium membership required."
    );
  }

  const where = {
    userId: user.id
  };

  if (
    start !== undefined ||
    end !== undefined
  ) {
    if (
      !validDate(start) ||
      !validDate(end) ||
      start > end
    ) {
      throw reportError(
        400,
        "Enter a valid start and end date."
      );
    }

    const from = new Date(
      start + "T00:00:00+05:30"
    );

    const until = new Date(
      end + "T00:00:00+05:30"
    );

    until.setUTCDate(
      until.getUTCDate() + 1
    );

    where.createdAt = {
      [Op.gte]: from,
      [Op.lt]: until
    };
  }

  const rows = await Expense.findAll({
    where,

    attributes: [
      "createdAt",
      "description",
      "category",
      "type",
      "amount",
      "note"
    ],

    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"]
    ],

    raw: true
  });

  if (rows.length === 0) {
    throw reportError(
      404,
      "No transactions found for this period."
    );
  }

  const report = await uploadExpenseReport({
    userId: user.id,
    csv: buildCSV(rows)
  });

  return {
    fileName: report.fileName,
    downloadUrl: report.downloadUrl,
    expiresIn: report.expiresIn,
    totalTransactions: rows.length
  };
}

module.exports = {
  generateExpenseReport
};