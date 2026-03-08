const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const Child = require('../models/Child');
const { protect } = require('../middleware/auth');
const { buildRecommendationProfile, recommendActivities } = require('../utils/activityRecommendation');
const { rerankActivitiesWithOllama } = require('../utils/ollamaActivityRecommendation');
const recommendationTemplateActivities = require('../data/recommendationTemplateActivities');

const normalizeActivityTitle = (value) => String(value || '').trim().toLowerCase();

const getCompletedActivitySets = (completedActivities = []) => {
    const completedIdSet = new Set();
    const completedTitleSet = new Set();

    for (const entry of completedActivities) {
        const id = String(entry?.activityId || '').trim();
        const title = normalizeActivityTitle(entry?.activityTitle);
        if (id) completedIdSet.add(id);
        if (title) completedTitleSet.add(title);
    }

    return { completedIdSet, completedTitleSet };
};

const withCompletedStatus = (recommendations = [], completedActivities = []) => {
    const { completedIdSet, completedTitleSet } = getCompletedActivitySets(completedActivities);

    return recommendations.map((activity) => {
        const activityId = String(activity?._id || activity?.id || '').trim();
        const activityTitle = normalizeActivityTitle(activity?.title);
        const isCompleted =
            (activityId && completedIdSet.has(activityId)) ||
            (activityTitle && completedTitleSet.has(activityTitle));

        if (isCompleted) {
            return { ...activity, status: 'completed' };
        }

        return activity?.status ? activity : { ...activity, status: 'pending' };
    });
};

router.use(protect);

// Get all activities
router.get('/', async (req, res) => {
    try {
        const { category } = req.query;
        const query = category ? { category } : {};
        const activities = await Activity.find(query);
        res.json(activities);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get recommended activities for a child
router.get('/recommend/:childId', async (req, res) => {
    try {
        const child = await Child.findById(req.params.childId);
        if (!child) return res.status(404).json({ error: 'Child not found' });

        const strategy = String(req.query.strategy || 'balanced').trim().toLowerCase();
        const useFastStrategy = strategy === 'fast' || strategy === 'rule-based';

        const dbActivities = await Activity.find();
        const profile = buildRecommendationProfile(child, {
            emotion: req.query.emotion,
            interests: req.query.interests,
            financialStatus: req.query.financialStatus,
            socialStatus: req.query.socialStatus
        });
        const limit = Math.max(1, Math.min(12, parseInt(req.query.limit, 10) || 6));
        const normalizeTitle = (title) => String(title || '').trim().toLowerCase();
        const dbPlain = dbActivities.map((activity) => (typeof activity.toObject === 'function' ? activity.toObject() : activity));

        const existingTitles = new Set(dbPlain.map((activity) => normalizeTitle(activity.title)));
        const templateCandidates = recommendationTemplateActivities.filter(
            (activity) => !existingTitles.has(normalizeTitle(activity.title))
        );

        const candidatePool = [...dbPlain, ...templateCandidates];
        if (candidatePool.length === 0) {
            return res.json([]);
        }

        let recommendedActivities = [];
        let engine = 'rule-based';

        if (useFastStrategy) {
            recommendedActivities = recommendActivities(candidatePool, profile, limit);
        } else {
            // Build a larger ranked pool first, then let Ollama (tinyllama) rerank it.
            const candidateLimit = Math.max(limit * 2, 12);
            const scoredCandidates = recommendActivities(candidatePool, profile, candidateLimit);
            const llmResult = await rerankActivitiesWithOllama(scoredCandidates, profile, limit);

            if (!llmResult.usedOllama) {
                console.warn(`[activities] Ollama fallback in use: ${llmResult.reason}`);
            } else {
                engine = 'ollama';
            }

            recommendedActivities = llmResult.recommendations;
        }

        const recommendations = withCompletedStatus(recommendedActivities, child.completedActivities);
        res.set('X-Recommendation-Engine', engine);
        res.set('X-Recommendation-Strategy', useFastStrategy ? 'fast' : 'balanced');
        res.json(recommendations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark an activity as completed for a child
router.post('/complete/:childId', async (req, res) => {
    try {
        const { activityId, activityTitle } = req.body || {};
        const safeActivityId = String(activityId || '').trim();
        const safeActivityTitle = String(activityTitle || '').trim();

        if (!safeActivityId && !safeActivityTitle) {
            return res.status(400).json({ error: 'activityId or activityTitle is required' });
        }

        const child = await Child.findById(req.params.childId);
        if (!child) {
            return res.status(404).json({ error: 'Child not found' });
        }

        if (req.user?.role === 'parent' && String(child.parent) !== String(req.user._id)) {
            return res.status(403).json({ error: 'Not authorized to update this child' });
        }

        if (!Array.isArray(child.completedActivities)) {
            child.completedActivities = [];
        }

        const normalizedTitle = normalizeActivityTitle(safeActivityTitle);
        const existingCompletion = child.completedActivities.find((entry) => {
            const entryId = String(entry?.activityId || '').trim();
            const entryTitle = normalizeActivityTitle(entry?.activityTitle);
            return (safeActivityId && entryId === safeActivityId) || (normalizedTitle && entryTitle === normalizedTitle);
        });

        if (existingCompletion) {
            existingCompletion.completedAt = new Date();
            if (!existingCompletion.activityId && safeActivityId) {
                existingCompletion.activityId = safeActivityId;
            }
            if (!existingCompletion.activityTitle && safeActivityTitle) {
                existingCompletion.activityTitle = safeActivityTitle;
            }
        } else {
            child.completedActivities.push({
                activityId: safeActivityId || undefined,
                activityTitle: safeActivityTitle || undefined,
                completedAt: new Date()
            });
        }

        await child.save();

        res.json({
            success: true,
            message: 'Activity marked as complete.',
            completedActivities: child.completedActivities
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
