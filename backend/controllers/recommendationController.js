const { getHybridRecommendations } = require("../services/recommendationService");

const getRecommendations = async (req, res, next) => {
    try {
        const result = await getHybridRecommendations(req.user.userId, 8);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

module.exports = { getRecommendations };
