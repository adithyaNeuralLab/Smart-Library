const DigitalResource = require("../models/DigitalResource");
const { answerLibraryQuery } = require("../services/aiAssistantService");
const { analyzeDocumentContent } = require("../services/aiDocumentService");
const { sanitizeString } = require("../utils/sanitize");

const chatWithAssistant = async (req, res, next) => {
    try {
        const message = sanitizeString(req.body.message, 500);
        if (!message) {
            return res.status(400).json({ message: "Please enter a question for the AI Assistant." });
        }
        const response = await answerLibraryQuery(req.user.userId, message);
        res.json(response);
    } catch (error) {
        next(error);
    }
};

const summarizeDigitalResource = async (req, res, next) => {
    try {
        const doc = await DigitalResource.findById(req.params.resourceId);
        if (!doc) return res.status(404).json({ message: "Digital resource not found" });

        if (!doc.allowedRoles.includes(req.user.role) && req.user.role !== "super_admin" && req.user.role !== "admin") {
            return res.status(403).json({ message: "You do not have access to this resource." });
        }

        const sourceText = doc.extractedText || doc.description || doc.title;
        const analysis = analyzeDocumentContent(doc.title, sourceText);
        res.json({
            resourceId: doc._id,
            title: doc.title,
            ...analysis
        });
    } catch (error) {
        next(error);
    }
};

const summarizeCustomText = async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 150) || "Study Material";
        const content = sanitizeString(req.body.content, 30000);
        if (!content || content.length < 30) {
            return res.status(400).json({ message: "Provide at least 30 characters of text to summarize." });
        }

        const analysis = analyzeDocumentContent(title, content);
        res.json({ title, ...analysis });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    chatWithAssistant,
    summarizeDigitalResource,
    summarizeCustomText
};
