const path = require("path");
const express = require("express");
const multer = require("multer");
const router = express.Router();
const resumeController = require("../controllers/resumeController");
const { authenticate } = require("../middleware/auth");

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file format. Please upload a PDF, DOCX, TXT, or MD file."));
    }
  },
});

const handleResumeUpload = (req, res, next) => {
  upload.single("resume")(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Resume file is too large. Maximum allowed size is 5 MB."
          : err.message || "Invalid file upload.";
      return res.status(400).json({ success: false, message });
    }
    next();
  });
};

// Public endpoints
router.get("/target-roles", resumeController.getTargetRoles);
router.post("/enhance-bullet", resumeController.enhanceBulletPoint);

// Can analyze anonymously or logged-in (optional auth check)
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const jwt = require("jsonwebtoken");
      const token = authHeader.split(" ")[1];
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      // ignore invalid token in optional auth
    }
  }
  next();
};

router.post("/analyze", optionalAuth, resumeController.analyzeResume);
router.post("/analyze-file", optionalAuth, handleResumeUpload, resumeController.analyzeResumeFile);

// Protected endpoints
router.get("/history", authenticate, resumeController.getAnalysisHistory);

module.exports = router;
