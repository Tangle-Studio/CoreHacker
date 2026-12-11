(function initSpyOpsEventSchema(globalScope) {
    const supportedEvents = Object.freeze([
        'mission_start',
        'mission_complete',
        'mission_fail',
        'abandon',
        'session_end'
    ]);

    const requiredBaseFields = Object.freeze([
        'event',
        'game',
        'mission_id'
    ]);

    const requiredByEvent = Object.freeze({
        mission_start: Object.freeze([]),
        mission_complete: Object.freeze([]),
        mission_fail: Object.freeze(['reason']),
        abandon: Object.freeze(['reason']),
        session_end: Object.freeze(['reason'])
    });

    const schema = Object.freeze({
        channel: 'spyops_event',
        version: '2026-02-25',
        supportedEvents,
        requiredBaseFields,
        requiredByEvent
    });

    globalScope.SpyOpsEventSchema = schema;
})(typeof window !== 'undefined' ? window : globalThis);
