// Simple fallback SCADA initialization
class SimpleSCADA {
    constructor() {
        console.log('Simple SCADA initialized');
        // ULTRA-AGGRESSIVE: Hide overlay immediately
        this.forceHideOverlay();
        this.initialize();
    }
    
    forceHideOverlay() {
        // Multiple ways to ensure overlay is hidden
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            overlay.remove();
            console.log('Loading overlay forcefully removed');
        }
        
        // Also try by class
        const overlays = document.querySelectorAll('.loading-overlay');
        overlays.forEach(el => {
            el.style.display = 'none';
            el.remove();
        });
    }
    
    initialize() {
        try {
            console.log('Starting simple initialization...');
            
            // Initialize basic functionality
            this.startBasicData();
            this.initializeUI();
            this.initializeAllFeatures();
            
            console.log('Simple SCADA initialized successfully');
        } catch (error) {
            console.error('Simple SCADA failed:', error);
        }
    }
    
    // Initialize all features that might not be working
    initializeAllFeatures() {
        // Initialize 3D scene
        this.init3DScene();
        
        // Initialize alarms
        this.generateInitialAlarms();
        this.updateAlarmDisplay();
        
        // Initialize chart
        this.initHistoricalChart();
        
        // Initialize GIS map
        this.initGISMap();
    }
    
    init3DScene() {
        try {
            const container = document.getElementById('3d-canvas-container');
            if (!container) {
                console.warn('3D container not found');
                return;
            }
            
            if (typeof THREE === 'undefined') {
                container.innerHTML = '<div style="padding: 20px; text-align: center; color: #A1A1AA;">3D View Unavailable - Three.js not loaded</div>';
                return;
            }
            
            const width = container.clientWidth || 400;
            const height = container.clientHeight || 300;
            
            // Scene
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x0A0A0A);
            
            // Camera
            this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
            this.camera.position.set(10, 10, 10);
            this.camera.lookAt(0, 0, 0);
            
            // Renderer
            this.renderer = new THREE.WebGLRenderer({ antialias: true });
            this.renderer.setSize(width, height);
            this.renderer.shadowMap.enabled = true;
            container.appendChild(this.renderer.domElement);
            
            // Add lighting
            const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
            this.scene.add(ambientLight);
            
            const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
            directionalLight.position.set(10, 10, 5);
            this.scene.add(directionalLight);
            
            // Create electrical grid elements
            this.createElectricalGrid();
            
            // Add controls if available
            if (typeof THREE.OrbitControls !== 'undefined') {
                this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            }
            
            // Start animation
            this.animate3D();
            
            console.log('3D scene initialized successfully');
        } catch (error) {
            console.error('3D scene initialization failed:', error);
            const container = document.getElementById('3d-canvas-container');
            if (container) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; color: #EF4444;">3D View Error: ' + error.message + '</div>';
            }
        }
    }
    
    createElectricalGrid() {
        if (!this.scene) return;
        
        // Create generator units
        for (let i = 0; i < 3; i++) {
            const geometry = new THREE.CylinderGeometry(2, 2, 6, 16);
            const material = new THREE.MeshLambertMaterial({ color: 0x00E5C3 });
            const generator = new THREE.Mesh(geometry, material);
            generator.position.set(-8 + i * 8, 3, -5);
            this.scene.add(generator);
            
            // Add status indicator
            const indicatorGeometry = new THREE.SphereGeometry(0.5, 8, 8);
            const indicatorMaterial = new THREE.MeshLambertMaterial({ color: 0x10B981 });
            const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
            indicator.position.set(-8 + i * 8, 6, -5);
            this.scene.add(indicator);
        }
        
        // Create transmission towers
        for (let i = 0; i < 4; i++) {
            const geometry = new THREE.BoxGeometry(1, 8, 1);
            const material = new THREE.MeshLambertMaterial({ color: 0x6B7280 });
            const tower = new THREE.Mesh(geometry, material);
            tower.position.set(-6 + i * 4, 4, 0);
            this.scene.add(tower);
        }
        
        // Create substation
        const substationGeometry = new THREE.BoxGeometry(4, 2, 4);
        const substationMaterial = new THREE.MeshLambertMaterial({ color: 0xF59E0B });
        const substation = new THREE.Mesh(substationGeometry, substationMaterial);
        substation.position.set(0, 1, 5);
        this.scene.add(substation);
    }
    
    animate3D() {
        if (!this.scene || !this.camera || !this.renderer) return;
        
        const animate = () => {
            requestAnimationFrame(animate);
            
            // Rotate generators slowly
            this.scene.children.forEach((child, index) => {
                if (child.geometry && child.geometry.type === 'CylinderGeometry') {
                    child.rotation.y += 0.01;
                }
            });
            
            if (this.controls) {
                this.controls.update();
            }
            
            this.renderer.render(this.scene, this.camera);
        };
        
        animate();
    }
    
    initGISMap() {
        try {
            const mapContainer = document.getElementById('gis-map');
            if (!mapContainer) {
                console.warn('GIS map container not found');
                return;
            }
            
            const canvas = document.createElement('canvas');
            canvas.width = mapContainer.clientWidth || 300;
            canvas.height = mapContainer.clientHeight || 200;
            const ctx = canvas.getContext('2d');
            
            // Draw simple grid
            ctx.strokeStyle = '#27272A';
            ctx.lineWidth = 1;
            for (let x = 0; x <= canvas.width; x += 20) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.height);
                ctx.stroke();
            }
            for (let y = 0; y <= canvas.height; y += 20) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
                ctx.stroke();
            }
            
            // Draw power plants
            ctx.fillStyle = '#00E5C3';
            ctx.fillRect(50, 50, 10, 10);
            ctx.fillRect(150, 30, 10, 10);
            
            // Draw transmission lines
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(55, 55);
            ctx.lineTo(155, 35);
            ctx.stroke();
            
            mapContainer.appendChild(canvas);
            console.log('GIS map initialized successfully');
        } catch (error) {
            console.error('GIS map initialization failed:', error);
            const mapContainer = document.getElementById('gis-map');
            if (mapContainer) {
                mapContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #EF4444;">Map Error: ' + error.message + '</div>';
            }
        }
    }
    
    initHistoricalChart() {
        try {
            const canvas = document.getElementById('historical-chart');
            if (!canvas) {
                console.warn('Chart canvas not found');
                return;
            }
            
            if (typeof Chart === 'undefined') {
                const container = canvas.parentElement;
                if (container) {
                    container.innerHTML = '<div style="padding: 20px; text-align: center; color: #A1A1AA;">Chart Unavailable - Chart.js not loaded</div>';
                }
                return;
            }
            
            const ctx = canvas.getContext('2d');
            
            // Generate sample data
            const labels = [];
            const powerData = [];
            const freqData = [];
            
            for (let i = 23; i >= 0; i--) {
                const time = new Date(Date.now() - i * 60 * 60 * 1000);
                labels.push(time.getHours() + ':00');
                powerData.push(2800 + Math.random() * 100);
                freqData.push(60 + (Math.random() - 0.5) * 0.2);
            }
            
            this.historicalChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Total Power (MW)',
                            data: powerData,
                            borderColor: '#00E5C3',
                            backgroundColor: 'rgba(0, 229, 195, 0.1)',
                            tension: 0.4,
                            fill: true,
                            yAxisID: 'y'
                        },
                        {
                            label: 'System Frequency (Hz)',
                            data: freqData,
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
                            ticks: { color: '#E4E4E7' },
                            grid: { color: '#374151' }
                        },
                        y: {
                            type: 'linear',
                            position: 'left',
                            ticks: { color: '#00E5C3' },
                            grid: { color: '#374151' }
                        },
                        y1: {
                            type: 'linear',
                            position: 'right',
                            ticks: { color: '#FACC15' },
                            grid: { drawOnChartArea: false }
                        }
                    }
                }
            });
            
            console.log('Historical chart initialized successfully');
        } catch (error) {
            console.error('Chart initialization failed:', error);
            const canvas = document.getElementById('historical-chart');
            if (canvas && canvas.parentElement) {
                canvas.parentElement.innerHTML = '<div style="padding: 20px; text-align: center; color: #EF4444;">Chart Error: ' + error.message + '</div>';
            }
        }
    }
    
    generateInitialAlarms() {
        this.alarms = [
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
            },
            {
                id: 'FREQ_WARN',
                time: new Date(Date.now() - 120000), // 2 minutes ago
                severity: 'warning',
                description: 'System frequency deviation detected'
            }
        ];
    }
    
    startBasicData() {
        // Start basic data updates without dependencies
        setInterval(() => {
            const elements = {
                'total-power': (2847.3 + (Math.random() - 0.5) * 20).toFixed(1),
                'system-frequency': (60.00 + (Math.random() - 0.5) * 0.1).toFixed(2),
                'grid-voltage': (345.0 + (Math.random() - 0.5) * 5).toFixed(1),
                'load-factor': (87.4 + (Math.random() - 0.5) * 3).toFixed(1)
            };
            
            Object.entries(elements).forEach(([id, value]) => {
                const element = document.getElementById(id);
                if (element) element.textContent = value;
            });
        }, 3000);
        
        // Update time
        setInterval(() => {
            const now = new Date();
            const timeElement = document.getElementById('current-time');
            if (timeElement) {
                timeElement.textContent = now.toLocaleTimeString();
            }
        }, 1000);
    }
    
    initializeUI() {
        // Initialize icons if available
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
        
        // Initialize alarms array
        this.alarms = [];
        
        // Add click handlers for all control buttons
        const buttons = document.querySelectorAll('.control-btn');
        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const buttonText = (button.textContent || button.innerHTML).trim();
                console.log(`Button clicked: ${buttonText}`);
                
                // Simple feedback
                button.style.backgroundColor = '#00E5C3';
                button.style.color = '#000';
                setTimeout(() => {
                    button.style.backgroundColor = '';
                    button.style.color = '';
                }, 300);
                
                // Execute corresponding function
                const onclickAttr = button.getAttribute('onclick');
                if (onclickAttr) {
                    try {
                        // Extract function name and parameters from onclick
                        const match = onclickAttr.match(/(\w+)\((.*)\)/);
                        if (match) {
                            const funcName = match[1];
                            const params = match[2];
                            if (this[funcName]) {
                                if (params) {
                                    this[funcName](button);
                                } else {
                                    this[funcName]();
                                }
                            }
                        }
                    } catch (error) {
                        console.warn('Error executing button function:', error);
                    }
                }
            });
        });
    }
    
    // Basic implementations for control functions
    resetCamera() {
        console.log('Camera reset (simple mode)');
    }
    
    toggleWireframe() {
        console.log('Wireframe toggle (simple mode)');
    }
    
    zoomIn() {
        console.log('Zoom in (simple mode)');
    }
    
    zoomOut() {
        console.log('Zoom out (simple mode)');
    }
    
    increaseOutput() {
        console.log('Increase output (simple mode)');
        const gen1 = document.getElementById('gen1-output');
        const gen2 = document.getElementById('gen2-output');
        if (gen1) gen1.textContent = (parseFloat(gen1.textContent) + 10).toFixed(1);
        if (gen2) gen2.textContent = (parseFloat(gen2.textContent) + 10).toFixed(1);
        this.addLogEntry('Output increased');
    }
    
    decreaseOutput() {
        console.log('Decrease output (simple mode)');
        const gen1 = document.getElementById('gen1-output');
        const gen2 = document.getElementById('gen2-output');
        if (gen1) gen1.textContent = Math.max(0, parseFloat(gen1.textContent) - 10).toFixed(1);
        if (gen2) gen2.textContent = Math.max(0, parseFloat(gen2.textContent) - 10).toFixed(1);
        this.addLogEntry('Output decreased');
    }
    
    emergencyShutdown() {
        console.log('Emergency shutdown (simple mode)');
        // Set all values to zero
        const elements = ['total-power', 'gen1-output', 'gen2-output', 'system-frequency'];
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = '0.0';
        });
        this.addAlarm('Emergency shutdown activated', 'fault');
        this.addLogEntry('EMERGENCY SHUTDOWN ACTIVATED');
    }
    
    toggleLine() {
        console.log('Toggle line (simple mode)');
        this.addLogEntry('Transmission line toggled');
    }
    
    syncGrid() {
        console.log('Sync grid (simple mode)');
        const freq = document.getElementById('system-frequency');
        if (freq) freq.textContent = '60.00';
        this.addLogEntry('Grid synchronization completed');
    }
    
    startMaintenance() {
        console.log('Start maintenance (simple mode)');
        this.addLogEntry('System entered maintenance mode');
    }
    
    resetAlarms() {
        console.log('Reset alarms (simple mode)');
        this.alarms = [];
        this.updateAlarmDisplay();
        this.addLogEntry('All alarms reset');
    }
    
    calibrateSensors() {
        console.log('Calibrate sensors (simple mode)');
        this.addLogEntry('Sensor calibration completed');
    }
    
    updateChart() {
        console.log('Update chart (simple mode)');
        this.addLogEntry('Historical chart updated');
    }
    
    closeModal() {
        const modal = document.getElementById('alarm-modal');
        if (modal) modal.classList.add('hidden');
    }
    
    addAlarm(description, severity) {
        if (!this.alarms) this.alarms = [];
        this.alarms.unshift({
            id: `ALM_${Date.now()}`,
            time: new Date(),
            severity: severity,
            description: description
        });
        this.updateAlarmDisplay();
    }
    
    updateAlarmDisplay() {
        const alarmList = document.getElementById('alarm-list');
        if (!alarmList || !this.alarms) return;
        
        alarmList.innerHTML = '';
        this.alarms.slice(0, 5).forEach(alarm => {
            const alarmElement = document.createElement('div');
            alarmElement.className = `alarm-item ${alarm.severity}`;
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
        
        const faultElement = document.querySelector('.fault-count');
        const warningElement = document.querySelector('.warning-count');
        if (faultElement) faultElement.textContent = faultCount;
        if (warningElement) warningElement.textContent = warningCount;
    }
    
    addLogEntry(message) {
        console.log(`[LOG] ${new Date().toLocaleTimeString()}: ${message}`);
    }
}