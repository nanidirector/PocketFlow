const {
  generateExpenseReport
} = require("../services/reportService");

async function downloadReport(req, res, next) {
  try {
    const { start, end } = req.body ?? {};

    const report = await generateExpenseReport({
      user: req.user,
      start,
      end
    });

    return res.status(200).json(report);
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