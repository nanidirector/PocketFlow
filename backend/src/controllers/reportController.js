const {
  generateExpenseReport
} = require("../services/reportService");

async function downloadReport(req, res, next) {
  try {
    const { start, end } = req.body ?? {};

    const csv = await generateExpenseReport({
      user: req.user,
      start,
      end
    });

    const fileName =
      start && end
        ? `PocketFlow-${start}-to-${end}.csv`
        : "PocketFlow-All-Transactions.csv";

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`
    );

    res.setHeader(
      "Cache-Control",
      "private, no-store"
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no"
    );

    return res.status(200).send(csv);
  } catch (error) {
    if (error.status === 401) {
      return res.status(401).json({
        code: "PREMIUM_REQUIRED",
        message: "Premium membership required."
      });
    }

    if (
      error.status === 400 ||
      error.status === 404
    ) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    return next(error);
  }
}

module.exports = {
  downloadReport
};