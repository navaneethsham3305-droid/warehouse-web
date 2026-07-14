import axios from "axios";
import { useEffect, useState, useMemo } from "react";
import "./App.css";

// --- INJECTED: A* ALGORITHM ENGINE ---
const findPathAStar = (start, end, obstacles, gridSize = 10) => {
  const getCoords = (idx) => ({ x: idx % gridSize, y: Math.floor(idx / gridSize) });
  const getIdx = (x, y) => y * gridSize + x;

  let openList = [{ pos: start, g: 0, h: 0, f: 0, parent: null }];
  let closedList = new Set();

  while (openList.length > 0) {
    openList.sort((a, b) => a.f - b.f);
    let current = openList.shift();

    if (current.pos === end) {
      let path = [];
      while (current) {
        path.push(current.pos);
        current = current.parent;
      }
      return path.reverse();
    }

    closedList.add(current.pos);

    const { x, y } = getCoords(current.pos);
    const neighbors = [
      { x: x + 1, y }, { x: x - 1, y },
      { x, y: y + 1 }, { x, y: y - 1 }
    ].filter(n => n.x >= 0 && n.x < gridSize && n.y >= 0 && n.y < gridSize);

    for (let n of neighbors) {
      let nIdx = getIdx(n.x, n.y);
      if (closedList.has(nIdx) || obstacles.includes(nIdx)) continue;

      let g = current.g + 1;
      let h = Math.abs(n.x - getCoords(end).x) + Math.abs(n.y - getCoords(end).y);
      let f = g + h;

      let existing = openList.find(o => o.pos === nIdx);
      if (!existing || g < existing.g) {
        if (!existing) openList.push({ pos: nIdx, g, h, f, parent: current });
        else { existing.g = g; existing.f = f; existing.parent = current; }
      }
    }
  }
  return [start];
};

export default function App() {
  const [analytics, setAnalytics] = useState({
    collision_probability: 0,
    traffic: "Low",
    system_health: 100,
    delivery_speed: 0,
    ai_accuracy: 100
  });
  const [running, setRunning] = useState(true);
  const [showWarning, setShowWarning] = useState(false);
  const [isCrashing, setIsCrashing] = useState(false);

  const [stepA, setStepA] = useState(0);
  const [stepB, setStepB] = useState(0);
  const [stepC, setStepC] = useState(0);

  const [batteryA, setBatteryA] = useState(100);
  const [batteryB, setBatteryB] = useState(100);
  const [batteryC, setBatteryC] = useState(100);

  const [chargingA, setChargingA] = useState(false);
  const [goingToCharge, setGoingToCharge] = useState(false);
  const [heatData, setHeatData] = useState({});

  const [tasks, setTasks] = useState([
    { id: 1, status: "pending", robot: null },
    { id: 2, status: "pending", robot: null },
    { id: 3, status: "pending", robot: null }
  ]);

  const [robotAStatus, setRobotAStatus] = useState("IDLE");
  const [robotBStatus, setRobotBStatus] = useState("IDLE");
  const [robotCStatus, setRobotCStatus] = useState("IDLE");

  const GRID_SIZE = 10;

  const staticObstacles = [12, 13, 32, 33, 43, 53, 74, 75, 27, 37];
  const dynamicObstacles = [22, 23, 24, 35, 45, 55];
  const allObstacles = useMemo(() => [...staticObstacles, ...dynamicObstacles], []);

  const chargingStations = [90, 91, 92];

  const pathA = useMemo(() => findPathAStar(4, 46, allObstacles), [allObstacles]);
  const pathB = useMemo(() => findPathAStar(80, 40, allObstacles), [allObstacles]);
  const pathC = useMemo(() => findPathAStar(29, 69, allObstacles), [allObstacles]);

  const chargingPathA = useMemo(() => findPathAStar(46, 91, allObstacles), [allObstacles]);
  const crashPathA = useMemo(() => findPathAStar(46, 49, allObstacles), [allObstacles]);
  const crashPathC = useMemo(() => findPathAStar(69, 49, allObstacles), [allObstacles]);

  const currentPathA = isCrashing ? crashPathA : (goingToCharge || chargingA ? chargingPathA : pathA);
  const currentPathC = isCrashing ? crashPathC : pathC;

  const robotPositions = useMemo(() => [
    { id: "A", position: currentPathA[stepA] || currentPathA[currentPathA.length - 1] },
    { id: "B", position: pathB[stepB] || pathB[pathB.length - 1] },
    { id: "C", position: currentPathC[stepC] || currentPathC[currentPathC.length - 1] }
  ], [stepA, stepB, stepC, currentPathA, currentPathC, pathB]);

  const robotACharging = chargingStations.includes(robotPositions[0].position);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        const command = event.results[event.results.length - 1][0].transcript.toLowerCase();
        if (command.includes("start")) setRunning(true);
        if (command.includes("stop")) setRunning(false);
        if (command.includes("reset")) handleReset();
      };
      recognition.start();
      return () => recognition.stop();
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (running) {
        setTasks(prevTasks => {
          return prevTasks.map(t => {
            if (t.id === 1) {
              if (batteryA === 100 && !chargingA) { setRobotAStatus("IDLE"); return { ...t, status: "pending", robot: null }; }
              if (batteryA <= 99 && batteryA > 0) { setRobotAStatus("🛠️ BUSY"); return { ...t, status: "assigned", robot: "A" }; }
              if (batteryA === 0) setRobotAStatus("🔋 GOING TO CHARGE");
            }
            if (batteryA < 100) {
              if (t.id === 2 || t.id === 3) {
                const currentBatt = t.id === 2 ? batteryB : batteryC;
                const setStatus = t.id === 2 ? setRobotBStatus : setRobotCStatus;
                if (currentBatt <= 99 && currentBatt > 0) {
                  setStatus("🛠️ BUSY");
                  return { ...t, status: "assigned", robot: t.id === 2 ? "B" : "C" };
                }
                if (currentBatt === 0) {
                  setStatus("🔴 OFFLINE");
                  return { ...t, status: "pending", robot: null };
                }
              }
            }
            return t;
          });
        });

        setStepA(prev => isCrashing ? (prev + 1 < currentPathA.length ? prev + 1 : prev) : (chargingA && robotACharging ? prev : (prev + 1) % currentPathA.length));

        if (batteryA < 100) {
          setStepB(prev => (batteryB > 0 ? (prev + 1) % pathB.length : prev));
          setStepC(prev => isCrashing ? (prev + 1 < currentPathC.length ? prev + 1 : prev) : (batteryC > 0 ? (prev + 1) % currentPathC.length : prev));
        }

        setBatteryA(prev => (chargingA && robotACharging ? Math.min(prev + 5, 100) : Math.max(prev - 5, 0)));
        if (batteryA < 100) {
          setBatteryB(prev => Math.max(prev - 5, 0));
          setBatteryC(prev => Math.max(prev - 5, 0));
        }

        setHeatData(prev => {
          const newHeat = { ...prev };
          robotPositions.forEach(r => { newHeat[r.position] = (newHeat[r.position] || 0) + 1; });
          return newHeat;
        });

        checkCollisions();
        fetchAnalytics();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [running, batteryA, batteryB, batteryC, chargingA, robotACharging, currentPathA, currentPathC, robotPositions]);

  const checkCollisions = () => {
    const posA = robotPositions[0].position;
    const posC = robotPositions[2].position;
    if (isCrashing && posA === 49 && posC === 49) {
      setRobotAStatus("💥 COLLIDED");
      setRobotCStatus("💥 COLLIDED");
      setShowWarning(true);
      setRunning(false);
    }
  };

  useEffect(() => {
    if (batteryA <= 0 && !chargingA && !goingToCharge) { setGoingToCharge(true); setStepA(0); }
    if (goingToCharge && robotACharging) { setChargingA(true); setGoingToCharge(false); setRobotAStatus("⚡ CHARGING"); }
    if (batteryA >= 100 && chargingA) { setChargingA(false); setStepA(0); setRobotAStatus("IDLE"); }
  }, [batteryA, robotACharging, goingToCharge, chargingA]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get("http://127.0.0.1:5000/analytics");
      setAnalytics(response.data);
    } catch (error) {
      setAnalytics({
        collision_probability: isCrashing ? 99 : Math.floor(Math.random() * 5),
        traffic: batteryA < 50 ? "Medium" : "Low",
        system_health: isCrashing && !running ? 0 : 100,
        delivery_speed: 1.2,
        ai_accuracy: 99
      });
    }
  };

  const handleCrash = () => {
    setIsCrashing(true);
    setStepA(0);
    setStepC(0);
    setRunning(true);
  };

  const handleReset = () => {
    setStepA(0); setStepB(0); setStepC(0);
    setBatteryA(100); setBatteryB(100); setBatteryC(100);
    setRobotAStatus("IDLE"); setRobotBStatus("IDLE"); setRobotCStatus("IDLE");
    setChargingA(false); setGoingToCharge(false);
    setIsCrashing(false);
    setShowWarning(false);
    setRunning(true);
    setHeatData({});
    setTasks([{ id: 1, status: "pending", robot: null }, { id: 2, status: "pending", robot: null }, { id: 3, status: "pending", robot: null }]);
  };

  return (
    <div className="app">
      <h1 className="title">AI WAREHOUSE ROBOTICS SYSTEM</h1>
      <div className="main-layout">
        <div className="left-panel">
          <div className="card">
            <h2>Robot Fleet</h2>
            <div className="fleet">
              <p>Robot A: {batteryA}% {chargingA ? "⚡ CHARGING" : goingToCharge ? "🔋 GOING TO CHARGE" : robotAStatus}</p>
              <div className="battery-bar"><div className="battery-fill" style={{ width: `${batteryA}%` }}></div></div>
              <p>Robot B: {batteryB}% {robotBStatus}</p>
              <div className="battery-bar"><div className="battery-fill" style={{ width: `${batteryB}%`, backgroundColor: '#2196f3' }}></div></div>
              <p>Robot C: {batteryC}% {robotCStatus}</p>
              <div className="battery-bar"><div className="battery-fill" style={{ width: `${batteryC}%`, backgroundColor: '#9c27b0' }}></div></div>
            </div>
          </div>
          <div className="card">
            <h2>Task Allocation AI</h2>
            <div className="task-list">
              {tasks.map(task => (
                <div key={task.id} className="task-item">
                  <span>Order #{task.id} </span>
                  <span className="badge" style={{ color: task.status === 'assigned' ? '#4caf50' : '#ffa500' }}>{task.status.toUpperCase()}</span>
                  {task.robot && <div style={{ fontSize: '11px' }}>Unit: Robot {task.robot}</div>}
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h2>Analytics</h2>
            <p>⚠ Collision Probability: {analytics.collision_probability}%</p>
            <p>⚠ Traffic Congestion: {analytics.traffic}</p>
          </div>
        </div>

        <div className="right-panel">
          <div className="simulation-container">
            <div className="grid-section">
              <div className="controls">
                <button className="start-btn" onClick={() => setRunning(true)}>Start</button>
                <button className="stop-btn" onClick={() => setRunning(false)}>Stop</button>
                <button className="reset-btn" onClick={handleReset} style={{ backgroundColor: '#dfe22e', color: '#000', marginLeft: '10px' }}>Reset System</button>
                <button className="crash-btn" onClick={handleCrash} style={{ backgroundColor: 'transparent', color: '#ff00ff', marginLeft: '10px', border: '1px solid #ff00ff', padding: '10px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 0 10px #ff00ff' }}>Simulate Crash</button>
              </div>

              <div className="grid">
                {[...Array(GRID_SIZE * GRID_SIZE)].map((_, index) => {
                  const robotHere = robotPositions.find(robot => robot.position === index);
                  const visits = heatData[index] || 0;
                  const isObstacle = staticObstacles.includes(index) || dynamicObstacles.includes(index);
                  const isStation = chargingStations.includes(index);
                  const heatColor = visits > 0 ? `rgba(0, 242, 255, ${Math.min(visits / 20, 0.4)})` : "";
                  const isCrashSite = index === 49 && !running && isCrashing;

                  return (
                    <div key={index}
                      className={`cell ${isObstacle ? "dynamic-obstacle" : ""} ${isStation ? "charging-station" : ""} ${isCrashSite ? "collision-flash" : ""}`}
                      style={{ backgroundColor: isObstacle ? '' : (heatColor || undefined) }}>
                      {robotHere && <div className={`robot robot-${robotHere.id}`}>{robotHere.id}</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="analytics-side-panel">
              <div className="live-dashboard">
                <div className="dashboard-card">
                  <h3>Active Tasks</h3>
                  <div className="dashboard-value">{tasks.filter(task => task.status === "assigned").length}</div>
                </div>
                <div className="dashboard-card">
                  <h3>System Health</h3>
                  <div className="dashboard-value">{analytics.system_health}%</div>
                </div>
                <div className="dashboard-card">
                  <h3>Delivery Speed</h3>
                  <div className="dashboard-value">{analytics.delivery_speed} m/s</div>
                </div>
                <div className="dashboard-card">
                  <h3>AI Accuracy</h3>
                  <div className="dashboard-value">{analytics.ai_accuracy}%</div>
                </div>
              </div>

              <div className="graph-panel">
                <h2>Live Robot Analytics</h2>
                <div className="graph-container">
                  <div className="graph-bar collision-bar" style={{ height: `${analytics.collision_probability * 2}px` }}><span>{analytics.collision_probability}%</span></div>
                  <div className="graph-bar health-bar" style={{ height: `${analytics.system_health * 1.5}px` }}><span>{analytics.system_health}%</span></div>
                  <div className="graph-bar speed-bar" style={{ height: `${analytics.delivery_speed * 50}px` }}><span>{analytics.delivery_speed}</span></div>
                  <div className="graph-bar accuracy-bar" style={{ height: `${analytics.ai_accuracy * 1.2}px` }}><span>{analytics.ai_accuracy}%</span></div>
                </div>
                <div className="graph-labels">
                  <p>Collision</p><p>Health</p><p>Speed</p><p>Accuracy</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showWarning && (
        <div className="collision-popup">
          <div className="popup-content">
            <div className="warning-icon">💥</div>
            <div className="warning-text">
              <h3>COLLISION DETECTED</h3>
              <p>Robot A & C Impact at Cell 49.</p>
            </div>
            <button className="close-btn" onClick={handleReset}>REBOOT SYSTEM</button>
          </div>
        </div>
      )}
    </div>
  );
}