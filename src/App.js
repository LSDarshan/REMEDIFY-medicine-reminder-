import './App.css';
import ReminderApp from './ReminderApp';

import WaterBackground from './WaterBackground';

function App() {
  return (
    <div className="AppRoot">
      <WaterBackground />
      <div className="AppContent">
        <ReminderApp />
      </div>
    </div>
  );
}

export default App;
