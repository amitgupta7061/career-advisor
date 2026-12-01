const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const {
  requireMentor,
  getMentorOverview,
  getAssignedStudents,
  getAssignedStudentDetail,
  sendFeedback,
  listFeedback,
} = require("../controllers/mentorController");

router.use(authenticate, requireMentor);

router.get("/overview", getMentorOverview);
router.get("/students", getAssignedStudents);
router.get("/students/:studentId", getAssignedStudentDetail);
router.get("/feedback", listFeedback);
router.post("/feedback", sendFeedback);

module.exports = router;
