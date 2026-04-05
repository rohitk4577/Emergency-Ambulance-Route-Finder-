// --- Graph Data ---
const initialNodes = [
    { id: 'H1', label: 'City Hospital', x: 10, y: 20, type: 'hospital', icon: '🏥' },
    { id: 'N1', label: 'Junction A', x: 30, y: 15, type: 'node', icon: '📍' },
    { id: 'N2', label: 'Junction B', x: 50, y: 10, type: 'node', icon: '📍' },
    { id: 'N3', label: 'Market Square', x: 50, y: 40, type: 'node', icon: '📍' },
    { id: 'H2', label: 'General Hospital', x: 85, y: 15, type: 'hospital', icon: '🏥' },
    { id: 'N4', label: 'Junction C', x: 20, y: 60, type: 'node', icon: '📍' },
    { id: 'N5', label: 'Junction D', x: 50, y: 65, type: 'node', icon: '📍' },
    { id: 'N6', label: 'Bridge', x: 70, y: 35, type: 'node', icon: '📍' },
    { id: 'N7', label: 'Highway Exit', x: 85, y: 60, type: 'node', icon: '📍' },
    { id: 'E1', label: 'Crash Site', x: 50, y: 90, type: 'emergency', icon: '🚨' },
    { id: 'E2', label: 'Residential Fire', x: 10, y: 85, type: 'emergency', icon: '🔥' }
];

const initialEdges = [
    { u: 'H1', v: 'N1', distance: 4 }, { u: 'H1', v: 'N4', distance: 6 },
    { u: 'N1', v: 'N2', distance: 3 }, { u: 'N1', v: 'N3', distance: 5 },
    { u: 'N2', v: 'H2', distance: 7 }, { u: 'N2', v: 'N6', distance: 4 },
    { u: 'N3', v: 'N5', distance: 3 }, { u: 'N3', v: 'N6', distance: 2 },
    { u: 'H2', v: 'N7', distance: 6 }, { u: 'N4', v: 'N5', distance: 4 },
    { u: 'N4', v: 'E2', distance: 3 }, { u: 'N5', v: 'E1', distance: 4 },
    { u: 'N5', v: 'N7', distance: 5 }, { u: 'N6', v: 'N7', distance: 3 }
];

// --- State ---
let appState = {
    startNode: 'H1',
    endNode: 'E1',
    traffic: {}, // e.g. "H1-N1": 3.5 (multiplier)
    path: [],
    totalDist: 0,
    totalTime: 0
};

// --- DOM Elements ---
const elStart = document.getElementById('startNode');
const elEnd = document.getElementById('endNode');
const btnTraffic = document.getElementById('btn-traffic');
const btnClear = document.getElementById('btn-clear');
const layerEdges = document.getElementById('edges-layer');
const layerNodes = document.getElementById('nodes-layer');
const uiDist = document.getElementById('stat-dist');
const uiTime = document.getElementById('stat-time');
const uiFlow = document.getElementById('algorithm-flow');

// --- Initialization ---
function initApp() {
    // Populate Dropdowns
    initialNodes.forEach(n => {
        if (n.type === 'hospital') elStart.add(new Option(n.label, n.id));
        if (n.type === 'emergency') elEnd.add(new Option(n.label, n.id));
    });
    elStart.value = appState.startNode;
    elEnd.value = appState.endNode;

    // Event Listeners
    elStart.addEventListener('change', (e) => { appState.startNode = e.target.value; update(); });
    elEnd.addEventListener('change', (e) => { appState.endNode = e.target.value; update(); });

    btnTraffic.addEventListener('click', () => {
        const randomEdge = initialEdges[Math.floor(Math.random() * initialEdges.length)];
        const key = `${randomEdge.u}-${randomEdge.v}`;
        appState.traffic[key] = (appState.traffic[key] || 1) + (Math.random() * 3 + 2);
        update();
    });

    btnClear.addEventListener('click', () => {
        appState.traffic = {};
        update();
    });

    // Initial Render
    update();
}

// --- Core Application Loop ---
function update() {
    runDijkstra();
    renderStats();
    renderAlgorithmFlow();
    renderMap();
}

// --- Algorithm: Dijkstra ---
function runDijkstra() {
    if (!appState.startNode || !appState.endNode) return;

    const graph = {};
    initialNodes.forEach(n => graph[n.id] = {});

    initialEdges.forEach(edge => {
        const tMult = appState.traffic[`${edge.u}-${edge.v}`] || appState.traffic[`${edge.v}-${edge.u}`] || 1;
        const weight = edge.distance * tMult;
        graph[edge.u][edge.v] = { weight, distance: edge.distance };
        graph[edge.v][edge.u] = { weight, distance: edge.distance };
    });

    const distances = {};
    const previous = {};
    const unvisited = new Set(initialNodes.map(n => n.id));

    initialNodes.forEach(n => distances[n.id] = Infinity);
    distances[appState.startNode] = 0;

    while (unvisited.size > 0) {
        let curr = null;
        let minDist = Infinity;

        unvisited.forEach(nodeId => {
            if (distances[nodeId] < minDist) {
                minDist = distances[nodeId];
                curr = nodeId;
            }
        });

        if (curr === null || curr === appState.endNode) break;
        unvisited.delete(curr);

        for (let neighbor in graph[curr]) {
            if (unvisited.has(neighbor)) {
                const alt = distances[curr] + graph[curr][neighbor].weight;
                if (alt < distances[neighbor]) {
                    distances[neighbor] = alt;
                    previous[neighbor] = curr;
                }
            }
        }
    }

    // Reconstruct
    appState.path = [];
    let curr = appState.endNode;
    appState.totalDist = 0;

    if (previous[curr] || curr === appState.startNode) {
        while (curr) {
            appState.path.unshift(curr);
            if (previous[curr]) {
                appState.totalDist += graph[previous[curr]][curr].distance;
            }
            curr = previous[curr];
        }
    }
    appState.totalTime = distances[appState.endNode] === Infinity ? 0 : distances[appState.endNode].toFixed(1);
}

// --- UI Rendering ---
function renderStats() {
    uiDist.innerText = `${appState.totalDist} km`;
    uiTime.innerText = `${appState.totalTime} mins`;
}

function renderAlgorithmFlow() {
    uiFlow.innerHTML = '';
    if (appState.path.length === 0) {
        uiFlow.innerHTML = '<span class="text-xs text-red-500">No path found</span>';
        return;
    }

    appState.path.forEach((nodeId, idx) => {
        const isStart = idx === 0;
        const isEnd = idx === appState.path.length - 1;

        let bgColor = 'bg-slate-700 text-white';
        if (isStart) bgColor = 'bg-blue-600 text-white';
        if (isEnd) bgColor = 'bg-red-600 text-white';

        // Node Badge
        const span = document.createElement('span');
        span.className = `text-xs px-2 py-1 rounded font-bold shadow-sm ${bgColor}`;
        span.innerText = nodeId;
        uiFlow.appendChild(span);

        // Arrow
        if (!isEnd) {
            const arrow = document.createElement('span');
            arrow.className = 'text-slate-500 text-xs font-bold';
            arrow.innerText = '→';
            uiFlow.appendChild(arrow);
        }
    });
}

function renderMap() {
    // 1. Render Edges (SVG)
    layerEdges.innerHTML = '';
    initialEdges.forEach(edge => {
        const nU = initialNodes.find(n => n.id === edge.u);
        const nV = initialNodes.find(n => n.id === edge.v);

        const tMult = appState.traffic[`${edge.u}-${edge.v}`] || appState.traffic[`${edge.v}-${edge.u}`] || 1;
        const isCongested = tMult > 1;

        const idxU = appState.path.indexOf(edge.u);
        const idxV = appState.path.indexOf(edge.v);
        const isInPath = idxU !== -1 && idxV !== -1 && Math.abs(idxU - idxV) === 1;

        // Line Element
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', `${nU.x}%`);
        line.setAttribute('y1', `${nU.y}%`);
        line.setAttribute('x2', `${nV.x}%`);
        line.setAttribute('y2', `${nV.y}%`);
        line.setAttribute('class', 'edge-line');

        if (isInPath) {
            line.setAttribute('stroke', '#3b82f6'); // Blue path
            line.setAttribute('stroke-width', '6');
            line.setAttribute('stroke-opacity', '1');
        } else if (isCongested) {
            line.setAttribute('stroke', '#ef4444'); // Red traffic
            line.setAttribute('stroke-width', '4');
            line.setAttribute('stroke-opacity', '0.8');
        } else {
            line.setAttribute('stroke', '#334155'); // Default slate
            line.setAttribute('stroke-width', '2');
            line.setAttribute('stroke-opacity', '0.6');
        }
        layerEdges.appendChild(line);

        // Weight Label Background
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', `${(nU.x + nV.x) / 2}%`);
        circle.setAttribute('cy', `${(nU.y + nV.y) / 2}%`);
        circle.setAttribute('r', '12');
        circle.setAttribute('fill', '#1e293b');
        circle.setAttribute('stroke', isCongested ? '#ef4444' : '#475569');
        layerEdges.appendChild(circle);

        // Weight Text
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', `${(nU.x + nV.x) / 2}%`);
        text.setAttribute('y', `${(nU.y + nV.y) / 2}%`);
        text.setAttribute('fill', isCongested ? '#fca5a5' : '#cbd5e1');
        text.setAttribute('font-size', '10');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'central');
        text.setAttribute('font-weight', 'bold');
        text.textContent = isCongested ? (edge.distance * tMult).toFixed(0) : edge.distance;
        layerEdges.appendChild(text);
    });

    // 2. Render Nodes (HTML)
    layerNodes.innerHTML = '';
    initialNodes.forEach(node => {
        const isInPath = appState.path.includes(node.id);
        const isStart = node.id === appState.startNode;
        const isEnd = node.id === appState.endNode;

        let bgClass = 'bg-slate-700 border-slate-500';
        if (node.type === 'hospital') bgClass = 'bg-blue-900 border-blue-500';
        if (node.type === 'emergency') bgClass = 'bg-red-900 border-red-500';

        if (isInPath && !isStart && !isEnd) bgClass = 'bg-blue-600 border-blue-300';
        if (isStart) bgClass = 'bg-blue-500 border-white shadow-[0_0_15px_rgba(59,130,246,0.6)]';
        if (isEnd) bgClass = 'bg-red-500 border-white shadow-[0_0_15px_rgba(239,68,68,0.6)]';

        const nodeWrapper = document.createElement('div');
        nodeWrapper.className = `absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group node-marker`;
        nodeWrapper.style.left = `${node.x}%`;
        nodeWrapper.style.top = `${node.y}%`;
        nodeWrapper.style.pointerEvents = 'auto'; // Allow hover

        // Icon circle
        const circle = document.createElement('div');
        circle.className = `w-10 h-10 rounded-full flex items-center justify-center border-2 text-lg z-10 ${bgClass}`;
        circle.innerText = node.icon;

        // Tooltip
        const label = document.createElement('div');
        label.className = `bg-slate-800 text-white text-xs px-2 py-1 rounded border border-slate-600 whitespace-nowrap opacity-0 group-hover:opacity-100 z-20 transition-opacity absolute top-12 shadow-lg`;
        label.innerHTML = `<span class="font-bold text-blue-300">${node.id}</span>: ${node.label}`;

        nodeWrapper.appendChild(circle);
        nodeWrapper.appendChild(label);
        layerNodes.appendChild(nodeWrapper);
    });
}

// Start App
window.addEventListener('DOMContentLoaded', initApp);