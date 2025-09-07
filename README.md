# Shipping Management System

A comprehensive web-based shipping management system built with React.js and Firebase for managing shipments, vehicles, drivers, and trips.

## Features

- **Shipment Management**: Create, track, and manage shipments with real-time status updates
- **Trip Planning**: Plan multi-station trips with vehicle and driver assignments
- **Vehicle Management**: Track vehicle fleet with capacity and status information
- **Driver Management**: Manage driver information and commission calculations
- **Financial Tracking**: Track fees, commissions, and generate Excel reports
- **Real-time Updates**: Live data synchronization across all users
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Technology Stack

- **Frontend**: React.js, JavaScript (ES6+), Tailwind CSS
- **Backend**: Firebase (Firestore, Authentication, Hosting)
- **Build Tool**: Vite
- **Routing**: React Router
- **Export**: ExcelJS for Excel report generation

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Firebase account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/mahmouddrushdy/shipping-management-system.git
cd shipping-management-system
```

2. Install dependencies:
```bash
npm install
```

3. Set up Firebase:
   - Create a Firebase project
   - Enable Firestore and Authentication
   - Copy your Firebase config to `src/firebaseConfig.js`

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:5173](http://localhost:5173) in your browser

## Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Application pages
├── hooks/              # Custom React hooks
├── assets/             # Static assets
└── firebaseConfig.js   # Firebase configuration
```

## Features Overview

### Shipment Management
- Create new shipments with customer details
- Track shipment status (pending, in-transit, delivered, returned)
- Search and filter shipments
- Export shipment data to Excel

### Trip Management
- Create multi-station trips
- Assign vehicles and drivers
- Track trip progress and expenses
- Generate trip reports

### Financial Management
- Track collectible amounts
- Calculate driver commissions
- Generate financial reports
- Export data to Excel format

## Deployment

The application is deployed on Firebase Hosting. To deploy:

```bash
npm run build
firebase deploy
```

## Author

**Mahmoud Younes** - Summer Training Project at CloudSoft Technologies Ltd.

## License

This project is created for educational purposes as part of a summer training program.