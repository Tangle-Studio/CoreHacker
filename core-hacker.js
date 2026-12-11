import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GRID_SIZE = 3;
const BLOCK_SIZE = 1;
const GAP = 0.1;
const TOTAL_SIZE = BLOCK_SIZE + GAP;

const COLOR_NORMAL = 0x3366ff;
const COLOR_CORE = 0xff3366;
const COLOR_TARGET = 0x00ff00;
const COLOR_FIREWALL = 0x222222;
const COLOR_HINT = 0x00ffcc;
const COLOR_HINT_ACTIVE = 0x00ff88;
const COLOR_DATA_GREEN = 0x33ff66;
const COLOR_DATA_YELLOW = 0xffcc33;
const COLOR_DATA_PURPLE = 0xcc33ff;
const COLOR_EXPLOSIVE = 0xffaa00; // 폭발 블록 색상 (오렌지)
const COLOR_EXPLOSIVE_GLOW = 0xff4400;
const DEBUG_MODE = new URLSearchParams(window.location.search).has('debug');
const SWIPE_THRESHOLD = 18;
const SWIPE_PREVIEW_THRESHOLD = 10;
const SWIPE_SCORE_THRESHOLD = 0.55;
const SWIPE_PREVIEW_SCORE = 0.35;

const LEVELS = [
    {
        id: 'boot',
        name: 'Boot Sector',
        chapter: '끊긴 교신',
        briefing: '현장 요원 ‘룩’과 교신이 끊겼다. 한 시간 뒤, 룩의 서명이 찍힌 철수 명령이 두 통 도착했다. 당신은 SpyOps 분석관이다. 회수된 단말에서 첫 번째 명령의 코어를 꺼내라.',
        guide: '빨간 코어를 고르고 빛나는 빈칸을 눌러요. 초록 출구까지 옮기면 명령서를 읽을 수 있어요.',
        discovery: '첫 번째 명령에는 ‘동문으로 철수’라고 적혀 있다. 서명 끝에 잉크가 둥글게 번졌다. 관제실에서 묻는다. “차를 동문으로 보낼까요?” 두 번째 명령도 확인해야 한다.',
        moveLimit: 12,
        targets: [{ x: 2, y: 2, z: 2, type: 2 }], // 하위 호환성을 위해 배열로 변경
        blocks: [
            { x: 0, y: 0, z: 0, type: 2 },
            { x: 0, y: 0, z: 1, type: 1 },
            { x: 0, y: 1, z: 2, type: 1 },
            { x: 1, y: 0, z: 1, type: 1 },
            { x: 2, y: 2, z: 0, type: 1 },
            { x: 2, y: 0, z: 0, type: 1 },
            { x: 2, y: 1, z: 1, type: 1 }
        ]
    },
    {
        id: 'firewall',
        name: 'Firewall Maze',
        chapter: '같은 잉크 자국',
        briefing: '두 번째 명령은 단말 안쪽에 잠겨 있다. 코어를 막아선 검은 방화벽은 움직이지 않는다. 큐브를 돌려 옆길을 찾고 두 서명을 대조하라.',
        guide: '검은 방화벽은 고정돼 있어요. 배경을 돌려 옆으로 난 길을 찾아보세요.',
        discovery: '두 번째 명령은 ‘서문으로 철수’. 두 서명을 포개자 번진 잉크 한 방울까지 겹친다. 누군가 서명을 복사했다. 차량을 대기시키자 관제실에 마지막 자료가 뜬다. 룩이 남긴 원본이다.',
        moveLimit: 16,
        targets: [{ x: 2, y: 2, z: 2, type: 2 }],
        blocks: [
            { x: 0, y: 0, z: 0, type: 2 },
            { x: 0, y: 0, z: 1, type: 1 },
            { x: 1, y: 0, z: 1, type: 1 },
            { x: 2, y: 0, z: 1, type: 1 },
            { x: 0, y: 1, z: 0, type: 1 },
            { x: 2, y: 0, z: 0, type: 1 },
            { x: 1, y: 0, z: 2, type: 1 },
            { x: 1, y: 1, z: 1, type: 3 },
            { x: 1, y: 2, z: 1, type: 3 },
            { x: 2, y: 1, z: 2, type: 3 }
        ]
    },
    {
        id: 'core-lock',
        name: 'Core Lock',
        chapter: '봉인된 원본',
        briefing: '두 명령이 갈라지기 전의 원본이 마지막 코어에 있다. 파란 데이터가 출구로 가는 길을 막고 있다. 길을 열어 룩이 직접 남긴 장소를 확인하라.',
        guide: '길을 막은 파란 데이터를 먼저 옮기세요. X-RAY로 안쪽을 볼 수 있어요.',
        discovery: '원본에는 문 이름이 없었다. ‘의무실. 부상자 한 명과 함께 있다.’ 당신은 두 차량을 의무실로 돌린다. 잠시 뒤 무전이 돌아온다. “여기는 룩. 뒷좌석 두 자리, 잘 쓸게.”',
        moveLimit: 20,
        targets: [{ x: 2, y: 2, z: 2, type: 2 }],
        blocks: [
            { x: 0, y: 0, z: 0, type: 2 },
            { x: 1, y: 0, z: 0, type: 1 },
            { x: 0, y: 1, z: 0, type: 1 },
            { x: 0, y: 0, z: 1, type: 1 },
            { x: 0, y: 1, z: 1, type: 1 },
            { x: 1, y: 0, z: 1, type: 1 },
            { x: 1, y: 0, z: 2, type: 1 },
            { x: 2, y: 0, z: 1, type: 1 },
            { x: 2, y: 1, z: 1, type: 1 },
            { x: 0, y: 2, z: 1, type: 1 },
            { x: 2, y: 2, z: 0, type: 1 },
            { x: 1, y: 1, z: 1, type: 3 },
            { x: 2, y: 1, z: 0, type: 3 },
            { x: 1, y: 2, z: 0, type: 3 }
        ]
    }
];

// 난이도 곡선 함수
function getDifficultyMultiplier(levelNum) {
    // 5레벨마다 휴식 레벨 (난이도 60%)
    if (levelNum % 5 === 0) return 0.6;

    // 기본 상승 곡선 (로그 스케일)
    const baseMultiplier = 1 + Math.log(levelNum + 1) * 0.3;

    // 구간별 변동 (자연스러운 편차)
    const variance = Math.sin(levelNum * 0.5) * 0.15;

    return baseMultiplier + variance;
}

// 성과 추적 시스템
class PerformanceTracker {
    constructor() {
        this.recentPerformance = []; // 최근 5개 레벨 성과
        this.loadFromStorage();
    }

    recordLevel(moveCount, moveLimit) {
        const efficiency = moveCount / moveLimit; // 1.0 이하면 효율적
        this.recentPerformance.push(efficiency);
        if (this.recentPerformance.length > 5) {
            this.recentPerformance.shift();
        }
        this.saveToStorage();
    }

    shouldApplyHandicap() {
        // 최근 3회 이상 레벨을 80% 이하 이동으로 성공한 경우
        if (this.recentPerformance.length < 3) return false;
        const recent3 = this.recentPerformance.slice(-3);
        return recent3.every(eff => eff <= 0.8);
    }

    reset() {
        this.recentPerformance = [];
        this.saveToStorage();
    }

    saveToStorage() {
        localStorage.setItem('core_hacker_performance', JSON.stringify(this.recentPerformance));
    }

    loadFromStorage() {
        const saved = localStorage.getItem('core_hacker_performance');
        if (saved) {
            try {
                this.recentPerformance = JSON.parse(saved);
            } catch (e) {
                this.recentPerformance = [];
            }
        }
    }
}

// 효과음 시스템
class SoundManager {
    constructor() {
        this.audioContext = null;
        this.enabled = localStorage.getItem('core_hacker_sound') !== 'false';
        this.volume = 0.3;
    }

    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        localStorage.setItem('core_hacker_sound', this.enabled.toString());
        return this.enabled;
    }

    playSelect() {
        if (!this.enabled) return;
        this.init();
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.frequency.value = 800;
        gain.gain.value = this.volume * 0.5;

        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        osc.stop(this.audioContext.currentTime + 0.1);
    }

    playMove() {
        if (!this.enabled) return;
        this.init();
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.frequency.value = 400;
        gain.gain.value = this.volume;

        osc.start();
        osc.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
        osc.stop(this.audioContext.currentTime + 0.15);
    }

    playVictory() {
        if (!this.enabled) return;
        this.init();
        const notes = [523, 659, 784, 1047]; // C, E, G, C (한 옥타브 위)

        notes.forEach((freq, i) => {
            setTimeout(() => {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();

                osc.connect(gain);
                gain.connect(this.audioContext.destination);

                osc.frequency.value = freq;
                gain.gain.value = this.volume * 0.7;

                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
                osc.stop(this.audioContext.currentTime + 0.2);
            }, i * 100);
        });
    }

    playError() {
        if (!this.enabled) return;
        this.init();
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc.frequency.value = 200;
        gain.gain.value = this.volume * 0.4;

        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
        osc.stop(this.audioContext.currentTime + 0.2);
    }
}

let scene;
let camera;
let renderer;
let controls;
let raycaster;
let pointer;
let pointerStates = new Map();
let blocks = [];
let gridData = [];
let selectedBlock = null;
let targetZoneMesh = null;
let moveHintGroup = null;
let moveHintGeometry = null;
let moveHintMaterial = null;
let swipePreview = null;
let isXRayMode = false;
let isAnimating = false;
let isGameClear = false;
let currentLevelIndex = 0;
let targets = []; // [{ x, y, z, type }] 배열로 관리
let moveCount = 0;
let moveHistory = [];
let performanceTracker = null;
let soundManager = null;
let isHandicapActive = false;

let currentLevelName = '';
let activeLevel = null;
let boardBest = null;
let sessionStartedAt = Date.now();
let sessionEndLogged = false;

const PROGRESS_KEY = 'core_hacker_progress';

const ui = {
    message: document.getElementById('message-box'),
    levelText: document.getElementById('level-text'),
    moveText: document.getElementById('move-text'),
    resetBtn: document.getElementById('reset-btn'),
    undoBtn: document.getElementById('undo-btn'),
    xrayBtn: document.getElementById('xray-btn'),
    helpBtn: document.getElementById('help-btn'),
    soundBtn: document.getElementById('sound-btn'),
    modal: document.getElementById('victory-modal'),
    modalButton: document.getElementById('modal-next-btn'),
    introModal: document.getElementById('intro-modal'),
    startBtn: document.getElementById('start-game-btn')
};

const MOVE_AXES = ['x', 'y', 'z'];
const MOVE_DIRECTIONS = [
    { axis: 'x', dir: 1, dx: 1, dy: 0, dz: 0 },
    { axis: 'x', dir: -1, dx: -1, dy: 0, dz: 0 },
    { axis: 'y', dir: 1, dx: 0, dy: 1, dz: 0 },
    { axis: 'y', dir: -1, dx: 0, dy: -1, dz: 0 },
    { axis: 'z', dir: 1, dx: 0, dy: 0, dz: 1 },
    { axis: 'z', dir: -1, dx: 0, dy: 0, dz: -1 }
];

function getMissionId(levelIndex = currentLevelIndex) {
    return currentLevelName || `core-${levelIndex + 1}`;
}

function getMissionPayload(levelIndex = currentLevelIndex, extra = {}) {
    const missionId = getMissionId(levelIndex);
    return {
        missionId,
        mission_id: missionId,
        ...extra
    };
}

function resolveLevel(index) {
    if (index < LEVELS.length) {
        return LEVELS[index];
    }
    return LevelGenerator.generate(index + 1);
}

function resolveMoveLimit(index, level = null) {
    const levelData = level || (index < LEVELS.length ? LEVELS[index] : null);
    if (levelData && levelData.moveLimit) {
        return levelData.moveLimit;
    }
    return Math.floor((5 + (index + 1) * 1.5) * 1.5);
}

function resolvePerformanceLimit(index, level = null) {
    const levelData = level || (index < LEVELS.length ? LEVELS[index] : null);
    if (levelData && levelData.moveLimit) {
        return levelData.moveLimit;
    }
    return Math.floor((6 + (index + 1) * 1.2) * getDifficultyMultiplier(index + 1) * 1.5);
}

function isImmovableType(type) {
    return type === 3 || type === 7;
}

function getBlockName(type) {
    if (type === 2) return '코어';
    if (type === 3) return '방화벽';
    if (type === 7) return '폭발 노드';
    return '데이터 블록';
}

function getMoveTarget(from, axis, dir) {
    const to = { x: from.x, y: from.y, z: from.z };
    if (axis === 'x') to.x += dir;
    if (axis === 'y') to.y += dir;
    if (axis === 'z') to.z += dir;
    return to;
}

function isCellEmpty(x, y, z) {
    if (!isInBounds(x, y, z)) {
        return false;
    }
    return gridData[x][y][z] === 0;
}

function setMoveAxisDisabled(axis, positiveDisabled, negativeDisabled = positiveDisabled) {
    document.getElementById(`move-${axis}-pos`).disabled = positiveDisabled;
    document.getElementById(`move-${axis}-neg`).disabled = negativeDisabled;
}

function disableAllMoveButtons() {
    MOVE_AXES.forEach((axis) => {
        setMoveAxisDisabled(axis, true);
    });
}

function emitSpyOpsEvent(eventName, payload = {}) {
    const missionId = payload.missionId || payload.mission_id || getMissionId();
    const detail = Object.assign({
        event: eventName,
        gameId: 'core_hacker',
        game: 'core_hacker',
        missionId,
        mission_id: missionId,
        ts: new Date().toISOString(),
        ts_epoch_ms: Date.now()
    }, payload);

    if (!detail.missionId && detail.mission_id) detail.missionId = detail.mission_id;
    if (!detail.mission_id && detail.missionId) detail.mission_id = detail.missionId;

    const validationResult =
        (typeof window !== 'undefined' && typeof window.validateSpyopsEvent === 'function')
            ? window.validateSpyopsEvent(detail)
            : { ok: true, normalized: detail, errors: [] };
    const normalizedDetail = validationResult.normalized || detail;

    if (!validationResult.ok) {
        const isDev =
            typeof location !== 'undefined' &&
            (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:');
        if (isDev && typeof console !== 'undefined' && typeof console.warn === 'function') {
            console.warn('[SpyOps Event Validation Failed]', validationResult.errors, normalizedDetail);
        }
    }

    try {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('spyops_event', { detail: normalizedDetail }));
        }
    } catch {}
    try {
        if (typeof console !== 'undefined' && console.debug) {
            console.debug(`[SpyOps Event] ${eventName}`, normalizedDetail);
        }
    } catch {}
}

function emitSessionEnd(reason = 'page_end') {
    if (sessionEndLogged) return;
    sessionEndLogged = true;
    emitSpyOpsEvent('session_end', getMissionPayload(currentLevelIndex, {
        reason,
        session_ms: Date.now() - sessionStartedAt
    }));
}

class LevelGenerator {
    static generate(levelNum) {
        const diffMultiplier = getDifficultyMultiplier(levelNum);

        // 난이도 곡선에 따른 파라미터 조정
        const scrambleMoves = Math.min(100, Math.floor((6 + levelNum * 1.2) * diffMultiplier));
        const dataBlockCount = Math.min(Math.floor((9 + levelNum * 0.6) * diffMultiplier), 20);
        const firewallCount = Math.min(Math.floor((levelNum / 4) * diffMultiplier), 5);

        const id = `gen-${levelNum}`;
        const name = `Sector ${levelNum}`;

        // 다중 타겟 설정: 레벨이 올라갈수록 타겟 개수 증가 (최대 3개)
        const targetCount = Math.min(Math.floor(levelNum / 10) + 1, 3);
        const targets = [];
        const targetTypes = [2, 1, 4]; // 코어, 데이터(파랑), 데이터(초록) 등

        let grid = Array(GRID_SIZE).fill().map(() =>
            Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(0))
        );

        // 타겟 배치 및 초기 블록 위치 설정
        const availableTargetPos = [
            { x: 2, y: 2, z: 2 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 0, z: 2 },
            { x: 0, y: 0, z: 2 }, { x: 2, y: 2, z: 0 }
        ];

        for (let i = 0; i < targetCount; i++) {
            const pos = availableTargetPos[i];
            const type = targetTypes[i % targetTypes.length];
            targets.push({ ...pos, type });
            grid[pos.x][pos.y][pos.z] = type;
        }

        // Start one reversible move away from the solved board. Keep the core exit
        // empty while placing obstacles and keep both ends safe from explosions.
        const coreExit = targets[0];
        const firstStep = { x: coreExit.x - 1, y: coreExit.y, z: coreExit.z };
        grid[firstStep.x][firstStep.y][firstStep.z] = 2;
        const safeStarts = [...targets, firstStep];

        // 폭발 블록 (Type 7) 배치 - 타겟 주변 제외
        let explosivesAdded = 0;
        const explosiveCount = Math.min(Math.floor(levelNum / 6) + (levelNum > 10 ? 1 : 0), 4);
        while (explosivesAdded < explosiveCount) {
            const rx = Math.floor(Math.random() * 3);
            const ry = Math.floor(Math.random() * 3);
            const rz = Math.floor(Math.random() * 3);

            // 타겟 위치나 타겟 바로 옆은 피해서 배치 (초기 안정성 확보)
            const isTargetNear = safeStarts.some(t => Math.abs(t.x - rx) + Math.abs(t.y - ry) + Math.abs(t.z - rz) <= 1);

            if (grid[rx][ry][rz] === 0 && !isTargetNear) {
                grid[rx][ry][rz] = 7;
                explosivesAdded++;
            }
        }

        // 방화벽 (Type 3) 배치
        let firewallsAdded = 0;
        while (firewallsAdded < firewallCount) {
            const rx = Math.floor(Math.random() * 3);
            const ry = Math.floor(Math.random() * 3);
            const rz = Math.floor(Math.random() * 3);
            if (grid[rx][ry][rz] === 0) {
                grid[rx][ry][rz] = 3;
                firewallsAdded++;
            }
        }

        // 추가 데이터 블록 배치
        const dataTypes = [1, 4, 5, 6];
        let dataAdded = 0;
        const capacity = GRID_SIZE ** 3 - targetCount - firewallCount - explosiveCount - 2;
        while (dataAdded < Math.min(dataBlockCount - targetCount, capacity)) {
            const rx = Math.floor(Math.random() * 3);
            const ry = Math.floor(Math.random() * 3);
            const rz = Math.floor(Math.random() * 3);
            if (grid[rx][ry][rz] === 0) {
                const randomType = dataTypes[Math.floor(Math.random() * dataTypes.length)];
                grid[rx][ry][rz] = randomType;
                dataAdded++;
            }
        }

        // Scramble: 해결 가능한 경로 보장을 위해 Safe Move 체크 포함
        const axes = ['x', 'y', 'z'];
        grid[coreExit.x][coreExit.y][coreExit.z] = 0;
        let actualMoves = 1;
        let timeout = 0;

        while (actualMoves < scrambleMoves && timeout < 1000) {
            timeout++;
            const axis = axes[Math.floor(Math.random() * 3)];
            const dir = Math.random() > 0.5 ? 1 : -1;

            const movableBlocks = [];
            for (let x = 0; x < 3; x++) {
                for (let y = 0; y < 3; y++) {
                    for (let z = 0; z < 3; z++) {
                        const type = grid[x][y][z];
                        // 움직일 수 있는 블록 타입 (폭발/방화벽 제외)
                        if ([1, 2, 4, 5, 6].includes(type)) {
                            const nx = x + (axis === 'x' ? dir : 0);
                            const ny = y + (axis === 'y' ? dir : 0);
                            const nz = z + (axis === 'z' ? dir : 0);

                            if (nx >= 0 && nx < 3 && ny >= 0 && ny < 3 && nz >= 0 && nz < 3) {
                                if (type === 2 && nx === coreExit.x && ny === coreExit.y && nz === coreExit.z) continue;
                                if (grid[nx][ny][nz] === 0) {
                                    // [CRITICAL] 100% 해결 가능성 보장: 
                                    // 이동할 위치가 폭발 블록(Type 7)과 인접하면 안 됨 (역순이므로 정방향에서 안전한 경로여야 함)
                                    let isSafe = true;
                                    const adj = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
                                    for (const [adx, ady, adz] of adj) {
                                        const ax = nx + adx, ay = ny + ady, az = nz + adz;
                                        const sourceUnsafe = isInBounds(x + adx, y + ady, z + adz) && grid[x + adx][y + ady][z + adz] === 7;
                                        if (sourceUnsafe || (isInBounds(ax, ay, az) && grid[ax][ay][az] === 7)) {
                                            isSafe = false;
                                            break;
                                        }
                                    }

                                    if (isSafe) {
                                        movableBlocks.push({ x, y, z, nx, ny, nz, type });
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (movableBlocks.length > 0) {
                const move = movableBlocks[Math.floor(Math.random() * movableBlocks.length)];
                grid[move.nx][move.ny][move.nz] = move.type;
                grid[move.x][move.y][move.z] = 0;
                actualMoves++;
            }
        }

        // 블록 목록 추출
        const blocks = [];
        for (let x = 0; x < 3; x++) {
            for (let y = 0; y < 3; y++) {
                for (let z = 0; z < 3; z++) {
                    if (grid[x][y][z] !== 0) {
                        blocks.push({ x, y, z, type: grid[x][y][z] });
                    }
                }
            }
        }

        return {
            id,
            name,
            moveLimit: Math.max(10, Math.floor(actualMoves * 1.6)),
            targets,
            blocks
        };
    }
}

function setupScene(container) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a);
    scene.fog = new THREE.FogExp2(0x1a1a1a, 0.08);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(-4, 5, -7);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    onWindowResize();
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0x404040, 2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x00ffcc, 1, 10);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;

    // 초기 카메라 제한 없음
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;

    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();

    const gridHelper = new THREE.GridHelper(10, 10, 0x333333, 0x222222);
    gridHelper.position.y = -2.5;
    scene.add(gridHelper);

    const geometry = new THREE.BoxGeometry(GRID_SIZE * 1.2, GRID_SIZE * 1.2, GRID_SIZE * 1.2);
    const edges = new THREE.EdgesGeometry(geometry);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x444444 }));
    scene.add(line);
}

function bindRuntimeEvents() {
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', onKeyDown);
    renderer.domElement.addEventListener('pointerdown', onPointerDown, { capture: true });
    renderer.domElement.addEventListener('pointermove', onPointerMove, { capture: true });
    renderer.domElement.addEventListener('pointerup', onPointerUp, { capture: true });
    renderer.domElement.addEventListener('pointercancel', onPointerUp, { capture: true });
}

function bindUiEvents() {
    ui.resetBtn.addEventListener('click', resetLevel);
    ui.modalButton.addEventListener('click', nextLevel);
    document.getElementById('story-restart-btn').addEventListener('click', () => {
        loadLevel(0);
        showIntro();
    });
    document.getElementById('replay-btn').addEventListener('click', resetLevel);
    ui.xrayBtn.addEventListener('click', toggleXRay);
    ui.undoBtn.addEventListener('click', undoMove);
    ui.helpBtn.addEventListener('click', showIntro);
    ui.startBtn.addEventListener('click', hideIntro);
    if (ui.soundBtn) {
        ui.soundBtn.addEventListener('click', toggleSound);
    }
}

function initializeSystems() {
    performanceTracker = new PerformanceTracker();
    soundManager = new SoundManager();
    updateSoundButton();
}

function restoreProgressState() {
    const savedIndex = Number(localStorage.getItem(PROGRESS_KEY));
    currentLevelIndex = Number.isSafeInteger(savedIndex) && savedIndex >= 0 ? savedIndex : 0;
}

function hideLoaderAfterStartup() {
    setTimeout(() => {
        document.getElementById('loader').style.opacity = 0;
        setTimeout(() => document.getElementById('loader').remove(), 500);
    }, 1000);
}

function init() {
    const container = document.getElementById('canvas-container');

    setupScene(container);
    setupMoveHints();
    createTargetZone();

    bindRuntimeEvents();
    bindUiEvents();
    setupMoveButtons();
    exposeDebugApi();

    initializeSystems();
    restoreProgressState();
    loadLevel(currentLevelIndex);
    if (activeLevel.chapter) showIntro();
    hideLoaderAfterStartup();

    animate();
}

function setupMoveButtons() {
    const bindMove = (id, axis, dir) => {
        const btn = document.getElementById(id);
        btn.addEventListener('click', (event) => {
            event.stopPropagation();
            moveSelectedBlock(axis, dir);
        });
    };

    bindMove('move-x-pos', 'x', 1);
    bindMove('move-x-neg', 'x', -1);
    bindMove('move-y-pos', 'y', 1);
    bindMove('move-y-neg', 'y', -1);
    bindMove('move-z-pos', 'z', 1);
    bindMove('move-z-neg', 'z', -1);
}

function setupMoveHints() {
    moveHintGeometry = new THREE.BoxGeometry(BLOCK_SIZE * 0.55, BLOCK_SIZE * 0.55, BLOCK_SIZE * 0.55);
    moveHintMaterial = new THREE.MeshBasicMaterial({
        color: COLOR_HINT,
        transparent: true,
        opacity: 0.35,
        depthWrite: false
    });
    moveHintGroup = new THREE.Group();
    scene.add(moveHintGroup);
}

function exposeDebugApi() {
    if (!DEBUG_MODE) {
        return;
    }

    window.__coreHackerDebug = {
        selectBlockAt: (x, y, z) => {
            const mesh = blocks.find(
                (block) => block.userData.gx === x && block.userData.gy === y && block.userData.gz === z
            );
            if (!mesh) {
                return false;
            }
            selectBlock(mesh);
            return true;
        },
        getScreenPos: (x, y, z) => {
            if (!isInBounds(x, y, z)) {
                return null;
            }
            if (!gridData[x] || !gridData[x][y] || gridData[x][y][z] === 0) {
                return null;
            }
            return worldToScreen(getWorldPos(x, y, z));
        },
        getScreenPosAny: (x, y, z) => {
            if (!isInBounds(x, y, z)) {
                return null;
            }
            return worldToScreen(getWorldPos(x, y, z));
        },
        getSelectedScreenPos: () => {
            if (!selectedBlock) {
                return null;
            }
            return worldToScreen(selectedBlock.position.clone());
        },
        move: (axis, dir) => {
            moveSelectedBlock(axis, dir);
        },
        undo: () => {
            undoMove();
        },
        reset: () => {
            resetLevel();
        },
        toggleXRay: () => {
            toggleXRay();
        },
        getCameraState: () => ({
            position: camera.position.toArray(),
            target: controls.target.toArray()
        }),
        getValidMoves: () => {
            if (!selectedBlock) {
                return [];
            }
            const { gx, gy, gz, type } = selectedBlock.userData;
            if (type === 3) {
                return [];
            }
            const candidates = [
                { axis: 'x', dir: 1, nx: gx + 1, ny: gy, nz: gz },
                { axis: 'x', dir: -1, nx: gx - 1, ny: gy, nz: gz },
                { axis: 'y', dir: 1, nx: gx, ny: gy + 1, nz: gz },
                { axis: 'y', dir: -1, nx: gx, ny: gy - 1, nz: gz },
                { axis: 'z', dir: 1, nx: gx, ny: gy, nz: gz + 1 },
                { axis: 'z', dir: -1, nx: gx, ny: gy, nz: gz - 1 }
            ];
            return candidates
                .filter((candidate) => isInBounds(candidate.nx, candidate.ny, candidate.nz))
                .filter((candidate) => gridData[candidate.nx][candidate.ny][candidate.nz] === 0)
                .map((candidate) => ({
                    axis: candidate.axis,
                    dir: candidate.dir,
                    x: candidate.nx,
                    y: candidate.ny,
                    z: candidate.nz
                }));
        },
        getTapTarget: () => {
            if (!blocks.length) {
                return null;
            }
            let best = null;
            let bestDistance = Infinity;
            blocks.forEach((block) => {
                const distance = block.position.distanceTo(camera.position);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    best = block;
                }
            });
            if (!best) {
                return null;
            }
            return {
                x: best.userData.gx,
                y: best.userData.gy,
                z: best.userData.gz,
                screen: worldToScreen(best.position.clone())
            };
        },
        forceWin: () => {
            const core = blocks.find((block) => block.userData.type === 2);
            if (!core) {
                return false;
            }
            const from = { x: core.userData.gx, y: core.userData.gy, z: core.userData.gz };
            const targetPos = getPrimaryTargetPos();
            if (!targetPos) {
                return false;
            }
            const to = { ...targetPos };
            if (!isInBounds(to.x, to.y, to.z)) {
                return false;
            }
            if (gridData[to.x][to.y][to.z] !== 0) {
                return false;
            }
            selectBlock(core);
            applyMove(core, from, to, true);
            return true;
        },
        getState: () => ({
            moveCount,
            isGameClear,
            currentLevelIndex,
            xray: isXRayMode,
            targetPos: getPrimaryTargetPos(),
            selected: selectedBlock
                ? {
                    x: selectedBlock.userData.gx,
                    y: selectedBlock.userData.gy,
                    z: selectedBlock.userData.gz,
                    type: selectedBlock.userData.type
                }
                : null
        })
    };
}

function onKeyDown(event) {
    if (event.repeat || !ui.introModal.inert || !ui.modal.inert) {
        return;
    }

    const key = event.key.toLowerCase();
    if (key === 'r') {
        resetLevel();
        return;
    }
    if (key === 'u') {
        undoMove();
        return;
    }
    if (key === 'x') {
        toggleXRay();
        return;
    }

    if (!selectedBlock || isAnimating || isGameClear) {
        return;
    }

    switch (key) {
        case 'arrowleft':
            moveSelectedBlock('x', -1);
            break;
        case 'arrowright':
            moveSelectedBlock('x', 1);
            break;
        case 'arrowup':
            moveSelectedBlock('y', 1);
            break;
        case 'arrowdown':
            moveSelectedBlock('y', -1);
            break;
        case 'q':
            moveSelectedBlock('z', 1);
            break;
        case 'e':
            moveSelectedBlock('z', -1);
            break;
        default:
            break;
    }
}

function getWorldPos(x, y, z) {
    const offset = (GRID_SIZE - 1) / 2 * TOTAL_SIZE;
    return new THREE.Vector3(
        x * TOTAL_SIZE - offset,
        y * TOTAL_SIZE - offset,
        z * TOTAL_SIZE - offset
    );
}

function createTargetZone() {
    // 기존 타겟 존 그룹 제거
    if (targetZoneMesh) {
        scene.remove(targetZoneMesh);
    }

    targetZoneMesh = new THREE.Group();

    // targets 배열을 순회하며 목적지 렌더링
    targets.forEach(t => {
        let color;
        if (t.type === 2) color = targets.length === 1 ? COLOR_TARGET : COLOR_CORE;
        else if (t.type === 4) color = COLOR_DATA_GREEN;
        else if (t.type === 1) color = COLOR_NORMAL;
        else color = COLOR_TARGET;

        const geometry = new THREE.BoxGeometry(BLOCK_SIZE * 1.05, BLOCK_SIZE * 1.05, BLOCK_SIZE * 1.05);
        const edges = new THREE.EdgesGeometry(geometry);
        const marker = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
            color: color,
            linewidth: 2,
            transparent: true,
            opacity: 0.8
        }));

        const glowGeo = new THREE.BoxGeometry(BLOCK_SIZE * 0.8, BLOCK_SIZE * 0.8, BLOCK_SIZE * 0.8);
        const glowMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.1,
            wireframe: true
        });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        marker.add(glowMesh);

        marker.position.copy(getWorldPos(t.x, t.y, t.z));
        targetZoneMesh.add(marker);
    });

    scene.add(targetZoneMesh);
}

function createEmptyGrid() {
    const grid = [];
    for (let x = 0; x < GRID_SIZE; x += 1) {
        grid[x] = [];
        for (let y = 0; y < GRID_SIZE; y += 1) {
            grid[x][y] = [];
            for (let z = 0; z < GRID_SIZE; z += 1) {
                grid[x][y][z] = 0;
            }
        }
    }
    return grid;
}

function rebuildGridFromLevel(level) {
    blocks.forEach((block) => scene.remove(block));
    blocks = [];
    gridData = createEmptyGrid();

    level.blocks.forEach((block) => {
        if (!isInBounds(block.x, block.y, block.z)) {
            return;
        }
        gridData[block.x][block.y][block.z] = block.type;
    });
}

function updateHandicapState() {
    if (!performanceTracker) {
        return;
    }
    isHandicapActive = performanceTracker.shouldApplyHandicap();
    applyCameraLimits();
}

function getLevelGuideMessage() {
    let message = activeLevel?.guide || (targets.length > 1
        ? '같은 색 블록을 각 출구에 맞추세요.' : '빨간 코어를 초록색 출구로 옮기세요.');
    if (isHandicapActive) {
        message += ' [핸디캡: 회전 제한 활성화]';
    }
    return message;
}

function getPrimaryTargetPos() {
    if (!targets || targets.length === 0) {
        return null;
    }
    const coreTarget = targets.find((target) => target.type === 2);
    const selectedTarget = coreTarget || targets[0];
    return { x: selectedTarget.x, y: selectedTarget.y, z: selectedTarget.z };
}

function loadLevel(index, level = resolveLevel(index)) {
    if (activeLevel !== level) boardBest = null;
    activeLevel = level;
    currentLevelIndex = index;
    localStorage.setItem(PROGRESS_KEY, currentLevelIndex);

    targets = level.targets ? [...level.targets] : [{ ...level.target, type: 2 }];
    moveCount = 0;
    moveHistory = [];

    ui.modal.classList.remove('show');
    ui.modal.inert = true;
    document.getElementById('ui-layer').inert = false;
    isGameClear = false;

    rebuildGridFromLevel(level);

    createTargetZone(); // 타겟 렌더링 호출 위치 변경 및 보완
    createBlocksFromGrid();
    deselect();

    isXRayMode = false;
    ui.xrayBtn.classList.remove('active');
    updateXRayVisuals();

    currentLevelName = level.name;
    document.getElementById('mission-label').textContent = level.chapter
        ? `SpyOps · 작전 이중 서명 · ${index + 1}/${LEVELS.length} · ${level.chapter}` : `자유 임무 · ${level.name}`;

    updateHandicapState();

    updateStats();
    emitSpyOpsEvent('mission_start', getMissionPayload(index, {
        move_limit: resolveMoveLimit(index, level)
    }));
    updateMessage(getLevelGuideMessage());
}

function resetLevel() {
    if (isAnimating) return;
    if (!isGameClear) {
        emitSpyOpsEvent('abandon', getMissionPayload(currentLevelIndex, { reason: 'restart' }));
    }
    loadLevel(currentLevelIndex, activeLevel);
    ui.helpBtn.focus();
}

function nextLevel() {
    if (!isGameClear) return;
    loadLevel(currentLevelIndex + 1);
    if (activeLevel.chapter) showIntro();
    else ui.helpBtn.focus();
}

function showIntro() {
    if (isAnimating || isGameClear) return;
    document.getElementById('chapter-label').textContent = activeLevel.chapter
        ? `SpyOps · 작전 이중 서명 · 임무 ${currentLevelIndex + 1} / ${LEVELS.length}` : '자유 임무';
    document.getElementById('chapter-title').textContent = activeLevel.chapter || activeLevel.name;
    document.getElementById('goal-instruction').textContent = targets.length > 1
        ? '색이 같은 블록을 각 출구로 옮기세요.' : '빨간 코어를 초록색 출구로 옮기세요.';
    document.getElementById('chapter-story').textContent = activeLevel.briefing || getLevelGuideMessage();
    document.getElementById('ui-layer').inert = true;
    ui.introModal.inert = false;
    ui.introModal.classList.add('show');
    ui.startBtn.focus();
}

function hideIntro() {
    ui.introModal.classList.remove('show');
    ui.introModal.inert = true;
    document.getElementById('ui-layer').inert = false;
    ui.helpBtn.focus();
}

function updateStats() {
    const level = activeLevel;
    ui.levelText.textContent = `${currentLevelIndex + 1}`;

    const limit = resolveMoveLimit(currentLevelIndex, level);
    const limitText = limit ? `/${limit}` : '';
    ui.moveText.textContent = `${moveCount}${limitText}`;

    if (limit && moveCount > limit) {
        ui.moveText.classList.add('over-limit');
    } else {
        ui.moveText.classList.remove('over-limit');
    }
    updateUndoState();
}

function createBlocksFromGrid() {
    const geometry = new RoundedBoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE, 4, 0.1);

    for (let x = 0; x < GRID_SIZE; x += 1) {
        for (let y = 0; y < GRID_SIZE; y += 1) {
            for (let z = 0; z < GRID_SIZE; z += 1) {
                const type = gridData[x][y][z];
                if (type === 0) continue;

                // 다양한 블록 색상 처리
                let color;
                if (type === 2) color = COLOR_CORE;
                else if (type === 3) color = COLOR_FIREWALL;
                else if (type === 4) color = COLOR_DATA_GREEN;
                else if (type === 5) color = COLOR_DATA_YELLOW;
                else if (type === 6) color = COLOR_DATA_PURPLE;
                else if (type === 7) color = COLOR_EXPLOSIVE;
                else color = COLOR_NORMAL;

                const material = new THREE.MeshStandardMaterial({
                    color,
                    roughness: (type === 3 || type === 7) ? 0.8 : 0.3,
                    metalness: (type === 3 || type === 7) ? 0.2 : 0.7,
                    transparent: true,
                    opacity: 1
                });

                if (type === 7) {
                    material.emissive.setHex(COLOR_EXPLOSIVE_GLOW);
                    material.emissiveIntensity = 0.5;
                }

                const mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(getWorldPos(x, y, z));
                mesh.userData = {
                    gx: x,
                    gy: y,
                    gz: z,
                    type,
                    originalColor: material.color.clone()
                };

                scene.add(mesh);
                blocks.push(mesh);
            }
        }
    }
}

function toggleXRay() {
    isXRayMode = !isXRayMode;
    if (isXRayMode) ui.xrayBtn.classList.add('active');
    else ui.xrayBtn.classList.remove('active');

    updateXRayVisuals();
}

function toggleSound() {
    if (soundManager) {
        soundManager.toggle();
        updateSoundButton();
    }
}

function updateSoundButton() {
    if (!ui.soundBtn) return;
    if (soundManager && soundManager.enabled) {
        ui.soundBtn.textContent = '🔊';
        ui.soundBtn.classList.add('active');
    } else {
        ui.soundBtn.textContent = '🔇';
        ui.soundBtn.classList.remove('active');
    }
}

function applyCameraLimits() {
    if (!controls) return;

    if (isHandicapActive) {
        // 핸디캡 활성화: 회전 제한
        const azimuthLimit = (70 * Math.PI) / 180; // ±70도
        controls.minAzimuthAngle = -azimuthLimit;
        controls.maxAzimuthAngle = azimuthLimit;
        controls.minPolarAngle = (20 * Math.PI) / 180; // 20도
        controls.maxPolarAngle = (70 * Math.PI) / 180; // 70도
    } else {
        // 핸디캡 비활성화: 제한 없음
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        controls.minPolarAngle = 0;
        controls.maxPolarAngle = Math.PI;
    }
}

function updateXRayVisuals() {
    blocks.forEach((mesh) => {
        if (mesh === selectedBlock) {
            mesh.material.opacity = 1;
            mesh.material.wireframe = false;
            mesh.material.depthWrite = true;
        } else {
            if (isXRayMode) {
                mesh.material.opacity = mesh.userData.type === 3 ? 0.5 : 0.2;
                mesh.material.wireframe = false;
                mesh.material.depthWrite = false;
            } else {
                mesh.material.opacity = 1;
                mesh.material.wireframe = false;
                mesh.material.depthWrite = true;
            }
        }
        mesh.material.needsUpdate = true;
    });
}

function getAxisScreenVector(axisVector, origin) {
    const width = renderer.domElement.clientWidth;
    const height = renderer.domElement.clientHeight;
    const start = origin.clone();
    const end = origin.clone().add(axisVector);
    const startNdc = start.project(camera);
    const endNdc = end.project(camera);
    const sx = (startNdc.x * 0.5 + 0.5) * width;
    const sy = (-startNdc.y * 0.5 + 0.5) * height;
    const ex = (endNdc.x * 0.5 + 0.5) * width;
    const ey = (-endNdc.y * 0.5 + 0.5) * height;
    return new THREE.Vector2(ex - sx, ey - sy);
}

function worldToScreen(world) {
    const rect = renderer.domElement.getBoundingClientRect();
    const projected = world.clone().project(camera);
    return {
        x: rect.left + (projected.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-projected.y * 0.5 + 0.5) * rect.height
    };
}

function getSwipeAxisCandidate(dx, dy, threshold) {
    if (!selectedBlock) {
        return null;
    }
    const swipeVector = new THREE.Vector2(dx, dy);
    if (swipeVector.lengthSq() === 0) {
        return null;
    }
    swipeVector.normalize();

    const origin = selectedBlock.position.clone();
    const axes = [
        { axis: 'x', dir: 1, vec: new THREE.Vector3(1, 0, 0) },
        { axis: 'x', dir: -1, vec: new THREE.Vector3(-1, 0, 0) },
        { axis: 'y', dir: 1, vec: new THREE.Vector3(0, 1, 0) },
        { axis: 'y', dir: -1, vec: new THREE.Vector3(0, -1, 0) },
        { axis: 'z', dir: 1, vec: new THREE.Vector3(0, 0, 1) },
        { axis: 'z', dir: -1, vec: new THREE.Vector3(0, 0, -1) }
    ];

    let best = null;
    let bestScore = 0;
    axes.forEach((candidate) => {
        const screenVec = getAxisScreenVector(candidate.vec, origin);
        if (screenVec.lengthSq() < 0.0001) {
            return;
        }
        screenVec.normalize();
        const score = screenVec.dot(swipeVector);
        if (score > bestScore) {
            bestScore = score;
            best = candidate;
        }
    });

    if (!best || bestScore < threshold) {
        return null;
    }
    return { axis: best.axis, dir: best.dir };
}

function onPointerDown(event) {
    if (isAnimating || isGameClear) {
        return;
    }

    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects([...blocks, ...moveHintGroup.children], false);
    const hit = intersects[0]?.object;
    if (hit && hit.parent === moveHintGroup) {
        pointerStates.set(event.pointerId, {
            mode: 'hint', axis: hit.userData.axis, dir: hit.userData.dir,
            startX: event.clientX, startY: event.clientY
        });
        renderer.domElement.setPointerCapture(event.pointerId);
        event.stopImmediatePropagation();
        return;
    }

    if (intersects.length > 0) {
        selectBlock(intersects[0].object);
        setSwipePreview(null);
        pointerStates.set(event.pointerId, {
            mode: 'block',
            startX: event.clientX,
            startY: event.clientY,
            lastX: event.clientX,
            lastY: event.clientY
        });
        renderer.domElement.setPointerCapture(event.pointerId);
        event.stopPropagation();
        return;
    }

    if (event.pointerType === 'mouse') {
        deselect();
    }
    pointerStates.set(event.pointerId, {
        mode: 'orbit',
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY
    });
}

function onPointerMove(event) {
    const state = pointerStates.get(event.pointerId);
    if (!state) {
        return;
    }
    state.lastX = event.clientX;
    state.lastY = event.clientY;

    if (state.mode === 'block') {
        const dx = state.lastX - state.startX;
        const dy = state.lastY - state.startY;
        const distance = Math.hypot(dx, dy);
        if (distance >= SWIPE_PREVIEW_THRESHOLD) {
            setSwipePreview(getSwipeAxisCandidate(dx, dy, SWIPE_PREVIEW_SCORE));
        } else {
            setSwipePreview(null);
        }
        event.stopPropagation();
    }
}

function onPointerUp(event) {
    const state = pointerStates.get(event.pointerId);
    if (!state) {
        return;
    }

    if (state.mode === 'hint') {
        if (event.type === 'pointerup' &&
            Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < SWIPE_PREVIEW_THRESHOLD) {
            moveSelectedBlock(state.axis, state.dir);
        }
        event.stopImmediatePropagation();
        renderer.domElement.releasePointerCapture(event.pointerId);
    } else if (state.mode === 'block') {
        const dx = state.lastX - state.startX;
        const dy = state.lastY - state.startY;
        const distance = Math.hypot(dx, dy);

        if (event.type === 'pointerup' && distance >= SWIPE_THRESHOLD) {
            const swipe = getSwipeAxisCandidate(dx, dy, SWIPE_SCORE_THRESHOLD);
            if (swipe) {
                moveSelectedBlock(swipe.axis, swipe.dir);
            }
        }
        setSwipePreview(null);
        event.stopPropagation();
        renderer.domElement.releasePointerCapture(event.pointerId);
    }

    pointerStates.delete(event.pointerId);
}

function selectBlock(mesh) {
    if (selectedBlock) {
        selectedBlock.material.emissive.setHex(0x000000);
    }

    selectedBlock = mesh;
    selectedBlock.material.emissive.setHex(0x333333);

    const { type } = mesh.userData;
    const blockName = getBlockName(type);
    updateMessage(isImmovableType(type)
        ? `${blockName}은 고정돼 있어요. 다른 블록을 고르세요.`
        : `${blockName} 선택됨 · 빛나는 빈칸을 눌러 이동하세요.`);

    // 효과음 재생
    if (soundManager) soundManager.playSelect();

    updateMoveButtons();
    updateMoveHints();
    updateXRayVisuals();
}

function deselect() {
    if (selectedBlock) {
        selectedBlock.material.emissive.setHex(0x000000);
    }
    selectedBlock = null;
    updateMessage(getLevelGuideMessage());
    disableAllMoveButtons();

    updateMoveHints();
    updateXRayVisuals();
}

function updateMoveButtons() {
    if (!selectedBlock) {
        return;
    }
    const { gx, gy, gz, type } = selectedBlock.userData;
    if (isImmovableType(type)) {
        disableAllMoveButtons();
        return;
    }
    setMoveAxisDisabled('x', !isCellEmpty(gx + 1, gy, gz), !isCellEmpty(gx - 1, gy, gz));
    setMoveAxisDisabled('y', !isCellEmpty(gx, gy + 1, gz), !isCellEmpty(gx, gy - 1, gz));
    setMoveAxisDisabled('z', !isCellEmpty(gx, gy, gz + 1), !isCellEmpty(gx, gy, gz - 1));
}

function clearMoveHints() {
    if (!moveHintGroup) {
        return;
    }
    while (moveHintGroup.children.length > 0) {
        const hint = moveHintGroup.children[0];
        hint.material.dispose();
        moveHintGroup.remove(hint);
    }
}

function updateMoveHints() {
    clearMoveHints();
    if (!selectedBlock || isAnimating || isGameClear) {
        return;
    }
    const { gx, gy, gz, type } = selectedBlock.userData;
    if (isImmovableType(type)) {
        return;
    }

    MOVE_DIRECTIONS.forEach((direction) => {
        const nx = gx + direction.dx;
        const ny = gy + direction.dy;
        const nz = gz + direction.dz;
        if (!isCellEmpty(nx, ny, nz)) {
            return;
        }
        const hintMaterial = moveHintMaterial.clone();
        const hint = new THREE.Mesh(moveHintGeometry, hintMaterial);
        hint.position.copy(getWorldPos(nx, ny, nz));
        hint.userData = {
            axis: direction.axis,
            dir: direction.dir
        };
        moveHintGroup.add(hint);
    });

    applySwipePreview();
}

function setHintVisual(mesh, isActive) {
    mesh.material.opacity = isActive ? 0.75 : 0.35;
    mesh.material.color.setHex(isActive ? COLOR_HINT_ACTIVE : COLOR_HINT);
    mesh.scale.setScalar(isActive ? 1.15 : 1);
    mesh.material.needsUpdate = true;
}

function applySwipePreview() {
    if (!moveHintGroup) {
        return;
    }
    moveHintGroup.children.forEach((hint) => {
        const matches =
            swipePreview &&
            hint.userData.axis === swipePreview.axis &&
            hint.userData.dir === swipePreview.dir;
        setHintVisual(hint, Boolean(matches));
    });
}

function setSwipePreview(preview) {
    const same =
        (swipePreview?.axis === preview?.axis) &&
        (swipePreview?.dir === preview?.dir);
    if (same) {
        return;
    }
    swipePreview = preview;
    applySwipePreview();
}

function moveSelectedBlock(axis, dir) {
    if (!selectedBlock || isAnimating || isGameClear) return;

    const { gx, gy, gz, type } = selectedBlock.userData;
    if (isImmovableType(type)) {
        updateMessage(type === 3 ? '방화벽 블록은 이동할 수 없습니다.' : '폭발 블록은 조작할 수 없습니다.');
        if (soundManager) soundManager.playError();
        return;
    }
    const from = { x: gx, y: gy, z: gz };
    const to = getMoveTarget(from, axis, dir);

    if (!isCellEmpty(to.x, to.y, to.z)) {
        if (soundManager) soundManager.playError();
        return;
    }

    // 효과음 재생
    if (soundManager) soundManager.playMove();

    applyMove(selectedBlock, from, to, true);
}

function applyMove(block, from, to, recordHistory) {
    isAnimating = true;
    gridData[to.x][to.y][to.z] = block.userData.type;
    gridData[from.x][from.y][from.z] = 0;

    block.userData.gx = to.x;
    block.userData.gy = to.y;
    block.userData.gz = to.z;

    if (recordHistory) {
        moveHistory.push({ block, from, to });
    }

    animateBlockMove(block, from, to, () => {
        isAnimating = false;
        updateMoveButtons();
        updateMoveHints();
        updateMoveCount(recordHistory ? 1 : -1);
        updateUndoState();

        // 1. 폭발 블록 인접 체크 (이동 종료 후)
        const exploded = checkExplosion(to.x, to.y, to.z);
        if (exploded || isGameClear) return; // 폭발했거나 이미 승리했으면 중단

        // 2. 승리 조건 체크 (모든 타겟 충족 여부)
        if (checkWinCondition()) {
            handleVictory();
        }
    });
}

function checkExplosion(x, y, z) {
    for (const direction of MOVE_DIRECTIONS) {
        const nx = x + direction.dx;
        const ny = y + direction.dy;
        const nz = z + direction.dz;
        if (isInBounds(nx, ny, nz) && gridData[nx][ny][nz] === 7) {
            handleExplosion();
            return true;
        }
    }
    return false;
}

function handleExplosion() {
    if (soundManager) soundManager.playError();
    updateMessage('💥 경고: 폭발 블록에 접촉했습니다! 시스템 복구 중...');
    emitSpyOpsEvent('mission_fail', getMissionPayload(currentLevelIndex, {
        reason: 'explosion'
    }));

    // 시각 효과 (간단한 화면 흔들림 효과 등 가능하지만 여기서는 리셋으로 우선 구현)
    isAnimating = true;
    setTimeout(() => {
        isAnimating = false;
        resetLevel();
    }, 1200);
}

function checkWinCondition() {
    if (targets.length === 0) return false;

    // 모든 타겟 위치에 지정된 타입의 블록이 있는지 확인
    return targets.every(t => {
        return gridData[t.x][t.y][t.z] === t.type;
    });
}

function animateBlockMove(block, from, to, onComplete) {
    const startPos = getWorldPos(from.x, from.y, from.z);
    const endPos = getWorldPos(to.x, to.y, to.z);
    const duration = 200;
    const startTime = performance.now();

    const animateMove = (time) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);

        block.position.lerpVectors(startPos, endPos, ease);

        if (progress < 1) {
            requestAnimationFrame(animateMove);
        } else {
            block.position.copy(endPos);
            if (onComplete) onComplete();
        }
    };

    requestAnimationFrame(animateMove);
}

function undoMove() {
    if (isAnimating || isGameClear) return;
    const lastMove = moveHistory.pop();
    if (!lastMove) return;

    const { block, from, to } = lastMove;
    applyMove(block, to, from, false);
}

function updateMoveCount(delta) {
    if (delta !== 0) {
        moveCount = Math.max(0, moveCount + delta);
    }
    updateStats();
}

function updateUndoState() {
    ui.undoBtn.disabled = moveHistory.length === 0 || isAnimating || isGameClear;
}

function updateMessage(text) {
    ui.message.textContent = text;
}

function handleVictory() {
    isGameClear = true;
    const story = Boolean(activeLevel.chapter);
    const finale = story && currentLevelIndex === LEVELS.length - 1;
    const bestKey = `core_hacker_best_${activeLevel.id}`;
    const previous = story ? Number(localStorage.getItem(bestKey)) : boardBest;
    boardBest = previous > 0 ? Math.min(previous, moveCount) : moveCount;
    if (story) localStorage.setItem(bestKey, String(boardBest));
    document.getElementById('result-title').textContent = finale ? '작전 이중 서명 · 임무 완료'
        : story ? `임무 ${currentLevelIndex + 1} · 정보 확보` : '코어 회수 완료';
    document.getElementById('result-story').textContent = activeLevel.discovery || '이 구역의 목표 코어를 회수했습니다.';
    document.getElementById('result-record').textContent = `이번 ${moveCount}수 · 이 판의 최고 ${boardBest}수`;
    document.getElementById('story-restart-btn').hidden = !finale;
    ui.modalButton.textContent = finale ? '자유 임무 시작' : story ? '다음 브리핑' : '다음 구역 열기';
    document.getElementById('ui-layer').inert = true;
    ui.modal.inert = false;
    ui.modal.classList.add('show');
    ui.modalButton.focus();
    updateUndoState();
    emitSpyOpsEvent('mission_complete', getMissionPayload(currentLevelIndex, {
        move_count: moveCount,
        level_index: currentLevelIndex
    }));

    // 성과 기록
    const level = activeLevel;
    const limit = resolvePerformanceLimit(currentLevelIndex, level);
    if (performanceTracker && limit) {
        performanceTracker.recordLevel(moveCount, limit);
    }

    // 승리 효과음 재생
    if (soundManager) soundManager.playVictory();

    const animateWin = () => {
        if (!isGameClear) return;
        if (selectedBlock) {
            selectedBlock.rotation.y += 0.1;
            selectedBlock.rotation.x += 0.05;
        }
        requestAnimationFrame(animateWin);
    };
    animateWin();
}

function isInBounds(x, y, z) {
    return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE && z >= 0 && z < GRID_SIZE;
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.zoom = Math.min(0.86, camera.aspect / 0.72);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('pagehide', () => {
    emitSessionEnd('pagehide');
});
window.addEventListener('beforeunload', () => {
    emitSessionEnd('beforeunload');
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        emitSessionEnd('visibilitychange_hidden');
    }
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);

}

init();
