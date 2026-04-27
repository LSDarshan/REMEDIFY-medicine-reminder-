### REMEDIFY 
# Remedify is a modern web application designed to help you manage your daily medication schedule. Users can easily add their medicines, set custom intake times, and receive persistent, alarm-style push notifications to ensure they never miss a dose.

![Remedify Interface](public/sync_graphic.png)

## ✨ Features

- **Premium 3D Interface**: Features a custom infinite 3D grid and particle system built with `@react-three/fiber`, paired with a stunning dark-mode glassmorphism aesthetic.
- **Persistent Alarms**: When it's time for your medication, a persistent native alarm loops continuously until explicitly dismissed—just like a smartphone alarm.
- **In-App Notifications**: A massive, beautifully animated frosted glass modal pops up when an alarm rings, ensuring it can't be missed.
- **Elderly-Friendly Onboarding**: Includes a built-in, step-by-step tutorial designed specifically for older adults, featuring large typography and high-contrast navigation.
- **Mobile PWA Support**: Installable directly to your iOS or Android home screen with a built-in Service Worker for offline support and native notifications.

## 🚀 Tech Stack

- **Frontend**: React 18, HTML5, Vanilla CSS
- **Animations**: Framer Motion
- **3D Graphics**: Three.js, React Three Fiber, React Three Drei
- **Backend (Optional SMS Server)**: Node.js, Express, better-sqlite3
- **Audio/Native**: HTML5 Audio API, Service Worker Push API

## 🛠️ Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/LSDarshan/REMEDIFY-medicine-reminder-.git
   cd REMEDIFY-medicine-reminder-
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open the app:
   - On your computer: Open [http://localhost:3000](http://localhost:3000)
   - On your phone: Ensure your phone is on the same Wi-Fi network and navigate to your computer's local IP address (e.g. `http://192.168.x.x:3000`)

### Adding to Home Screen (Mobile)
For the best notification experience, tap the **Share** button in Safari (iOS) or the **Menu** button in Chrome (Android) and select **"Add to Home Screen"**. This enables Remedify to function like a native app.
