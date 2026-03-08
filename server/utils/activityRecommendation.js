const datasetToInternalMap = {
    natural: 'calm',
    neutral: 'calm',
    calm: 'calm',
    anger: 'frustrated',
    angry: 'frustrated',
    fear: 'anxious',
    fearful: 'anxious',
    joy: 'happy',
    happy: 'happy',
    sadness: 'sad',
    sad: 'sad',
    surprise: 'excited',
    surprised: 'excited',
    excited: 'excited',
    frustrated: 'frustrated',
    anxious: 'anxious',
    disgust: 'frustrated',
    disgusted: 'frustrated'
};

const socialStatusMap = {
    alone: 0,
    'with-parent': 1,
    group: 2,
    community: 3
};

const socialRequirementMap = {
    none: 0,
    low: 1,
    medium: 2,
    high: 3
};

const childFinancialStatusMap = {
    low: 0,
    medium: 1,
    high: 2
};

const activityCostMap = {
    free: 0,
    low: 1,
    medium: 2,
    high: 3
};

const allCategories = ['emotional', 'social', 'behavioral'];
const interestAliasMap = {
    cartoons: ['cartoons', 'cartoon', 'animation', 'animated', 'art', 'drawing', 'play-based'],
    cartoon: ['cartoon', 'cartoons', 'animation', 'animated', 'art', 'drawing', 'play-based'],
    crafting: ['crafting', 'craft', 'art', 'drawing', 'creative', 'hands-on', 'artistic'],
    dance: ['dance', 'dancing', 'rhythm'],
    music: ['music', 'song', 'songs', 'rhythm', 'melody'],
    nature: ['nature', 'outdoor', 'garden', 'plants'],
    art: ['art', 'drawing', 'creative', 'artistic', 'crafting'],
    drawing: ['drawing', 'art', 'creative', 'crafting'],
    reading: ['reading', 'stories'],
    stories: ['stories', 'reading'],
    'play based': ['play based', 'play-based', 'playbased', 'play'],
    'play-based': ['play-based', 'play based', 'playbased', 'play'],
    playbased: ['playbased', 'play-based', 'play based', 'play']
};

function clamp01(value) {
    return Math.max(0, Math.min(1, value));
}

function normalizeText(value) {
    return String(value || '').trim().toLowerCase();
}

function normalizeEmotion(value) {
    const key = normalizeText(value);
    return datasetToInternalMap[key] || key || 'calm';
}

function normalizeFinancialStatus(value) {
    const key = normalizeText(value);
    if (key === 'financially poor' || key === 'poor') return 'low';
    if (key === 'financially rich' || key === 'rich') return 'high';
    if (key === 'financialy stable' || key === 'financially stable' || key === 'stable') return 'medium';
    return key || 'medium';
}

function normalizeSocialStatus(value) {
    const key = normalizeText(value);
    if (key === 'with parents' || key === 'with parent') return 'with-parent';
    if (key === 'group') return 'community';
    return key || 'alone';
}

function normalizeStringList(input) {
    if (Array.isArray(input)) {
        return input
            .flatMap((item) => String(item || '').split(','))
            .map((item) => normalizeText(item))
            .filter(Boolean);
    }

    if (typeof input === 'string') {
        return input
            .split(',')
            .map((item) => normalizeText(item))
            .filter(Boolean);
    }

    return [];
}

function expandInterestAliases(interests) {
    const normalized = normalizeStringList(interests);
    const expanded = new Set();

    for (const interest of normalized) {
        expanded.add(interest);
        const aliases = interestAliasMap[interest] || [];
        for (const alias of aliases) {
            const normalizedAlias = normalizeText(alias);
            if (normalizedAlias) expanded.add(normalizedAlias);
        }
    }

    return expanded;
}

function scoreFinancialFit(financialStatus, costLevel) {
    const childBudget = childFinancialStatusMap[normalizeText(financialStatus)];
    const activityCost = activityCostMap[normalizeText(costLevel)];

    const safeChildBudget = Number.isFinite(childBudget) ? childBudget : childFinancialStatusMap.medium;
    const safeActivityCost = Number.isFinite(activityCost) ? activityCost : activityCostMap.free;

    if (safeChildBudget >= safeActivityCost) return 1;
    const gap = safeActivityCost - safeChildBudget;
    return clamp01(1 - gap * 0.35);
}

function scoreSocialFit(socialStatus, activityRequirement) {
    const childSocialLevel = socialStatusMap[normalizeText(socialStatus)];
    const requirementLevel = socialRequirementMap[normalizeText(activityRequirement)];

    const safeChildLevel = Number.isFinite(childSocialLevel) ? childSocialLevel : socialStatusMap.alone;
    const safeRequirement = Number.isFinite(requirementLevel) ? requirementLevel : socialRequirementMap.none;

    if (safeChildLevel >= safeRequirement) return 1;
    const gap = safeRequirement - safeChildLevel;
    return clamp01(1 - gap * 0.3);
}

function scoreInterestFit(childInterests, activityInterestTags) {
    const normalizedChildInterests = [...new Set(normalizeStringList(childInterests))];
    const normalizedActivityTags = normalizeStringList(activityInterestTags);

    if (normalizedChildInterests.length === 0) {
        return {
            score: 0.5,
            matchedInterests: [],
            matchedRequestedInterests: [],
            matchedRequestedInterestCount: 0,
            requestedCoverage: 0,
            activityTagCoverage: 0
        };
    }

    if (normalizedActivityTags.length === 0) {
        return {
            score: 0,
            matchedInterests: [],
            matchedRequestedInterests: [],
            matchedRequestedInterestCount: 0,
            requestedCoverage: 0,
            activityTagCoverage: 0
        };
    }

    const expandedChildInterestSet = expandInterestAliases(normalizedChildInterests);
    const activityTagSet = new Set(normalizedActivityTags);
    const matchedInterests = [...new Set(normalizedActivityTags.filter((tag) => expandedChildInterestSet.has(tag)))];
    const matchedRequestedInterests = normalizedChildInterests.filter((interest) => {
        const aliases = interestAliasMap[interest] || [];
        const aliasSet = new Set([interest, ...aliases.map((alias) => normalizeText(alias)).filter(Boolean)]);
        for (const alias of aliasSet) {
            if (activityTagSet.has(alias)) return true;
        }
        return false;
    });
    const requestedCoverage = matchedRequestedInterests.length / normalizedChildInterests.length;
    const activityTagCoverage = matchedInterests.length / normalizedActivityTags.length;
    const score = clamp01((requestedCoverage * 0.8) + (activityTagCoverage * 0.2));

    return {
        score,
        matchedInterests,
        matchedRequestedInterests,
        matchedRequestedInterestCount: matchedRequestedInterests.length,
        requestedCoverage,
        activityTagCoverage
    };
}

function resolveLatestDetectedEmotion(child, overrideEmotion) {
    if (overrideEmotion) return normalizeEmotion(overrideEmotion);

    const history = Array.isArray(child?.emotionHistory) ? child.emotionHistory : [];
    const latest = history[history.length - 1];
    if (latest) {
        return normalizeEmotion(latest.internalEmotion || latest.emotion || child.currentEmotion);
    }

    return normalizeEmotion(child?.currentEmotion);
}

function buildRecommendationProfile(child, overrides = {}) {
    const overrideInterests = overrides.interests;
    const parsedOverrideInterests = normalizeStringList(overrideInterests);
    const hasExplicitInterestOverride = Object.prototype.hasOwnProperty.call(overrides, 'interests')
        && overrideInterests !== undefined;

    const effectiveInterests = hasExplicitInterestOverride
        ? parsedOverrideInterests
        : normalizeStringList(child?.interests || []);

    return {
        latestEmotion: resolveLatestDetectedEmotion(child, overrides.emotion),
        interests: effectiveInterests,
        financialStatus: normalizeFinancialStatus(overrides.financialStatus) || normalizeFinancialStatus(child?.financialStatus) || 'medium',
        socialStatus: normalizeSocialStatus(overrides.socialStatus) || normalizeSocialStatus(child?.socialStatus) || 'alone'
    };
}

function scoreActivity(activity, profile) {
    const emotionScore = clamp01(Number((activity?.emotionMapping || {})[profile.latestEmotion] ?? 0.5));
    const interestFit = scoreInterestFit(profile.interests, activity?.interestTags || []);
    const financialScore = scoreFinancialFit(profile.financialStatus, activity?.costLevel);
    const socialScore = scoreSocialFit(profile.socialStatus, activity?.socialRequirement);

    const hasInterestSelection = Array.isArray(profile?.interests) && profile.interests.length > 0;
    const weights = hasInterestSelection
        ? {
            emotion: 0.2,
            interests: 0.6,
            financial: 0.12,
            social: 0.08
        }
        : {
            emotion: 0.4,
            interests: 0.25,
            financial: 0.2,
            social: 0.15
        };

    let weightedScore =
        emotionScore * weights.emotion +
        interestFit.score * weights.interests +
        financialScore * weights.financial +
        socialScore * weights.social;

    if (hasInterestSelection) {
        if (interestFit.matchedRequestedInterestCount === 0) {
            weightedScore *= 0.35;
        } else {
            const interestCoverageBonus = Math.min(0.15, interestFit.requestedCoverage * 0.12);
            weightedScore = clamp01(weightedScore + interestCoverageBonus);
        }
    }

    return {
        ...activity,
        recommendationScore: Math.round(clamp01(weightedScore) * 10000) / 100,
        recommendationFactors: {
            emotionScore: Math.round(emotionScore * 100),
            interestScore: Math.round(interestFit.score * 100),
            financialScore: Math.round(financialScore * 100),
            socialScore: Math.round(socialScore * 100),
            matchedInterests: interestFit.matchedInterests,
            matchedRequestedInterests: interestFit.matchedRequestedInterests,
            matchedRequestedInterestCount: interestFit.matchedRequestedInterestCount
        },
        recommendationContext: {
            basedOnEmotion: profile.latestEmotion,
            financialStatus: profile.financialStatus,
            socialStatus: profile.socialStatus
        }
    };
}

function buildCategoryBalancedRecommendations(scoredActivities, limit = 6, options = {}) {
    const safeLimit = Math.max(1, Number(limit) || 6);
    const sorted = [...scoredActivities].sort((a, b) => b.recommendationScore - a.recommendationScore);
    const enforceCategoryBalance = options.enforceCategoryBalance !== false;

    if (!enforceCategoryBalance) {
        return sorted.slice(0, safeLimit);
    }

    if (safeLimit < allCategories.length) {
        return sorted.slice(0, safeLimit);
    }

    const selected = [];
    const selectedIds = new Set();
    const byCategory = {};

    for (const category of allCategories) {
        byCategory[category] = sorted.filter((activity) => normalizeText(activity.category) === category);
    }

    // Ensure at least one recommendation per required category if available.
    for (const category of allCategories) {
        const pick = byCategory[category][0];
        if (pick && !selectedIds.has(String(pick._id))) {
            selected.push(pick);
            selectedIds.add(String(pick._id));
        }
    }

    if (selected.length >= safeLimit) {
        return selected.slice(0, safeLimit);
    }

    const cursors = {};
    for (const category of allCategories) cursors[category] = 1;

    while (selected.length < safeLimit) {
        let added = false;

        for (const category of allCategories) {
            const items = byCategory[category];
            const cursor = cursors[category];
            const candidate = items[cursor];
            if (!candidate) continue;

            cursors[category] = cursor + 1;
            const id = String(candidate._id);
            if (selectedIds.has(id)) continue;
            selected.push(candidate);
            selectedIds.add(id);
            added = true;

            if (selected.length >= safeLimit) break;
        }

        if (!added) break;
    }

    if (selected.length < safeLimit) {
        for (const candidate of sorted) {
            const id = String(candidate._id);
            if (selectedIds.has(id)) continue;
            selected.push(candidate);
            selectedIds.add(id);
            if (selected.length >= safeLimit) break;
        }
    }

    return selected;
}

function buildInterestFocusedRecommendations(scoredActivities, profile, limit = 6) {
    const safeLimit = Math.max(1, Number(limit) || 6);
    const sorted = [...scoredActivities].sort((a, b) => b.recommendationScore - a.recommendationScore);
    const hasInterestSelection = Array.isArray(profile?.interests) && profile.interests.length > 0;

    if (!hasInterestSelection) {
        return buildCategoryBalancedRecommendations(sorted, safeLimit, { enforceCategoryBalance: true });
    }

    const matched = sorted.filter((activity) => Number(activity?.recommendationFactors?.matchedRequestedInterestCount) > 0);

    if (matched.length === 0) {
        return [];
    }

    return matched.slice(0, safeLimit);
}

function recommendActivities(activities, profile, limit) {
    const scored = activities.map((activity) => {
        const plainActivity = typeof activity.toObject === 'function' ? activity.toObject() : activity;
        return scoreActivity(plainActivity, profile);
    });

    return buildInterestFocusedRecommendations(scored, profile, limit);
}

module.exports = {
    normalizeEmotion,
    buildRecommendationProfile,
    recommendActivities
};
