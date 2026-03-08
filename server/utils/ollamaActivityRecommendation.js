const axios = require('axios');

const requiredCategories = ['emotional', 'social', 'behavioral'];
const allowedCategories = new Set(requiredCategories);
const allowedCostLevels = ['free', 'low', 'medium', 'high'];
const allowedSocialRequirements = ['none', 'low', 'medium', 'high'];

const interestAliasMap = {
    dance: ['dance', 'dancing', 'rhythm'],
    music: ['music', 'song', 'songs', 'rhythm', 'melody'],
    nature: ['nature', 'outdoor', 'garden', 'plants'],
    cartoons: ['cartoons', 'cartoon', 'animation', 'animated', 'art', 'drawing', 'play-based'],
    cartoon: ['cartoon', 'cartoons', 'animation', 'animated', 'art', 'drawing', 'play-based'],
    crafting: ['crafting', 'craft', 'art', 'drawing', 'creative', 'hands-on', 'artistic']
};

const coreInterestKeywords = [
    { keyword: 'train', interest: 'trains' },
    { keyword: 'cartoon', interest: 'cartoons' },
    { keyword: 'music', interest: 'music' },
    { keyword: 'dance', interest: 'dance' },
    { keyword: 'art', interest: 'art' },
    { keyword: 'sport', interest: 'sports' },
    { keyword: 'puzzle', interest: 'puzzles' },
    { keyword: 'nature', interest: 'nature' },
    { keyword: 'read', interest: 'reading' },
    { keyword: 'craft', interest: 'crafting' },
    { keyword: 'story', interest: 'stories' },
    { keyword: 'peace', interest: 'peace' },
    { keyword: 'play', interest: 'play-based' },
    { keyword: 'movement', interest: 'movement' },
    { keyword: 'vehicle', interest: 'vehicles' },
    { keyword: 'dinosaur', interest: 'dinosaurs' },
    { keyword: 'animal', interest: 'animals' },
    { keyword: 'draw', interest: 'drawing' }
];

const socialStatusLevelMap = {
    alone: 0,
    'with-parent': 1,
    community: 3
};

const socialRequirementLevelMap = {
    none: 0,
    low: 1,
    medium: 2,
    high: 3
};

const profileBudgetLevelMap = {
    low: 0,
    medium: 1,
    high: 2
};

const costLevelMap = {
    free: 0,
    low: 1,
    medium: 2,
    high: 3
};

function normalizeText(value) {
    return String(value || '').trim().toLowerCase();
}

function toNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function safeString(value, fallback = '') {
    if (value === null || value === undefined) return fallback;
    return String(value);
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

function expandInterestAliases(interests) {
    const normalized = [...new Set(normalizeStringList(interests))];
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

function getMatchedRequestedInterests(activityInterestTags, selectedInterests) {
    const normalizedSelected = [...new Set(normalizeStringList(selectedInterests))];
    const normalizedActivityTags = normalizeStringList(activityInterestTags);

    if (normalizedSelected.length === 0 || normalizedActivityTags.length === 0) return [];

    const activityTagSet = new Set(normalizedActivityTags);
    return normalizedSelected.filter((interest) => {
        const aliases = interestAliasMap[interest] || [];
        const aliasSet = new Set([interest, ...aliases.map((alias) => normalizeText(alias)).filter(Boolean)]);
        for (const alias of aliasSet) {
            if (activityTagSet.has(alias)) return true;
        }
        return false;
    });
}

function hasSelectedInterests(profile) {
    return normalizeStringList(profile?.interests).length > 0;
}

function hasInterestMatch(activity, profile) {
    const matchedRequested = Number(activity?.recommendationFactors?.matchedRequestedInterestCount);
    if (Number.isFinite(matchedRequested) && matchedRequested > 0) return true;

    const selectedInterests = normalizeStringList(profile?.interests);
    if (selectedInterests.length === 0) return true;

    const candidateTags = normalizeStringList(activity?.interestTags);
    return getMatchedRequestedInterests(candidateTags, selectedInterests).length > 0;
}

function hasUnselectedCoreThemeInTitle(activity, profile) {
    const selected = new Set(normalizeStringList(profile?.interests));
    if (selected.size === 0) return false;

    const title = normalizeText(activity?.title);
    if (!title) return false;

    for (const { keyword, interest } of coreInterestKeywords) {
        if (!title.includes(keyword)) continue;
        if (selected.has(interest)) continue;
        return true;
    }

    return false;
}

function normalizeCostLevel(costLevel, profileFinancialStatus) {
    const normalized = normalizeText(costLevel);
    if (allowedCostLevels.includes(normalized)) return normalized;

    const budget = normalizeFinancialStatus(profileFinancialStatus);
    if (budget === 'low') return 'low';
    if (budget === 'high') return 'medium';
    return 'low';
}

function normalizeSocialRequirement(socialRequirement, profileSocialStatus) {
    const normalized = normalizeText(socialRequirement);
    if (allowedSocialRequirements.includes(normalized)) return normalized;

    const socialStatus = normalizeSocialStatus(profileSocialStatus);
    if (socialStatus === 'alone') return 'none';
    if (socialStatus === 'with-parent') return 'low';
    return 'medium';
}

function resolveIcon(interestTags, category) {
    const tags = normalizeStringList(interestTags);
    if (tags.includes('music')) return '\uD83C\uDFB5';
    if (tags.includes('dance')) return '\uD83D\uDC83';
    if (tags.includes('nature')) return '\uD83C\uDF43';
    if (tags.includes('crafting')) return '\u2702\uFE0F';
    if (category === 'social') return '\uD83D\uDC65';
    if (category === 'behavioral') return '\uD83C\uDFC3';
    return '\uD83E\uDDE9';
}

function scoreFinancialFit(profileFinancialStatus, activityCostLevel) {
    const budget = profileBudgetLevelMap[normalizeFinancialStatus(profileFinancialStatus)];
    const cost = costLevelMap[normalizeCostLevel(activityCostLevel, profileFinancialStatus)];

    const safeBudget = Number.isFinite(budget) ? budget : profileBudgetLevelMap.medium;
    const safeCost = Number.isFinite(cost) ? cost : costLevelMap.low;

    if (safeBudget >= safeCost) return 1;
    const gap = safeCost - safeBudget;
    return Math.max(0, 1 - (gap * 0.35));
}

function scoreSocialFit(profileSocialStatus, activitySocialRequirement) {
    const socialLevel = socialStatusLevelMap[normalizeSocialStatus(profileSocialStatus)];
    const requirementLevel = socialRequirementLevelMap[normalizeSocialRequirement(activitySocialRequirement, profileSocialStatus)];

    const safeSocialLevel = Number.isFinite(socialLevel) ? socialLevel : socialStatusLevelMap.alone;
    const safeRequirementLevel = Number.isFinite(requirementLevel) ? requirementLevel : socialRequirementLevelMap.none;

    if (safeSocialLevel >= safeRequirementLevel) return 1;
    const gap = safeRequirementLevel - safeSocialLevel;
    return Math.max(0, 1 - (gap * 0.3));
}

function parseJsonPayload(rawText) {
    const text = safeString(rawText).trim();
    if (!text) return null;

    const cleaned = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        // Try to recover JSON blocks from partially formatted responses.
    }

    const objectStart = cleaned.indexOf('{');
    const objectEnd = cleaned.lastIndexOf('}');
    if (objectStart !== -1 && objectEnd > objectStart) {
        try {
            return JSON.parse(cleaned.slice(objectStart, objectEnd + 1));
        } catch {
            // noop
        }
    }

    const arrayStart = cleaned.indexOf('[');
    const arrayEnd = cleaned.lastIndexOf(']');
    if (arrayStart !== -1 && arrayEnd > arrayStart) {
        try {
            return JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
        } catch {
            // noop
        }
    }

    return null;
}

function normalizeLlmRecommendations(parsed) {
    if (!parsed) return [];

    const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.recommendations)
            ? parsed.recommendations
            : Array.isArray(parsed.activities)
                ? parsed.activities
                : [];

    return rawItems
        .map((item) => ({
            id: normalizeText(item?.id || item?._id),
            title: normalizeText(item?.title),
            reason: safeString(item?.whyRecommended || item?.reason || item?.why || '').trim(),
            category: normalizeText(item?.category || item?.focus),
            confidence: toNumber(item?.confidence ?? item?.score)
        }))
        .filter((item) => item.id || item.title);
}

function normalizeGeneratedActivities(parsed) {
    if (!parsed) return [];

    const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.activities)
            ? parsed.activities
            : Array.isArray(parsed.recommendations)
                ? parsed.recommendations
                : Array.isArray(parsed.items)
                    ? parsed.items
                    : [];

    return rawItems.filter((item) => item && typeof item === 'object');
}

function getCandidateSnapshot(activity) {
    return {
        id: safeString(activity?._id),
        title: safeString(activity?.title),
        category: safeString(activity?.category),
        description: safeString(activity?.description),
        duration: safeString(activity?.duration),
        costLevel: safeString(activity?.costLevel),
        socialRequirement: safeString(activity?.socialRequirement),
        interestTags: Array.isArray(activity?.interestTags) ? activity.interestTags : [],
        ruleScore: toNumber(activity?.recommendationScore),
        factorScores: {
            emotion: toNumber(activity?.recommendationFactors?.emotionScore),
            interests: toNumber(activity?.recommendationFactors?.interestScore),
            financial: toNumber(activity?.recommendationFactors?.financialScore),
            social: toNumber(activity?.recommendationFactors?.socialScore)
        }
    };
}

function socialStatusLabel(value) {
    const normalized = normalizeText(value);
    if (normalized === 'with-parent') return 'with parents';
    return normalized || 'alone';
}

function buildDynamicGenerationPrompt({ profile, limit, referenceCandidates, excludedTitles }) {
    const selectedInterests = normalizeStringList(profile?.interests);
    const expandedInterestHints = [...expandInterestAliases(selectedInterests)];

    const payload = {
        child_profile: {
            latest_emotion: safeString(profile?.latestEmotion || 'calm'),
            selected_interests: selectedInterests,
            financial_status: normalizeFinancialStatus(profile?.financialStatus || 'medium'),
            social_status: socialStatusLabel(profile?.socialStatus || 'alone')
        },
        hard_constraints: {
            output_count: limit,
            every_activity_must_match_selected_interests: true,
            allowed_interest_hints: expandedInterestHints,
            avoid_unselected_core_themes: true,
            avoid_titles: excludedTitles,
            valid_categories: requiredCategories,
            valid_cost_levels: allowedCostLevels,
            valid_social_requirement_levels: allowedSocialRequirements
        },
        reference_examples: referenceCandidates.slice(0, 6).map(getCandidateSnapshot)
    };

    return [
        'You are generating personalized therapy activities for an autistic child.',
        'Generate new activities dynamically from the child profile.',
        'CRITICAL: every generated activity must align to at least one selected interest.',
        'Do not use unrelated primary themes (for example dinosaurs/puzzles/vehicles) unless they are selected interests.',
        'Use current emotion, financial status, and social status to make activities realistic.',
        'Return strict JSON only (no markdown, no prose).',
        'JSON schema:',
        '{ "activities": [ { "title": "string", "category": "emotional|social|behavioral", "description": "string", "duration": "e.g. 15-25", "costLevel": "free|low|medium|high", "socialRequirement": "none|low|medium|high", "interestTags": ["interest"], "whyRecommended": "string", "confidence": 0-100 } ] }',
        'Input payload:',
        JSON.stringify(payload)
    ].join('\n');
}

function buildCandidateRerankPrompt({ profile, candidates, limit }) {
    const promptPayload = {
        child_profile: {
            latest_emotion: safeString(profile?.latestEmotion || 'calm'),
            interests: Array.isArray(profile?.interests) && profile.interests.length > 0 ? profile.interests : ['not specified'],
            financial_status: safeString(profile?.financialStatus || 'medium'),
            social_status: socialStatusLabel(profile?.socialStatus || 'alone')
        },
        constraints: {
            total_recommendations: limit,
            use_only_candidates: true,
            prioritize: ['emotion fit', 'interest fit', 'financial fit', 'social fit'],
            include_category_balance_if_possible: requiredCategories
        },
        candidates: candidates.map(getCandidateSnapshot)
    };

    return [
        'You are a therapy recommendation planner for autistic children.',
        'Pick the best activities from the candidate list only.',
        'Do not invent activities.',
        'Return strict JSON only (no markdown, no extra text).',
        `Return ${limit} unique recommendations when available.`,
        'JSON schema:',
        '{ "recommendations": [ { "id": "candidate id", "title": "title", "category": "emotional|social|behavioral", "whyRecommended": "short reason", "confidence": 0-100 } ] }',
        'Input payload:',
        JSON.stringify(promptPayload)
    ].join('\n');
}

function getActivityId(activity) {
    return safeString(activity?._id);
}

function buildRuleBasedReason(activity, profile) {
    const factors = activity?.recommendationFactors || {};
    const matchedRequested = Array.isArray(factors?.matchedRequestedInterests) ? factors.matchedRequestedInterests : [];
    const matched = Array.isArray(factors?.matchedInterests) ? factors.matchedInterests : [];
    const emotion = safeString(activity?.recommendationContext?.basedOnEmotion || profile?.latestEmotion || 'current emotion');
    const budget = safeString(activity?.recommendationContext?.financialStatus || profile?.financialStatus || 'budget');
    const social = safeString(activity?.recommendationContext?.socialStatus || profile?.socialStatus || 'social setting');

    let interestText = 'supports the current profile needs';
    if (matchedRequested.length > 0) {
        interestText = `matches selected interests (${matchedRequested.slice(0, 3).join(', ')})`;
    } else if (matched.length > 0) {
        interestText = `aligns with related interests (${matched.slice(0, 3).join(', ')})`;
    }

    return `Recommended because it ${interestText}, supports the ${budget} budget, fits the ${social} social setting, and aligns with ${emotion} state.`;
}

function withRecommendationSource(activity, source, reason, confidence, profile) {
    const safeReason = safeString(reason).trim() || (source === 'rule-based' ? buildRuleBasedReason(activity, profile) : '');
    return {
        ...activity,
        recommendationSource: source,
        whyRecommended: safeReason || activity?.whyRecommended || '',
        llmReason: safeReason || activity?.llmReason || '',
        llmConfidence: confidence
    };
}

function ensureCategoryCoverage(selected, fallbackCandidates, limit, options = {}) {
    const enforceCategoryBalance = options.enforceCategoryBalance !== false;
    const result = [...selected];
    const selectedIds = new Set(result.map(getActivityId));

    if (!enforceCategoryBalance) {
        for (const candidate of fallbackCandidates) {
            if (result.length >= limit) break;
            const id = getActivityId(candidate);
            if (selectedIds.has(id)) continue;
            result.push(candidate);
            selectedIds.add(id);
        }
        return result.slice(0, limit);
    }

    for (const category of requiredCategories) {
        if (result.some((item) => normalizeText(item.category) === category)) continue;
        const candidate = fallbackCandidates.find(
            (item) => normalizeText(item.category) === category && !selectedIds.has(getActivityId(item))
        );
        if (!candidate) continue;
        result.push(candidate);
        selectedIds.add(getActivityId(candidate));
    }

    for (const candidate of fallbackCandidates) {
        if (result.length >= limit) break;
        const id = getActivityId(candidate);
        if (selectedIds.has(id)) continue;
        result.push(candidate);
        selectedIds.add(id);
    }

    while (result.length > limit) {
        let removed = false;
        for (let i = result.length - 1; i >= 0; i -= 1) {
            const candidate = result[i];
            const category = normalizeText(candidate?.category);
            const categoryCount = result.filter((item) => normalizeText(item?.category) === category).length;
            if (categoryCount > 1) {
                result.splice(i, 1);
                removed = true;
                break;
            }
        }

        if (!removed) result.pop();
    }

    return result;
}

function normalizeGeneratedCategory(value) {
    const normalized = normalizeText(value);
    if (allowedCategories.has(normalized)) return normalized;
    return 'emotional';
}

function normalizeGeneratedInterestTags(rawInterestTags, rawTextBlob, selectedInterests) {
    const normalizedTags = [...new Set(normalizeStringList(rawInterestTags))];
    if (normalizedTags.length > 0) return normalizedTags;

    const blob = normalizeText(rawTextBlob);
    const expanded = [...expandInterestAliases(selectedInterests)];
    const inferred = expanded.filter((tag) => blob.includes(tag));
    return [...new Set(inferred)];
}

function normalizeGeneratedActivity(item, profile, index) {
    const selectedInterests = normalizeStringList(profile?.interests);
    const normalizedTitle = safeString(item?.title).trim();
    if (!normalizedTitle) return null;
    if (hasUnselectedCoreThemeInTitle({ title: normalizedTitle }, profile)) return null;

    const normalizedCategory = normalizeGeneratedCategory(item?.category || item?.focus);
    const normalizedDescription = safeString(item?.description).trim()
        || 'Personalized activity generated from the selected interests and profile context.';

    const rawTextBlob = `${normalizedTitle} ${normalizedDescription} ${safeString(item?.whyRecommended || item?.reason)}`;
    let interestTags = normalizeGeneratedInterestTags(item?.interestTags || item?.interests, rawTextBlob, selectedInterests);
    const matchedRequestedInterests = getMatchedRequestedInterests(interestTags, selectedInterests);

    if (selectedInterests.length > 0 && matchedRequestedInterests.length === 0) {
        return null;
    }

    if (selectedInterests.length > 0) {
        const expanded = expandInterestAliases(selectedInterests);
        const narrowed = interestTags.filter((tag) => expanded.has(tag));
        if (narrowed.length > 0) interestTags = narrowed;
    }

    const costLevel = normalizeCostLevel(item?.costLevel, profile?.financialStatus);
    const socialRequirement = normalizeSocialRequirement(item?.socialRequirement, profile?.socialStatus);
    const financialFit = scoreFinancialFit(profile?.financialStatus, costLevel);
    const socialFit = scoreSocialFit(profile?.socialStatus, socialRequirement);
    const interestScore = selectedInterests.length > 0
        ? matchedRequestedInterests.length / selectedInterests.length
        : 0.8;
    const emotionScore = 0.85;
    const weightedScore = Math.max(
        0,
        Math.min(
            1,
            (interestScore * 0.55) + (emotionScore * 0.2) + (financialFit * 0.15) + (socialFit * 0.1)
        )
    );

    const whyRecommended = safeString(item?.whyRecommended || item?.reason).trim()
        || `Recommended because it matches interests (${matchedRequestedInterests.join(', ')}), fits ${normalizeFinancialStatus(profile?.financialStatus)} budget, and suits ${normalizeSocialStatus(profile?.socialStatus)} setting for ${safeString(profile?.latestEmotion || 'current')} state.`;

    const slug = normalizeText(normalizedTitle).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 32) || `activity-${index + 1}`;

    return {
        _id: safeString(item?._id).trim() || `llm-generated-${Date.now()}-${index + 1}-${slug}`,
        title: normalizedTitle,
        category: normalizedCategory,
        description: normalizedDescription,
        duration: safeString(item?.duration || '15-25').trim(),
        difficulty: normalizeText(item?.difficulty || 'easy') || 'easy',
        materials: Array.isArray(item?.materials) ? item.materials.map((entry) => safeString(entry).trim()).filter(Boolean) : [],
        benefits: Array.isArray(item?.benefits) ? item.benefits.map((entry) => safeString(entry).trim()).filter(Boolean) : [],
        ageRange: safeString(item?.ageRange || '4-12 years').trim(),
        icon: safeString(item?.icon).trim() || resolveIcon(interestTags, normalizedCategory),
        costLevel,
        socialRequirement,
        interestTags,
        recommendationScore: Math.round(weightedScore * 10000) / 100,
        recommendationFactors: {
            emotionScore: Math.round(emotionScore * 100),
            interestScore: Math.round(interestScore * 100),
            financialScore: Math.round(financialFit * 100),
            socialScore: Math.round(socialFit * 100),
            matchedInterests: interestTags,
            matchedRequestedInterests,
            matchedRequestedInterestCount: matchedRequestedInterests.length
        },
        recommendationContext: {
            basedOnEmotion: safeString(profile?.latestEmotion || 'calm'),
            financialStatus: normalizeFinancialStatus(profile?.financialStatus || 'medium'),
            socialStatus: normalizeSocialStatus(profile?.socialStatus || 'alone')
        },
        recommendationSource: 'ollama-generated',
        whyRecommended,
        llmReason: whyRecommended,
        llmConfidence: toNumber(item?.confidence) ?? 90
    };
}

function buildFallbackRecommendations(candidates, profile, limit) {
    const selectedInterests = hasSelectedInterests(profile);
    const filteredCandidates = selectedInterests
        ? candidates.filter((activity) => hasInterestMatch(activity, profile) && !hasUnselectedCoreThemeInTitle(activity, profile))
        : candidates;

    return filteredCandidates
        .slice(0, limit)
        .map((activity) => withRecommendationSource(activity, 'rule-based', '', null, profile));
}

async function callOllama({ baseUrl, model, prompt, timeoutMs, temperature = 0.2, numPredict = 900 }) {
    const response = await axios.post(
        `${baseUrl}/api/generate`,
        {
            model,
            prompt,
            stream: false,
            format: 'json',
            options: {
                temperature,
                top_p: 0.9,
                num_predict: numPredict
            }
        },
        { timeout: timeoutMs }
    );

    const rawResponse = response?.data?.response;
    return typeof rawResponse === 'object' && rawResponse !== null
        ? rawResponse
        : parseJsonPayload(rawResponse);
}

async function generateDynamicRecommendationsWithOllama({
    profile,
    limit,
    candidates,
    baseUrl,
    model,
    timeoutMs
}) {
    const generated = [];
    const seenTitles = new Set();
    const maxAttempts = 2;

    for (let attempt = 0; attempt < maxAttempts && generated.length < limit; attempt += 1) {
        const remaining = limit - generated.length;
        const askCount = Math.max(remaining + 2, limit);
        const prompt = buildDynamicGenerationPrompt({
            profile,
            limit: askCount,
            referenceCandidates: candidates,
            excludedTitles: [...seenTitles]
        });

        const parsedResponse = await callOllama({
            baseUrl,
            model,
            prompt,
            timeoutMs,
            temperature: 0.35,
            numPredict: 1200
        });

        const rawActivities = normalizeGeneratedActivities(parsedResponse);
        if (rawActivities.length === 0) continue;

        for (const rawActivity of rawActivities) {
            const normalized = normalizeGeneratedActivity(rawActivity, profile, generated.length);
            if (!normalized) continue;

            const titleKey = normalizeText(normalized.title);
            if (!titleKey || seenTitles.has(titleKey)) continue;

            generated.push(normalized);
            seenTitles.add(titleKey);
            if (generated.length >= limit) break;
        }
    }

    return generated.slice(0, limit);
}

async function rerankCandidateRecommendationsWithOllama({
    candidates,
    profile,
    limit,
    baseUrl,
    model,
    timeoutMs,
    fallbackRecommendations
}) {
    const candidateLimit = Math.min(candidates.length, Math.max(limit * 2, 12));
    const candidateSlice = candidates.slice(0, candidateLimit);
    const prompt = buildCandidateRerankPrompt({ profile, candidates: candidateSlice, limit });
    const parsedResponse = await callOllama({
        baseUrl,
        model,
        prompt,
        timeoutMs,
        temperature: 0.2,
        numPredict: 800
    });

    const llmRecommendations = normalizeLlmRecommendations(parsedResponse);
    if (llmRecommendations.length === 0) {
        return { recommendations: fallbackRecommendations, usedOllama: false, reason: 'empty-response' };
    }

    const byId = new Map();
    const byTitle = new Map();
    for (const candidate of candidateSlice) {
        byId.set(normalizeText(candidate?._id), candidate);
        byTitle.set(normalizeText(candidate?.title), candidate);
    }

    const selected = [];
    const selectedIds = new Set();
    for (const pick of llmRecommendations) {
        const candidate = byId.get(pick.id) || byTitle.get(pick.title);
        if (!candidate) continue;

        const candidateId = getActivityId(candidate);
        if (selectedIds.has(candidateId)) continue;

        selected.push(withRecommendationSource(candidate, 'ollama', pick.reason, pick.confidence, profile));
        selectedIds.add(candidateId);
        if (selected.length >= limit) break;
    }

    if (selected.length === 0) {
        return { recommendations: fallbackRecommendations, usedOllama: false, reason: 'no-valid-matches' };
    }

    const balanced = ensureCategoryCoverage(
        selected,
        fallbackRecommendations,
        limit,
        { enforceCategoryBalance: true }
    ).map((activity) => activity.recommendationSource
        ? activity
        : withRecommendationSource(activity, 'rule-based', '', null, profile));

    return {
        recommendations: balanced.slice(0, limit),
        usedOllama: true,
        reason: 'ok'
    };
}

async function rerankActivitiesWithOllama(scoredActivities, profile, limit = 6) {
    const safeLimit = Math.max(1, Number(limit) || 6);
    const safeCandidates = Array.isArray(scoredActivities) ? scoredActivities : [];
    const interestPriority = hasSelectedInterests(profile);
    const fallbackRecommendations = buildFallbackRecommendations(safeCandidates, profile, safeLimit);

    const isOllamaEnabled = normalizeText(process.env.OLLAMA_ENABLED || 'true') !== 'false';
    if (!isOllamaEnabled) {
        return { recommendations: fallbackRecommendations, usedOllama: false, reason: 'disabled' };
    }

    const baseUrl = safeString(process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
    const model = safeString(process.env.OLLAMA_MODEL || 'tinyllama');
    const timeoutMs = Math.max(5000, Number(process.env.OLLAMA_TIMEOUT_MS) || 45000);

    try {
        if (interestPriority) {
            const generated = await generateDynamicRecommendationsWithOllama({
                profile,
                limit: safeLimit,
                candidates: safeCandidates.slice(0, Math.max(safeLimit * 2, 12)),
                baseUrl,
                model,
                timeoutMs
            });

            if (generated.length === 0) {
                return {
                    recommendations: fallbackRecommendations,
                    usedOllama: false,
                    reason: 'generated-none'
                };
            }

            const merged = ensureCategoryCoverage(
                generated,
                fallbackRecommendations,
                safeLimit,
                { enforceCategoryBalance: false }
            ).map((activity) => activity.recommendationSource
                ? activity
                : withRecommendationSource(activity, 'rule-based', '', null, profile));

            return {
                recommendations: merged.slice(0, safeLimit),
                usedOllama: true,
                reason: 'generated-dynamic'
            };
        }

        if (safeCandidates.length === 0) {
            return { recommendations: [], usedOllama: false, reason: 'no-candidates' };
        }

        return await rerankCandidateRecommendationsWithOllama({
            candidates: safeCandidates,
            profile,
            limit: safeLimit,
            baseUrl,
            model,
            timeoutMs,
            fallbackRecommendations
        });
    } catch (error) {
        return {
            recommendations: fallbackRecommendations,
            usedOllama: false,
            reason: safeString(error?.message || 'ollama-unavailable')
        };
    }
}

module.exports = {
    rerankActivitiesWithOllama
};
