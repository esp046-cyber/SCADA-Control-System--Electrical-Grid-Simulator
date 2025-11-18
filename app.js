// SCADA Control System - Main Application Logic
class SCADASystem {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.data = {
            totalPower: 2847.3,
            systemFrequency: 60.00,
            gridVoltage: 345.0,
            loadFactor: 87.4,
            generationUnits: [
                { id: 'gen1', output: 450.2, temp: 185.3, status: 'normal' },
                { id: 'gen2', output: 380.7, temp: 192.1, status: 'normal' }
            ],
            transmissionLines: [
                { id: 'lineA', current: 1245, load: 92.1, status: 'warning' },
                { id: 'lineB', current: 980, load: 78.4, status: 'normal' }
            ]
        };
        this.alarms = [];
        this.historicalData = [];
        this.isInitialized = false;
        this.animationId = null;
        
        // DON'T auto-initialize - let DOMContentLoaded handle it
    }

    async init() {
        try {
            console.log('Starting SCADA initialization...');
            
            // Initialize Lucide icons
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
                console.log('Icons initialized');
            } else {
                console.warn('Lucide icons not loaded');
            }

            // Initialize 3D scene
            try {
                this.init3DScene();
                console.log('3D scene initialized');
            } catch (error) {
                console.warn('3D scene initialization failed:', error);
                // Continue without 3D
                const canvasContainer = document.getElementById('3d-canvas-container');
                if (canvasContainer) {
                    canvasContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #A1A1AA;">3D View Unavailable - WebGL not supported</div>';
                }
            }
            
            // Initialize GIS map
            try {
                this.initGISMap();
                console.log('GIS map initialized');
            } catch (error) {
                console.warn('GIS map initialization failed:', error);
                const mapContainer = document.getElementById('gis-map');
                if (mapContainer) {
                    mapContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #A1A1AA;">Map Unavailable</div>';
                }
            }
            
            // Initialize historical chart
            try {
                this.initHistoricalChart();
                console.log('Historical chart initialized');
            } catch (error) {
                console.warn('Chart initialization failed:', error);
                const chartContainer = document.querySelector('.chart-container');
                if (chartContainer) {
                    chartContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #A1A1AA;">Chart Unavailable</div>';
                }
            }
            
            // Start data simulation
            this.startDataSimulation();
            console.log('Data simulation started');
            
            // Start real-time updates
            this.startRealTimeUpdates();
            console.log('Real-time updates started');
            
            // Generate initial alarms
            this.generateInitialAlarms();
            console.log('Initial alarms generated');
            
            // Setup event listeners
            this.setupEventListeners();
            console.log('Event listeners setup');
            
            // Hide loading overlay after all initializations
            setTimeout(() => {
                const loadingOverlay = document.getElementById('loading-overlay');
                if (loadingOverlay) {
                    loadingOverlay.style.display = 'none';
                    console.log('Loading overlay hidden');
                } else {
                    console.warn('Loading overlay element not found');
                }
                this.isInitialized = true;
                console.log('SCADA system initialized successfully');
            }, 1000); // Reduced to 1 second for faster loading

        } catch (error) {
            console.error('SCADA initialization failed:', error);
            // Always hide loading overlay even on error
            setTimeout(() => {
                const loadingOverlay = document.getElementById('loading-overlay');
                if (loadingOverlay) {
                    loadingOverlay.style.display = 'none';
                }
                this.isInitialized = true;
            }, 1000);
        }
    }

    init3DScene() {
        // Check if Three.js is available
        if (typeof THREE === 'undefined') {
            throw new Error('Three.js not loaded');
        }
        
        const container = document.getElementById('3d-canvas-container');
        if (!container) {
            throw new Error('3D canvas container not found');
        }
        
        const width = container.clientWidth;
        const height = container.clientHeight;

        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0A0A0A);

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(10, 10, 10);
        this.camera.lookAt(0, 0, 0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);

        // Add OrbitControls for camera movement
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            console.log('OrbitControls initialized');
        } else {
            console.warn('OrbitControls not available, using basic camera controls');
            // Basic camera controls fallback
            this.setupBasicCameraControls();
        }

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        // Create electrical grid visualization
        this.createElectricalGrid();
        this.createGenerationUnits();
        this.createTransmissionLines();

        // Start render loop
        this.animate();
        
        // Update camera info
        this.updateCameraInfo();
    }

    setupBasicCameraControls() {
        // Basic camera controls without OrbitControls
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        const cameraDistance = 20;
        
        this.camera.position.set(10, 10, 10);
        
        const canvas = this.renderer.domElement;
        
        canvas.addEventListener('mousedown', (event) => {
            isDragging = true;
            previousMousePosition = { x: event.clientX, y: event.clientY };
        });
        
        canvas.addEventListener('mousemove', (event) => {
            if (!isDragging) return;
            
            const deltaMove = {
                x: event.clientX - previousMousePosition.x,
                y: event.clientY - previousMousePosition.y
            };
            
            const deltaRotationQuaternion = new THREE.Quaternion()
                .setFromEuler(new THREE.Euler(
                    deltaMove.y * 0.01,
                    deltaMove.x * 0.01,
                    0,
                    'XYZ'
                ));
            
            this.camera.quaternion.multiplyQuaternions(deltaRotationQuaternion, this.camera.quaternion);
            
            previousMousePosition = { x: event.clientX, y: event.clientY };
        });
        
        canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        canvas.addEventListener('wheel', (event) => {
            event.preventDefault();
            const scale = event.deltaY > 0 ? 1.1 : 0.9;
            this.camera.position.multiplyScalar(scale);
        });
    }
    }

    createElectricalGrid() {
        // Create a base grid
        const gridHelper = new THREE.GridHelper(20, 20, 0x00E5C3, 0x27272A);
        this.scene.add(gridHelper);

        // Create electrical towers/structures
        const towerGeometry = new THREE.CylinderGeometry(0.5, 0.8, 8, 8);
        const towerMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x666666,
            transparent: true,
            opacity: 0.8
        });

        // Create multiple towers
        const towerPositions = [
            { x: -8, z: -8 }, { x: 0, z: -8 }, { x: 8, z: -8 },
            { x: -8, z: 0 }, { x: 8, z: 0 },
            { x: -8, z: 8 }, { x: 0, z: 8 }, { x: 8, z: 8 }
        ];

        towerPositions.forEach(pos => {
            const tower = new THREE.Mesh(towerGeometry, towerMaterial);
            tower.position.set(pos.x, 4, pos.z);
            tower.castShadow = true;
            tower.receiveShadow = true;
            this.scene.add(tower);

            // Add warning light if needed
            if (Math.random() < 0.3) {
                const lightGeometry = new THREE.SphereGeometry(0.3, 16, 16);
                const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xFACC15 });
                const light = new THREE.Mesh(lightGeometry, lightMaterial);
                light.position.set(pos.x, 7, pos.z);
                this.scene.add(light);
            }
        });

        // Create substations
        this.createSubstation(-8, 0);
        this.createSubstation(8, 0);
    }

    createGenerationUnits() {
        // Generation unit 1
        this.createGeneratorUnit(-6, -10, 'Generation Unit 1', 0x22C55E);
        
        // Generation unit 2
        this.createGeneratorUnit(6, -10, 'Generation Unit 2', 0x22C55E);
    }

    createGeneratorUnit(x, z, name, color) {
        // Main generator body
        const geometry = new THREE.CylinderGeometry(2, 2, 4, 16);
        const material = new THREE.MeshLambertMaterial({ color: color });
        const generator = new THREE.Mesh(geometry, material);
        generator.position.set(x, 2, z);
        generator.castShadow = true;
        this.scene.add(generator);

        // Generator casing
        const casingGeometry = new THREE.CylinderGeometry(2.2, 2.2, 0.5, 16);
        const casingMaterial = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const casing = new THREE.Mesh(casingGeometry, casingMaterial);
        casing.position.set(x, 4.25, z);
        this.scene.add(casing);

        // Status indicator light
        const lightGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const lightMaterial = new THREE.MeshBasicMaterial({ color: color });
        const light = new THREE.Mesh(lightGeometry, lightMaterial);
        light.position.set(x, 5, z);
        this.scene.add(light);

        // Power output visualization
        this.createPowerFlow(x, z, name);
    }

    createPowerFlow(x, z, name) {
        // Create animated power flow lines
        const points = [];
        const startX = x;
        const startZ = z;
        const endX = 0;
        const endZ = 0;

        for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            const px = startX + (endX - startX) * t;
            const pz = startZ + (endZ - startZ) * t;
            const py = 2 + Math.sin(t * Math.PI * 4) * 0.5;
            points.push(new THREE.Vector3(px, py, pz));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ 
            color: 0x00E5C3, 
            transparent: true, 
            opacity: 0.7 
        });
        const line = new THREE.Line(geometry, material);
        this.scene.add(line);
    }

    createTransmissionLines() {
        // High voltage transmission lines
        const linePositions = [
            { start: [-8, 6, -8], end: [8, 6, -8] },  // Top horizontal
            { start: [-8, 6, 8], end: [8, 6, 8] },    // Bottom horizontal
            { start: [-8, 6, -8], end: [-8, 6, 8] },  // Left vertical
            { start: [8, 6, -8], end: [8, 6, 8] }     // Right vertical
        ];

        linePositions.forEach((line, index) => {
            this.createTransmissionLine(
                new THREE.Vector3(...line.start), 
                new THREE.Vector3(...line.end),
                index
            );
        });
    }

    createTransmissionLine(start, end, index) {
        // Create transmission line with animated current flow
        const points = [];
        const segments = 50;
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const x = start.x + (end.x - start.x) * t;
            const y = start.y + (end.y - start.y) * t;
            const z = start.z + (end.z - start.z) * t;
            
            // Add sag to the line
            const sag = Math.sin(t * Math.PI) * 2;
            points.push(new THREE.Vector3(x, y - sag, z));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ 
            color: 0x00E5C3, 
            transparent: true, 
            opacity: 0.8 
        });
        const line = new THREE.Line(geometry, material);
        this.scene.add(line);

        // Add electrical flow animation
        this.addElectricalFlow(line, index);
    }

    addElectricalFlow(line, index) {
        // Create animated electrical flow along transmission lines
        const flowGeometry = new THREE.BufferGeometry();
        const flowMaterial = new THREE.LineBasicMaterial({ 
            color: 0xFACC15, 
            transparent: true, 
            opacity: 0.9 
        });
        
        // Store reference for animation
        if (!this.electricalFlows) this.electricalFlows = [];
        this.electricalFlows.push({
            line: line,
            material: flowMaterial,
            offset: Math.random() * Math.PI * 2,
            speed: 0.02 + Math.random() * 0.01
        });
    }

    createSubstation(x, z) {
        // Create substation building
        const buildingGeometry = new THREE.BoxGeometry(4, 3, 4);
        const buildingMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x666666,
            transparent: true,
            opacity: 0.8
        });
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        building.position.set(x, 1.5, z);
        building.castShadow = true;
        this.scene.add(building);

        // Add transformers
        for (let i = 0; i < 3; i++) {
            const transformerGeometry = new THREE.CylinderGeometry(0.8, 0.8, 2, 8);
            const transformerMaterial = new THREE.MeshLambertMaterial({ color: 0x888888 });
            const transformer = new THREE.Mesh(transformerGeometry, transformerMaterial);
            transformer.position.set(x + (i - 1) * 2.5, 1, z + 3);
            this.scene.add(transformer);
        }
    }

    initGISMap() {
        const mapContainer = document.getElementById('gis-map');
        
        // Create a simple GIS-like visualization
        const canvas = document.createElement('canvas');
        canvas.width = mapContainer.clientWidth;
        canvas.height = mapContainer.clientHeight;
        const ctx = canvas.getContext('2d');
        
        mapContainer.appendChild(canvas);
        this.gisCanvas = canvas;
        this.gisCtx = ctx;
        
        // Draw initial map
        this.drawGISMap();
        
        // Start map animation
        this.startMapAnimation();
    }

    drawGISMap() {
        const ctx = this.gisCtx;
        const width = this.gisCanvas.width;
        const height = this.gisCanvas.height;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Draw grid
        ctx.strokeStyle = '#27272A';
        ctx.lineWidth = 1;
        const gridSize = 40;
        
        for (let x = 0; x <= width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }
        
        for (let y = 0; y <= height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        
        // Draw power plants
        this.drawPowerPlant(150, 100, 'Gen 1', '#22C55E');
        this.drawPowerPlant(350, 80, 'Gen 2', '#22C55E');
        
        // Draw transmission lines
        this.drawTransmissionLine(150, 100, 350, 80, '#00E5C3');
        this.drawTransmissionLine(150, 100, 250, 200, '#FACC15'); // Warning line
        
        // Draw substations
        this.drawSubstation(250, 200, '#00E5C3');
        this.drawSubstation(450, 150, '#FACC15'); // Warning substation
        
        // Draw loads/consumer areas
        this.drawLoadArea(500, 100, 'Industrial');
        this.drawLoadArea(450, 220, 'Residential');
    }

    drawPowerPlant(x, y, name, color) {
        const ctx = this.gisCtx;
        
        // Power plant building
        ctx.fillStyle = color;
        ctx.fillRect(x - 20, y - 15, 40, 30);
        
        // Smoke stacks
        ctx.fillStyle = '#666666';
        ctx.fillRect(x - 15, y - 35, 8, 20);
        ctx.fillRect(x - 3, y - 40, 8, 25);
        ctx.fillRect(x + 9, y - 32, 8, 17);
        
        // Label
        ctx.fillStyle = '#E4E4E7';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(name, x, y + 25);
    }

    drawSubstation(x, y, color) {
        const ctx = this.gisCtx;
        
        // Substation symbol
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 15, y - 15, 30, 30);
        
        // Transformers inside
        ctx.fillStyle = color;
        ctx.fillRect(x - 8, y - 8, 6, 6);
        ctx.fillRect(x + 2, y - 8, 6, 6);
        ctx.fillRect(x - 8, y + 2, 6, 6);
        ctx.fillRect(x + 2, y + 2, 6, 6);
        
        // Label
        ctx.fillStyle = '#E4E4E7';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Substation', x, y + 25);
    }

    drawLoadArea(x, y, type) {
        const ctx = this.gisCtx;
        
        // Load representation
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // Load indicator
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 14px Fira Code';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', x, y + 5);
        
        // Label
        ctx.fillStyle = '#E4E4E7';
        ctx.font = '12px Inter';
        ctx.fillText(type, x, y + 35);
    }

    drawTransmissionLine(x1, y1, x2, y2, color) {
        const ctx = this.gisCtx;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    initHistoricalChart() {
        // Check if Chart.js is available
        if (typeof Chart === 'undefined') {
            throw new Error('Chart.js not loaded');
        }
        
        const canvas = document.getElementById('historical-chart');
        if (!canvas) {
            throw new Error('Historical chart canvas not found');
        }
        
        const ctx = canvas.getContext('2d');
        
        // Generate initial historical data
        this.generateHistoricalData();
        
        this.historicalChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.historicalData.map(d => d.time),
                datasets: [
                    {
                        label: 'Total Power (MW)',
                        data: this.historicalData.map(d => d.totalPower),
                        borderColor: '#00E5C3',
                        backgroundColor: 'rgba(0, 229, 195, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'System Frequency (Hz)',
                        data: this.historicalData.map(d => d.frequency),
                        borderColor: '#FACC15',
                        backgroundColor: 'rgba(250, 204, 21, 0.1)',
                        tension: 0.4,
                        fill: true,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#E4E4E7'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#A1A1AA'
                        },
                        grid: {
                            color: '#27272A'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        ticks: {
                            color: '#A1A1AA'
                        },
                        grid: {
                            color: '#27272A'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        ticks: {
                            color: '#FACC15'
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });
    }

    generateHistoricalData() {
        const now = new Date();
        this.historicalData = [];
        
        for (let i = 23; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 60 * 60 * 1000);
            this.historicalData.push({
                time: time.toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: false 
                }),
                totalPower: 2800 + Math.random() * 100 - 50,
                frequency: 60 + (Math.random() - 0.5) * 0.2
            });
        }
    }

    startDataSimulation() {
        setInterval(() => {
            if (!this.isInitialized) return;
            
            // Simulate real-time data changes
            this.data.totalPower += (Math.random() - 0.5) * 10;
            this.data.systemFrequency += (Math.random() - 0.5) * 0.01;
            this.data.gridVoltage += (Math.random() - 0.5) * 2;
            this.data.loadFactor += (Math.random() - 0.5) * 1;
            
            // Update generation units
            this.data.generationUnits.forEach(unit => {
                unit.output += (Math.random() - 0.5) * 5;
                unit.temp += (Math.random() - 0.5) * 2;
            });
            
            // Update transmission lines
            this.data.transmissionLines.forEach(line => {
                line.current += (Math.random() - 0.5) * 50;
                line.load += (Math.random() - 0.5) * 2;
            });
            
            this.updateDisplay();
            this.checkAlarms();
        }, 2000);
    }

    startRealTimeUpdates() {
        // Update time display
        setInterval(() => {
            const now = new Date();
            document.getElementById('current-time').textContent = now.toLocaleTimeString();
        }, 1000);
        
        // Update historical data
        setInterval(() => {
            if (this.isInitialized && this.historicalChart) {
                this.updateHistoricalData();
            }
        }, 60000); // Update every minute
    }

    updateDisplay() {
        // Update system status values
        document.getElementById('total-power').textContent = this.data.totalPower.toFixed(1);
        document.getElementById('system-frequency').textContent = this.data.systemFrequency.toFixed(2);
        document.getElementById('grid-voltage').textContent = this.data.gridVoltage.toFixed(1);
        document.getElementById('load-factor').textContent = this.data.loadFactor.toFixed(1);
        
        // Update generation unit data
        document.getElementById('gen1-output').textContent = this.data.generationUnits[0].output.toFixed(1);
        document.getElementById('gen1-temp').textContent = this.data.generationUnits[0].temp.toFixed(1);
        document.getElementById('gen2-output').textContent = this.data.generationUnits[1].output.toFixed(1);
        document.getElementById('gen2-temp').textContent = this.data.generationUnits[1].temp.toFixed(1);
        
        // Update transmission line data
        document.getElementById('linea-current').textContent = Math.round(this.data.transmissionLines[0].current);
        document.getElementById('linea-load').textContent = this.data.transmissionLines[0].load.toFixed(1);
    }

    checkAlarms() {
        // Check for alarm conditions
        const newAlarms = [];
        
        // Generation unit temperature alarms
        this.data.generationUnits.forEach((unit, index) => {
            if (unit.temp > 200) {
                newAlarms.push({
                    id: `GEN${index + 1}_TEMP`,
                    time: new Date(),
                    severity: 'warning',
                    description: `Generator ${index + 1} temperature high: ${unit.temp.toFixed(1)}°C`
                });
            }
        });
        
        // Transmission line load alarms
        this.data.transmissionLines.forEach((line, index) => {
            if (line.load > 95) {
                newAlarms.push({
                    id: `LINE${index === 0 ? 'A' : 'B'}_OVERLOAD`,
                    time: new Date(),
                    severity: 'fault',
                    description: `Transmission line ${index === 0 ? 'A' : 'B'} overloaded: ${line.load.toFixed(1)}%`
                });
            }
        });
        
        // System frequency alarms
        if (Math.abs(this.data.systemFrequency - 60) > 0.5) {
            newAlarms.push({
                id: 'FREQ_DEVIATION',
                time: new Date(),
                severity: 'warning',
                description: `System frequency deviation: ${this.data.systemFrequency.toFixed(2)} Hz`
            });
        }
        
        // Add new alarms
        newAlarms.forEach(alarm => {
            if (!this.alarms.find(a => a.id === alarm.id)) {
                this.alarms.unshift(alarm);
                if (this.alarms.length > 20) {
                    this.alarms = this.alarms.slice(0, 20); // Keep only latest 20
                }
            }
        });
        
        this.updateAlarmDisplay();
    }

    updateAlarmDisplay() {
        const alarmList = document.getElementById('alarm-list');
        alarmList.innerHTML = '';
        
        this.alarms.slice(0, 10).forEach(alarm => { // Show only first 10 alarms
            const alarmElement = document.createElement('div');
            alarmElement.className = `alarm-item ${alarm.severity}`;
            alarmElement.onclick = () => this.showAlarmDetails(alarm);
            
            alarmElement.innerHTML = `
                <span class="status-indicator status-${alarm.severity}"></span>
                <div class="alarm-description">${alarm.description}</div>
                <span class="alarm-time">${alarm.time.toLocaleTimeString()}</span>
                <span class="alarm-id">${alarm.id}</span>
            `;
            
            alarmList.appendChild(alarmElement);
        });
        
        // Update alarm counts
        const faultCount = this.alarms.filter(a => a.severity === 'fault').length;
        const warningCount = this.alarms.filter(a => a.severity === 'warning').length;
        
        document.querySelector('.fault-count').textContent = faultCount;
        document.querySelector('.warning-count').textContent = warningCount;
    }

    generateInitialAlarms() {
        const initialAlarms = [
            {
                id: 'TRANS_LOAD',
                time: new Date(Date.now() - 300000), // 5 minutes ago
                severity: 'warning',
                description: 'Transmission line A loading above normal threshold'
            },
            {
                id: 'GEN_MAINT',
                time: new Date(Date.now() - 600000), // 10 minutes ago
                severity: 'normal',
                description: 'Generator 1 maintenance scheduled for next week'
            }
        ];
        
        this.alarms = initialAlarms;
        this.updateAlarmDisplay();
    }

    updateHistoricalData() {
        if (!this.historicalChart) return;
        
        // Add new data point
        const newDataPoint = {
            time: new Date().toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false 
            }),
            totalPower: this.data.totalPower,
            frequency: this.data.systemFrequency
        };
        
        // Keep only last 24 hours
        if (this.historicalData.length >= 24) {
            this.historicalData.shift();
        }
        this.historicalData.push(newDataPoint);
        
        // Update chart
        this.historicalChart.data.labels = this.historicalData.map(d => d.time);
        this.historicalChart.data.datasets[0].data = this.historicalData.map(d => d.totalPower);
        this.historicalChart.data.datasets[1].data = this.historicalData.map(d => d.frequency);
        this.historicalChart.update('none');
    }

    showAlarmDetails(alarm) {
        const modal = document.getElementById('alarm-modal');
        const modalBody = document.getElementById('modal-body');
        
        modalBody.innerHTML = `
            <div class="alarm-detail">
                <h4>Alarm ID: ${alarm.id}</h4>
                <p><strong>Severity:</strong> <span class="text-${alarm.severity}">${alarm.severity.toUpperCase()}</span></p>
                <p><strong>Time:</strong> ${alarm.time.toLocaleString()}</p>
                <p><strong>Description:</strong> ${alarm.description}</p>
                <p><strong>Recommended Actions:</strong></p>
                <ul>
                    ${alarm.severity === 'fault' ? 
                        '<li>Immediate system assessment required</li><li>Consider load shedding procedures</li>' :
                        '<li>Monitor system parameters closely</li><li>Schedule maintenance if condition persists</li>'
                    }
                </ul>
            </div>
        `;
        
        modal.classList.remove('hidden');
    }

    setupEventListeners() {
        // Window resize handler
        window.addEventListener('resize', () => {
            this.handleResize();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 'r':
                        e.preventDefault();
                        this.resetSystem();
                        break;
                    case 's':
                        e.preventDefault();
                        this.saveConfiguration();
                        break;
                }
            }
        });
    }

    handleResize() {
        if (this.camera && this.renderer) {
            const container = document.getElementById('3d-canvas-container');
            const width = container.clientWidth;
            const height = container.clientHeight;
            
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        }
        
        // Resize GIS map
        if (this.gisCanvas) {
            const mapContainer = document.getElementById('gis-map');
            this.gisCanvas.width = mapContainer.clientWidth;
            this.gisCanvas.height = mapContainer.clientHeight;
            this.drawGISMap();
        }
    }

    startMapAnimation() {
        setInterval(() => {
            this.drawGISMap();
        }, 5000); // Redraw every 5 seconds
    }

    animate() {
        if (!this.isInitialized) return;
        
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Update controls
        if (this.controls && typeof this.controls.update === 'function') {
            this.controls.update();
        }
        
        // Animate electrical flows
        if (this.electricalFlows) {
            this.electricalFlows.forEach(flow => {
                flow.offset += flow.speed;
                const positions = flow.line.geometry.attributes.position.array;
                
                for (let i = 0; i < positions.length; i += 3) {
                    const originalY = positions[i + 1];
                    positions[i + 1] = originalY + Math.sin(flow.offset + i * 0.1) * 0.05;
                }
                
                flow.line.geometry.attributes.position.needsUpdate = true;
            });
        }
        
        // Update camera info
        this.updateCameraInfo();
        
        // Render scene
        this.renderer.render(this.scene, this.camera);
    }

    updateCameraInfo() {
        if (this.camera) {
            const pos = this.camera.position;
            document.getElementById('camera-coords').textContent = 
                `X: ${pos.x.toFixed(1)}, Y: ${pos.y.toFixed(1)}, Z: ${pos.z.toFixed(1)}`;
        }
    }

    // Control Functions
    increaseOutput() {
        this.data.generationUnits.forEach(unit => {
            unit.output += Math.random() * 10 + 5;
        });
        this.updateDisplay();
        this.addLogEntry('Output increased across all generation units');
    }

    decreaseOutput() {
        this.data.generationUnits.forEach(unit => {
            unit.output -= Math.random() * 10 + 5;
            unit.output = Math.max(unit.output, 0);
        });
        this.updateDisplay();
        this.addLogEntry('Output decreased across all generation units');
    }

    emergencyShutdown() {
        this.data.generationUnits.forEach(unit => {
            unit.output = 0;
        });
        this.data.systemFrequency = 0;
        this.updateDisplay();
        this.addLogEntry('EMERGENCY SHUTDOWN ACTIVATED', 'fault');
        
        // Add critical alarm
        this.alarms.unshift({
            id: 'EMERGENCY_SHUTDOWN',
            time: new Date(),
            severity: 'fault',
            description: 'Emergency shutdown activated - All generation units offline'
        });
        this.updateAlarmDisplay();
    }

    toggleLine(lineId) {
        const line = this.data.transmissionLines.find(l => l.id.toLowerCase() === `line${lineId.toLowerCase()}`);
        if (line) {
            line.status = line.status === 'normal' ? 'warning' : 'normal';
            this.addLogEntry(`Transmission line ${lineId} toggled - Status: ${line.status}`);
        }
    }

    syncGrid() {
        this.data.systemFrequency = 60.00;
        this.addLogEntry('Grid synchronization completed');
    }

    startMaintenance() {
        this.addLogEntry('System entered maintenance mode');
        // Reduce all outputs by 50%
        this.data.generationUnits.forEach(unit => {
            unit.output *= 0.5;
        });
        this.updateDisplay();
    }

    resetAlarms() {
        this.alarms = [];
        this.updateAlarmDisplay();
        this.addLogEntry('All alarms reset');
    }

    calibrateSensors() {
        this.addLogEntry('Sensor calibration initiated');
        setTimeout(() => {
            this.addLogEntry('Sensor calibration completed successfully');
        }, 3000);
    }

    resetCamera() {
        this.camera.position.set(10, 10, 10);
        this.camera.lookAt(0, 0, 0);
        if (this.controls && typeof this.controls.reset === 'function') {
            this.controls.reset();
        }
    }

    toggleWireframe() {
        this.scene.traverse((object) => {
            if (object.material) {
                object.material.wireframe = !object.material.wireframe;
            }
        });
    }

    zoomIn() {
        if (this.controls && typeof this.controls.dollyIn === 'function') {
            this.controls.dollyIn(1.2);
        } else {
            // Manual zoom for basic controls
            this.camera.position.multiplyScalar(0.8);
        }
    }

    zoomOut() {
        if (this.controls && typeof this.controls.dollyOut === 'function') {
            this.controls.dollyOut(1.2);
        } else {
            // Manual zoom for basic controls
            this.camera.position.multiplyScalar(1.2);
        }
    }

    updateChart() {
        const timeRange = document.getElementById('time-range').value;
        // In a real implementation, this would filter historical data based on time range
        this.addLogEntry(`Historical chart updated for ${timeRange}`);
    }

    closeModal() {
        document.getElementById('alarm-modal').classList.add('hidden');
    }

    resetSystem() {
        this.data = {
            totalPower: 2847.3,
            systemFrequency: 60.00,
            gridVoltage: 345.0,
            loadFactor: 87.4,
            generationUnits: [
                { id: 'gen1', output: 450.2, temp: 185.3, status: 'normal' },
                { id: 'gen2', output: 380.7, temp: 192.1, status: 'normal' }
            ],
            transmissionLines: [
                { id: 'lineA', current: 1245, load: 92.1, status: 'warning' },
                { id: 'lineB', current: 980, load: 78.4, status: 'normal' }
            ]
        };
        this.alarms = [];
        this.updateDisplay();
        this.updateAlarmDisplay();
        this.addLogEntry('System reset to default values');
    }

    saveConfiguration() {
        const config = {
            timestamp: new Date().toISOString(),
            data: this.data,
            alarms: this.alarms
        };
        
        // In a real implementation, this would save to a backend
        localStorage.setItem('scada_config', JSON.stringify(config));
        this.addLogEntry('Configuration saved successfully');
    }

    addLogEntry(message, severity = 'normal') {
        console.log(`[${severity.toUpperCase()}] ${new Date().toLocaleTimeString()}: ${message}`);
        // In a real implementation, this would update a log display
    }
}

// Global functions for button onclick events
function resetCamera() {
    if (window.scada) window.scada.resetCamera();
}

function toggleWireframe() {
    if (window.scada) window.scada.toggleWireframe();
}

function zoomIn() {
    if (window.scada) window.scada.zoomIn();
}

function zoomOut() {
    if (window.scada) window.scada.zoomOut();
}

function increaseOutput() {
    if (window.scada) window.scada.increaseOutput();
}

function decreaseOutput() {
    if (window.scada) window.scada.decreaseOutput();
}

function emergencyShutdown() {
    if (window.scada) window.scada.emergencyShutdown();
}

function toggleLine(lineId) {
    if (window.scada) window.scada.toggleLine(lineId);
}

function syncGrid() {
    if (window.scada) window.scada.syncGrid();
}

function startMaintenance() {
    if (window.scada) window.scada.startMaintenance();
}

function resetAlarms() {
    if (window.scada) window.scada.resetAlarms();
}

function calibrateSensors() {
    if (window.scada) window.scada.calibrateSensors();
}

function updateChart() {
    if (window.scada) window.scada.updateChart();
}

function closeModal() {
    if (window.scada) window.scada.closeModal();
}

// Initialize the SCADA system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded - Starting aggressive initialization');
    
    // AGGRESSIVE FALLBACK: Hide overlay after 1.5 seconds regardless
    setTimeout(() => {
        console.log('AGGRESSIVE FALLBACK: Hiding loading overlay');
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
        if (!window.scada) {
            console.log('Starting simple SCADA as fallback...');
            window.scada = new SimpleSCADA();
        }
    }, 1500); // Much shorter timeout
    
    // Primary initialization after scripts load
    setTimeout(() => {
        console.log('Primary SCADA initialization...');
        try {
            if (!window.scada) {
                window.scada = new SCADASystem();
                window.scada.init();
            }
        } catch (error) {
            console.error('SCADA initialization failed:', error);
            if (!window.scada) {
                console.log('Fallback to simple SCADA...');
                window.scada = new SimpleSCADA();
            }
        }
    }, 300); // Shorter delay
});

// Manual initialization fallback
if (document.readyState === 'complete') {
    setTimeout(() => {
        if (!window.scada) {
            console.log('Manual SCADA initialization...');
            try {
                window.scada = new SCADASystem();
            } catch (error) {
                console.error('SCADA failed, using simple version:', error);
                window.scada = new SimpleSCADA();
            }
        }
    }, 1000);
}