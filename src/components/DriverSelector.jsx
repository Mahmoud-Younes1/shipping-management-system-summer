import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { User, Percent, MapPin, Package } from 'lucide-react';

export default function DriverSelector({ 
    selectedDriverId, 
    onDriverChange, 
    commissionPercentage, 
    onCommissionChange,
    stationName,
    notes,
    onNotesChange,
    assignedShipments = [],
    onAssignedShipmentsChange
}) {
    const [drivers, setDrivers] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const driversCollection = collection(db, 'drivers');
        const shipmentsCollection = collection(db, 'shipments');
        
        const unsubscribeDrivers = onSnapshot(driversCollection, (snapshot) => {
            const driversData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setDrivers(driversData.filter(driver => driver.status === 'active'));
        });

        const unsubscribeShipments = onSnapshot(shipmentsCollection, (snapshot) => {
            const shipmentsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setShipments(shipmentsData);
            setIsLoading(false);
        });

        return () => {
            unsubscribeDrivers();
            unsubscribeShipments();
        };
    }, []);

    const selectedDriver = drivers.find(driver => driver.id === selectedDriverId);

    return (
        <div className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <div className="flex items-center gap-2 mb-3">
                <User className="w-5 h-5 text-indigo-600" />
                <h3 className="font-semibold text-gray-800">Station Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Station Name Field */}
                <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                        Station Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            value={stationName || ''}
                            onChange={(e) => onDriverChange({ 
                                ...(selectedDriverId && { driverId: selectedDriverId }),
                                ...(selectedDriver && { driverName: selectedDriver.driverName }),
                                stationName: e.target.value,
                                commissionPercentage: commissionPercentage || 0,
                                notes: notes || '',
                                assignedShipments: assignedShipments || []
                            })}
                            required
                            className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                            placeholder="Enter station name"
                            aria-label="Station Name"
                        />
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-500">
                        Enter the name of the city where this station is located
                    </p>
                </div>

                {/* Driver Selection */}
                <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                        Select Driver <span className="text-red-500">*</span>
                    </label>
                    {isLoading ? (
                        <div className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-500">
                            Loading drivers...
                        </div>
                    ) : (
                        <select
                            value={selectedDriverId || ''}
                            onChange={(e) => {
                                const driver = drivers.find(d => d.id === e.target.value);
                                onDriverChange({
                                    ...(stationName && { stationName }),
                                    driverId: e.target.value,
                                    driverName: driver ? driver.driverName : '',
                                    ...(commissionPercentage !== undefined && { commissionPercentage }),
                                    ...(notes && { notes }),
                                    ...(assignedShipments && { assignedShipments })
                                });
                            }}
                            required
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        >
                            <option value="">Select a driver...</option>
                            {drivers.map(driver => (
                                <option key={driver.id} value={driver.id}>
                                    {driver.driverName} - {driver.location}
                                </option>
                            ))}
                        </select>
                    )}
                    <p className="text-xs text-gray-500">
                        Select the driver responsible for this station
                    </p>
                </div>
            </div>

            {/* Commission and Shipments Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Commission Percentage */}
                <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                        Commission Percentage <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={commissionPercentage}
                            onChange={(e) => onCommissionChange(parseInt(e.target.value) || 0)}
                            onWheel={(e) => e.target.blur()}
                            required
                            className="w-full p-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="0"
                        />
                        <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Enter the commission percentage for this driver (0-100)</p>
                </div>

                {/* Responsible Shipments */}
                <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                        Responsible Shipments <span className="text-red-500">*</span>
                    </label>
                    {isLoading ? (
                        <div className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-500">
                            Loading shipments...
                        </div>
                    ) : (
                        <select
                            multiple
                            value={assignedShipments}
                            onChange={(e) => {
                                const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
                                onAssignedShipmentsChange(selectedOptions);
                            }}
                            required
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-[100px]"
                        >
                            {shipments.map(shipment => (
                                <option key={shipment.id} value={shipment.id}>
                                     {shipment.senderName || shipment.customerName || 'Not specified'} - {shipment.destination} - {shipment.shippingFee || 0}$
                                </option>
                            ))}
                        </select>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Select shipments that this driver will be responsible for</p>
                </div>
            </div>

            {/* Notes Section */}
            <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                    Notes <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <textarea
                    value={notes}
                    onChange={(e) => onNotesChange(e.target.value)}
                    rows="2"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Special notes for this station..."
                />
                <p className="text-xs text-gray-500">
                    Add any special notes about this station
                </p>
            </div>

            {selectedDriver && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-blue-600" />
                        <span className="font-medium text-blue-800">Selected Driver Information</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-2">
                            <span className="text-gray-600">Name</span>
                            <span className="font-medium">{selectedDriver.driverName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-gray-600">Phone</span>
                            <span className="font-medium">{selectedDriver.driverPhone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">Area</span>
                            <span className="font-medium">{selectedDriver.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-gray-600">Number of Trips</span>
                            <span className="font-medium">{selectedDriver.totalTrips || 0}</span>
                        </div>
                    </div>
                </div>
            )}

            {assignedShipments.length > 0 && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                        <Package className="w-4 h-4 text-green-600" />
                        <span className="font-medium text-green-800">Shipments Responsible For</span>
                    </div>
                    <div className="space-y-1 text-sm">
                        {assignedShipments.map(shipmentId => {
                            const shipment = shipments.find(s => s.id === shipmentId);
                            return shipment ? (
                                <div key={shipmentId} className="flex items-center gap-2">
                                    <span className="text-gray-600">•</span>
                                    <span className="font-medium">{shipment.senderName || shipment.customerName || 'Not specified'}</span>
                                    <span className="text-gray-500">→</span>
                                    <span className="font-medium">{shipment.destination}</span>
                                    <span className="text-gray-500">-</span>
                                    <span className="font-medium text-green-600">{shipment.shippingFee || 0}$</span>
                                </div>
                            ) : null;
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
