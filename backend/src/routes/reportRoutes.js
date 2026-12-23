const router = require("express").Router();

const {
  requireUser
} = require("../middleware/authMiddleware");

const {
  downloadReport
} = require("../controllers/reportController");

router.post(
  "/download",
  requireUser,
  downloadReport
);

module.exports = router;