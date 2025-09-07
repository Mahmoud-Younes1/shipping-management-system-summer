import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { ArrowLeftIcon, PlusCircleIcon } from '../components/Icons';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import { MapPin, Calendar, Truck, Route, User, Car, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DriverSelector from '../components/DriverSelector';

export default function CreateTripPage() {
    const navigate = useNavigate();
    const [vehicles, setVehicles] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Form data
    const [formData, setFormData] = useState({
        tripName: '',
        selectedVehicle: '',
        destination: '',
        ownerName: '', // Vehicle Owner
        departureDate: '',
        departureTime: '',
        notes: '',
        status: 'planned'
        
    });

    // Stations data
    const [stations, setStations] = useState([]);

    useEffect(() => {
        setIsLoading(true);
        const vehiclesCollection = collection(db, 'vehicles');
        const unsubscribe = onSnapshot(vehiclesCollection, (snapshot) => {
            const vehiclesList = snapshot.docs.map(doc => ({ 
                id: doc.id, 
                ...doc.data() 
            }));
            setVehicles(vehiclesList);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleVehicleChange = (e) => {
        const vehicleId = e.target.value;
        setFormData(prev => ({
            ...prev,
            selectedVehicle: vehicleId
        }));

        if (vehicleId) {
            const selectedVehicle = vehicles.find(v => v.id === vehicleId);
            if (selectedVehicle) {
                setFormData(prev => ({
                    ...prev,
                    ownerName: selectedVehicle.ownerName || selectedVehicle.driverName || ''
                }));
            }
        }
    };

    // Station management functions
    const addStation = () => {
        const newStation = {
            id: Date.now(),
            stationName: '',
            driverId: '',
            driverName: '',
            commissionPercentage: 0,
            assignedShipments: [],
            notes: ''
        };
        setStations([...stations, newStation]);
    };

    const removeStation = (stationId) => {
        setStations(stations.filter(station => station.id !== stationId));
    };

    const updateStation = (stationId, updatedData) => {
        setStations(stations.map(station => 
            station.id === stationId ? { ...station, ...updatedData } : station
        ));
    };



    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.tripName) {
            alert('Please enter a trip name');
            return;
        }

        if (!formData.selectedVehicle) {
            alert('Please select a vehicle');
            return;
        }

        if (!formData.destination) {
            alert('Please enter destination');
            return;
        }

        if (!formData.ownerName) {
            alert('Please enter owner name');
            return;
        }

        if (stations.length === 0) {
            alert('Please add at least one station');
            return;
        }

        // Validate stations
        for (let i = 0; i < stations.length; i++) {
            const station = stations[i];
            if (!station.stationName || !station.driverId || station.commissionPercentage <= 0) {
                alert(`Please complete station data for station ${i + 1}.`);
                return;
            }
        }

        setIsSubmitting(true);

        try {
            const selectedVehicle = vehicles.find(v => v.id === formData.selectedVehicle);
            
            const tripRef = await addDoc(collection(db, 'trips'), {
                tripName: formData.tripName || `Trip ${selectedVehicle?.vehicleNumber || 'New'}`,
                vehicleId: formData.selectedVehicle,
                vehicleNumber: selectedVehicle?.vehicleNumber || '',
                destination: formData.destination,
                ownerName: formData.ownerName,
                departureDate: formData.departureDate,
                departureTime: formData.departureTime,
                notes: formData.notes,
                status: formData.status,
                stations: stations,
                shipmentIds: [],
                createdAt: serverTimestamp(),
                expenses: {
                    vehicleRental: 0,
                    driverCommission: 0,
                    other: 0,
                }
            });

            // Update driver statistics
            const uniqueDrivers = new Set();
            stations.forEach(station => {
                if (station.driverId) {
                    uniqueDrivers.add(station.driverId);
                }
            });

            // Update each driver's statistics
            for (const driverId of uniqueDrivers) {
                try {
                    const driverRef = doc(db, 'drivers', driverId);
                    await updateDoc(driverRef, {
                        totalTrips: (await getDoc(driverRef)).data()?.totalTrips + 1 || 1,
                        lastTripDate: serverTimestamp()
                    });
                } catch (error) {
                    console.error(`Error updating driver ${driverId}:`, error);
                }
            }

            alert('Trip created successfully!');
            navigate('/trips');

        } catch (error) {
            console.error('Error creating trip:', error);
            alert('Error creating trip');
        }

        setIsSubmitting(false);
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-4 sm:p-6 lg:p-8 font-sans">
            <div 
                className="max-w-4xl mx-auto"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* Header */}
                <div className="mb-8" variants={itemVariants}>
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <SimpleButton
                                onClick={() => navigate('/trips')}
                                variant="outline"
                                icon={ArrowLeftIcon}
                                size="sm"
                            >
                                Back to Trips Management
                            </SimpleButton>
                            <h1 className="text-3xl font-bold gradient-text">Create New Trip</h1>
                        </div>
                    </div>
                </div>

                <SimpleCard className="p-6" delay={0.2}>
                    {isLoading ? (
                        <div className="p-20 text-center">
                            <SimpleLoader 
                                type="ring" 
                                size="xl" 
                                color="indigo" 
                                text="Loading vehicles..."
                            />
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                                                         
                            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                <h4 className="font-medium text-green-800 mb-2">✅ Important Information</h4>
                                <ul className="text-sm text-green-700 space-y-1">
                                    <li>• <strong>Total Shipping Amount</strong> will be calculated automatically</li>
                                    <li>• <strong>Commission</strong> will be calculated based on actual amounts</li>
                                    <li>• <strong>Commission Rates</strong> can be adjusted later</li>
                                </ul>
                            </div>
                            
                            {/* Trip Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Trip Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="tripName"
                                    value={formData.tripName}
                                    onChange={handleInputChange}
                                    placeholder="Enter trip name (e.g., Trip to Nicosia)"
                                    required
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            {/* Vehicle Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Select Vehicle <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="selectedVehicle"
                                    value={formData.selectedVehicle}
                                    onChange={handleVehicleChange}
                                    required
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                >
                                    <option value="">Choose a vehicle...</option>
                                    {vehicles.filter(v => v.status === 'active').map(vehicle => (
                                        <option key={vehicle.id} value={vehicle.id}>
                                            {vehicle.vehicleNumber} - {vehicle.vehicleType || 'Not specified'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Destination */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Trip Destination <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="destination"
                                    value={formData.destination}
                                    onChange={handleInputChange}
                                    placeholder="Enter destination city"
                                    required
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            {/* Owner Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Owner Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="ownerName"
                                    value={formData.ownerName}
                                    onChange={handleInputChange}
                                    placeholder="Enter owner name"
                                    required
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            {/* Departure Date and Time */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Departure Date
                                    </label>
                                    <input
                                        type="date"
                                        name="departureDate"
                                        value={formData.departureDate}
                                        onChange={handleInputChange}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Departure Time
                                    </label>
                                    <input
                                        type="time"
                                        name="departureTime"
                                        value={formData.departureTime}
                                        onChange={handleInputChange}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                                                         {/* Removed total shipping amount section */}
                             {/* Amount will be calculated automatically from assigned shipments */}
                             <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                 <h4 className="font-medium text-blue-800 mb-2">💡 Important Note</h4>
                                 <p className="text-sm text-blue-700">
                                     <strong>Total Shipping Amount</strong> will be calculated automatically from assigned shipments
                                 </p>
                             </div>

                            {/* Stations Section */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-800">Stations and Drivers</h3>
                                    <SimpleButton
                                        type="button"
                                        onClick={addStation}
                                        variant="outline"
                                        icon={Plus}
                                        size="sm"
                                    >
                                        Add Station
                                    </SimpleButton>
                                </div>
                                
                                {/* Helpful explanation */}
                                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                    <h4 className="font-medium text-blue-800 mb-2">💡 How Stations Work</h4>
                                    <ul className="text-sm text-blue-700 space-y-1">
                                        <li>• <strong>Station Name:</strong> The city where shipments will be delivered</li>
                                        <li>• <strong>Station Order:</strong> Write stations in the order of the trip</li>
                                        <li>• <strong>Example:</strong> Nicosia → Kyrenia → Famagusta → Morphou</li>
                                        <li>• You must enter a driver for each station</li>
                                    </ul>
                                </div>
                                
                                {stations.length === 0 && (
                                    <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
                                        <Route className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                        <p>No stations added yet</p>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    {stations.map((station, index) => (
                                        <div key={station.id} className="relative">
                                            <div className="flex items-center justify-between mb-2">
                                                <h4 className="font-medium text-gray-700">Station {index + 1}</h4>
                                                <button
                                                    type="button"
                                                    onClick={() => removeStation(station.id)}
                                                    className="p-1 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Station"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            
                                            <DriverSelector
                                                selectedDriverId={station.driverId}
                                                onDriverChange={(updatedData) => updateStation(station.id, updatedData)}
                                                commissionPercentage={station.commissionPercentage}
                                                onCommissionChange={(value) => updateStation(station.id, { commissionPercentage: value })}
                                                stationName={station.stationName}
                                                notes={station.notes}
                                                onNotesChange={(value) => updateStation(station.id, { notes: value })}
                                                assignedShipments={station.assignedShipments}
                                                onAssignedShipmentsChange={(value) => updateStation(station.id, { assignedShipments: value })}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Additional Notes
                                </label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleInputChange}
                                    rows="3"
                                    placeholder="Any additional notes about the trip..."
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            {/* Status */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Trip Status
                                </label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                >
                                    <option value="planned">Waiting</option>
                                    <option value="in-transit">In Transit</option>
                                    <option value="delivered">Delivered</option>
                                </select>
                            </div>

                            {/* Submit Button */}
                            <div className="flex justify-end gap-4 pt-6 border-t">
                                <SimpleButton
                                    type="button"
                                    onClick={() => navigate('/trips')}
                                    variant="outline"
                                >
                                    Cancel
                                </SimpleButton>
                                <SimpleButton
                                    type="submit"
                                    variant="primary"
                                    disabled={isSubmitting}
                                    icon={PlusCircleIcon}
                                >
                                    {isSubmitting ? 'Creating...' : 'Create Trip'}
                                </SimpleButton>
                            </div>
                        </form>
                    )}
                </SimpleCard>
            </div>
        </div>
    );
} 