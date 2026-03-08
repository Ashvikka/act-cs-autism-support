const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const Child = require('../models/Child');
const { protect } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage() });
const AI_SERVICE_BASE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const AI_PREDICT_URL = process.env.AI_PREDICT_URL || `${AI_SERVICE_BASE_URL}/predict`;
const AI_CAMERA_PREDICT_URL = process.env.AI_CAMERA_PREDICT_URL || `${AI_SERVICE_BASE_URL}/predict-camera`;

router.use(protect);

function buildPredictionPayload(file) {
    const formData = new FormData();
    formData.append('file', file.buffer, {
        filename: file.originalname || 'capture.jpg',
        contentType: file.mimetype || 'image/jpeg'
    });

    return {
        formData,
        requestConfig: { headers: formData.getHeaders() }
    };
}

function resolvePredictionEndpoints(source = 'camera') {
    const normalizedSource = String(source || '').trim().toLowerCase();
    if (normalizedSource === 'upload') {
        return {
            primary: AI_PREDICT_URL,
            fallback: AI_CAMERA_PREDICT_URL
        };
    }

    return {
        primary: AI_CAMERA_PREDICT_URL,
        fallback: AI_PREDICT_URL
    };
}

async function requestAiPrediction(file, source = 'camera') {
    const { primary, fallback } = resolvePredictionEndpoints(source);
    const primaryPayload = buildPredictionPayload(file);
    try {
        const response = await axios.post(
            primary,
            primaryPayload.formData,
            primaryPayload.requestConfig
        );
        return { response, endpoint: primary };
    } catch (error) {
        const status = error?.response?.status;
        const canFallback =
            primary !== fallback &&
            (status === 404 || status === 405 || status === 501);

        if (!canFallback) throw error;

        const fallbackPayload = buildPredictionPayload(file);
        const response = await axios.post(
            fallback,
            fallbackPayload.formData,
            fallbackPayload.requestConfig
        );
        return { response, endpoint: fallback };
    }
}

const toInternalEmotionMap = {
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
    disgusted: 'frustrated',
    uncertain: 'uncertain'
};

const toDisplayEmotionMap = {
    natural: 'calm',
    neutral: 'calm',
    calm: 'calm',
    anger: 'angry',
    angry: 'angry',
    fear: 'fearful',
    fearful: 'fearful',
    joy: 'happy',
    happy: 'happy',
    sadness: 'sad',
    sad: 'sad',
    surprise: 'surprised',
    surprised: 'surprised',
    excited: 'surprised',
    frustrated: 'angry',
    anxious: 'fearful',
    disgust: 'disgusted',
    disgusted: 'disgusted',
    uncertain: 'uncertain'
};

function normalizeEmotionKey(label) {
    if (!label) return '';
    return String(label).trim().toLowerCase();
}

function toInternalEmotion(label) {
    const key = normalizeEmotionKey(label);
    return toInternalEmotionMap[key] || key || 'calm';
}

function toDisplayEmotion(label) {
    const key = normalizeEmotionKey(label);
    return toDisplayEmotionMap[key] || key || 'calm';
}

function normalizePredictionScores(scores) {
    if (!scores || typeof scores !== 'object') return {};

    const normalized = {};
    for (const [rawLabel, rawValue] of Object.entries(scores)) {
        const value = Number(rawValue);
        if (!Number.isFinite(value)) continue;
        const displayLabel = toDisplayEmotion(rawLabel);
        normalized[displayLabel] = (normalized[displayLabel] || 0) + value;
    }

    return normalized;
}

function promotePredictedScore(scores, predictedLabel, confidence) {
    if (!scores || typeof scores !== 'object') return {};

    const preferredLabel = toDisplayEmotion(predictedLabel);
    if (!preferredLabel || preferredLabel === 'uncertain') return scores;

    const numericScores = Object.values(scores)
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value));

    const maxScore = numericScores.length ? Math.max(...numericScores) : 0;
    const currentScore = Number(scores[preferredLabel]);
    const safeCurrent = Number.isFinite(currentScore) ? currentScore : 0;
    const safeConfidence = Number.isFinite(Number(confidence)) ? Number(confidence) : 0;

    let promoted = Math.max(safeCurrent, safeConfidence);
    if (promoted <= maxScore) promoted = maxScore + 0.000001;
    scores[preferredLabel] = promoted;
    return scores;
}

// Update child current emotion manually
router.post('/update/:childId', async (req, res) => {
    try {
        const { emotion } = req.body;
        const internalEmotion = toInternalEmotion(emotion);
        const manualDisplayEmotion = normalizeEmotionKey(emotion) || 'calm';
        const child = await Child.findByIdAndUpdate(
            req.params.childId,
            {
                currentEmotion: internalEmotion,
                $push: {
                    emotionHistory: {
                        emotion: manualDisplayEmotion,
                        internalEmotion,
                        timestamp: new Date(),
                        source: 'manual'
                    }
                }
            },
            { new: true }
        );
        res.json({ success: true, child });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Recognize emotion from image using AI Service
router.post('/recognize/:childId', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: 'No image uploaded' });
        const predictionSource = String(req.body?.source || '').trim().toLowerCase() === 'upload'
            ? 'upload'
            : 'camera';

        const { response, endpoint } = await requestAiPrediction(req.file, predictionSource);

        const { emotion: predictedEmotion, confidence, allPredictions } = response.data;
        const internalEmotion = toInternalEmotion(predictedEmotion);
        const displayEmotion = toDisplayEmotion(predictedEmotion);
        const displayPredictions = promotePredictedScore(
            normalizePredictionScores(allPredictions),
            predictedEmotion,
            confidence
        );
        const normalizedConfidence = Number.isFinite(Number(confidence)) ? Number(confidence) : 0;

        // Compute margin
        const probs = Object.values(allPredictions || {})
            .map(Number)
            .filter((v) => Number.isFinite(v))
            .sort((a, b) => b - a);
        const margin = probs.length >= 2 ? (probs[0] - probs[1]) : normalizedConfidence;

        const timestamp = new Date();
        const emotionEntry = {
            emotion: displayEmotion,
            internalEmotion,
            originalLabel: predictedEmotion,
            confidence: normalizedConfidence,
            emotions: displayPredictions,
            rawEmotions: allPredictions,
            margin,
            timestamp,
            source: 'ml_model'
        };

        const child = await Child.findById(req.params.childId);
        if (!child) return res.status(404).json({ success: false, message: 'Child not found' });

        child.emotionHistory.push(emotionEntry);

        // Confidence Gating (Integrated from PATSS)
        const MIN_CONF = 0.4;
        const MIN_MARGIN = 0.05;

        if (normalizedConfidence >= MIN_CONF && margin >= MIN_MARGIN) {
            child.currentEmotion = internalEmotion;
        }

        await child.save();

        res.json({
            success: true,
            child,
            prediction: {
                emotion: displayEmotion,
                internalEmotion,
                original: predictedEmotion,
                confidence: normalizedConfidence,
                margin,
                allPredictions: displayPredictions,
                rawPredictions: allPredictions,
                sourceEndpoint: endpoint
            }
        });
    } catch (error) {
        console.error('Emotion Recognition Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
