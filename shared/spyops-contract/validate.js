(function initSpyOpsValidator(globalScope) {
    const fallbackEvents = [
        'mission_start',
        'mission_complete',
        'mission_fail',
        'abandon',
        'session_end'
    ];

    const schema = globalScope.SpyOpsEventSchema || {
        supportedEvents: fallbackEvents,
        requiredBaseFields: ['event', 'game', 'mission_id'],
        requiredByEvent: {}
    };

    const supportedEvents = new Set(schema.supportedEvents || fallbackEvents);
    const requiredBaseFields = Array.isArray(schema.requiredBaseFields)
        ? schema.requiredBaseFields
        : ['event', 'game', 'mission_id'];
    const requiredByEvent = schema.requiredByEvent || {};

    function isNonEmptyString(value) {
        return typeof value === 'string' && value.trim().length > 0;
    }

    function normalizePayload(payload) {
        const detail = Object.assign({}, payload);

        if (!detail.mission_id && detail.missionId) detail.mission_id = detail.missionId;
        if (!detail.missionId && detail.mission_id) detail.missionId = detail.mission_id;

        if (detail.attempt !== undefined) {
            const parsed = Number.parseInt(detail.attempt, 10);
            detail.attempt = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
        }

        if (detail.ts_epoch_ms === undefined || detail.ts_epoch_ms === null) {
            detail.ts_epoch_ms = Date.now();
        } else {
            const parsedEpoch = Number(detail.ts_epoch_ms);
            detail.ts_epoch_ms = Number.isFinite(parsedEpoch) ? parsedEpoch : Date.now();
        }

        return detail;
    }

    function validateSpyopsEvent(payload) {
        const detail = normalizePayload(payload || {});
        const errors = [];

        requiredBaseFields.forEach((field) => {
            if (!isNonEmptyString(detail[field])) {
                errors.push(`missing_or_invalid:${field}`);
            }
        });

        if (!isNonEmptyString(detail.event) || !supportedEvents.has(detail.event)) {
            errors.push('unsupported_event');
        }

        const requiredEventFields = requiredByEvent[detail.event] || [];
        requiredEventFields.forEach((field) => {
            if (!isNonEmptyString(detail[field])) {
                errors.push(`missing_or_invalid:${field}`);
            }
        });

        if (detail.ts && Number.isNaN(Date.parse(detail.ts))) {
            errors.push('invalid_ts');
        }
        if (!Number.isFinite(Number(detail.ts_epoch_ms))) {
            errors.push('invalid_ts_epoch_ms');
        }

        return {
            ok: errors.length === 0,
            errors,
            normalized: detail
        };
    }

    const api = {
        schema,
        validateSpyopsEvent
    };

    globalScope.validateSpyopsEvent = validateSpyopsEvent;
    globalScope.SpyOpsContract = api;
})(typeof window !== 'undefined' ? window : globalThis);
