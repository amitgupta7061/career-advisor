const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const {
  requireAdmin,
  listUsers,
  updateUserStatusOrRole,
  assignMentor,
  getPlatformAnalytics,
} = require("../controllers/adminController");

router.use(authenticate, requireAdmin);

router.get("/users", listUsers);
router.patch("/users/:id", updateUserStatusOrRole);
router.post("/mentor-assignments", assignMentor);
router.get("/analytics", getPlatformAnalytics);

module.exports = router;
