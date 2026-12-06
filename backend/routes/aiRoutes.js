const express = require("express");
const {
    chatWithAssistant,
    summarizeDigitalResource,
    summarizeCustomText
} = require("../controllers/aiController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.post("/chat", authMiddleware, chatWithAssistant);
router.get("/summarize/:resourceId", authMiddleware, validateObjectId("resourceId"), summarizeDigitalResource);
router.post("/summarize-text", authMiddleware, summarizeCustomText);

module.exports = router;
