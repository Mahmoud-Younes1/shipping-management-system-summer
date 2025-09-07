import { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '/src/firebaseConfig';


const STATUS_COLORS = {
  'received-from-sender': 'bg-blue-100 text-blue-800',
  'in-transit': 'bg-yellow-100 text-yellow-800',
  'arrived-at-destination': 'bg-purple-100 text-purple-800',
  'delivered': 'bg-green-100 text-green-800',
  'returned': 'bg-red-100 text-red-800',
  // English statuses
  'Received from sender': 'bg-blue-100 text-blue-800',
  'In transit': 'bg-yellow-100 text-yellow-800',
  'Arrived at destination': 'bg-purple-100 text-purple-800',
  'Delivered': 'bg-green-100 text-green-800',
  'Returned': 'bg-red-100 text-red-800',
};

// Function to translate shipment status to English
const translateStatus = (status) => {
  const statusTranslations = {
    'received-from-sender': 'Received from sender',
    'in-transit': 'In Transit',
    'arrived-at-destination': 'Arrived at destination',
    'delivered': 'Delivered',
    'returned': 'Returned'
  };
  
  return statusTranslations[status] || status;
};

// --- Shipment Details Component ---
function ShipmentDetails({ shipment }) {
    // Translate the status to English
    const translatedStatus = translateStatus(shipment.status);
    
    return (
        <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-8 relative mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Shipment Details</h2>
            <p className="text-indigo-600 font-mono text-lg mb-6">{shipment.shipmentId}</p>
            
            <div className="mb-6 text-left">
                <h3 className="text-lg font-semibold text-gray-700">Hello, {shipment.customerName}</h3>
                <p className="text-gray-500">Latest Updates</p>
            </div>

            <div className="w-full">
                <div className={`p-4 rounded-lg text-center ${STATUS_COLORS[shipment.status]}`}>
                    <p className="font-bold text-lg">{translatedStatus}</p>
                    <p className="text-sm">Last Update: {shipment.date}</p>
                </div>
            </div>
        </div>
    );
}


// --- Main Tracking Page Component ---
export default function TrackingPage() {
    const [trackingNumber, setTrackingNumber] = useState('');
    const [shipment, setShipment] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleTrackShipment = async (e) => {
        e.preventDefault();
        if (!trackingNumber.trim()) {
            setError('Please enter a shipment number');
            return;
        }
        setLoading(true);
        setError('');
        setShipment(null);

        try {
            const q = query(collection(db, "shipments"), where("shipmentId", "==", trackingNumber.trim()));
            const querySnapshot = await getDocs(q);
            
            if (querySnapshot.empty) {
                setError('Shipment not found');
            } else {
                const shipmentData = querySnapshot.docs[0].data();
                setShipment({
                    ...shipmentData,
                    date: shipmentData.createdAt?.toDate().toLocaleDateString('en-US')
                });
            }
        } catch (err) {
            console.error(err);
            setError('Error fetching shipment data');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-gray-100 min-h-screen flex flex-col items-center justify-center p-4">
            {/* --- Shipment Number Input Form --- */}
            <div className="w-full max-w-lg bg-white rounded-xl shadow-lg p-8">
                <h1 className="text-2xl font-bold text-gray-800 mb-2 text-center">Track Your Shipment</h1>
                <p className="text-gray-500 text-center mb-6">Enter shipment number below</p>
                <form onSubmit={handleTrackShipment} className="flex gap-2">
                    <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Enter shipment number here"
                        className="flex-grow p-3 border rounded-md focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="bg-indigo-600 text-white font-semibold px-6 py-3 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400"
                    >
                        {loading ? 'Searching...' : 'Track'}
                    </button>
                </form>
            </div>

            {/* --- Display Results --- */}
            {error && <p className="mt-4 text-red-500">{error}</p>}
            {shipment && <ShipmentDetails shipment={shipment} />}
        </div>
    );
}
