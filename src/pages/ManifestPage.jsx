import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';

import { ArrowLeftIcon, PlusCircleIcon } from '../components/Icons';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import { Package, Truck, Route, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const formatMultiCurrency = (shipment) => {
    const totals = {};
    const goodsVal = parseFloat(shipment.goodsValue) || 0;
    if (goodsVal > 0) {
        const currency = shipment.goodsCurrency || 'USD';
        totals[currency] = (totals[currency] || 0) + goodsVal;
    }
    if (shipment.shippingFeePaymentMethod === 'collect') {
        const shippingVal = parseFloat(shipment.shippingFee) || 0;
        if (shippingVal > 0) {
            const currency = shipment.shippingFeeCurrency || 'USD';
            totals[currency] = (totals[currency] || 0) + shippingVal;
        }
    }
    const transferVal = parseFloat(shipment.transferFee) || 0;
    if (transferVal > 0) {
        const currency = shipment.transferFeeCurrency || 'USD';
        totals[currency] = (totals[currency] || 0) + transferVal;
    }
    const totalStrings = Object.entries(totals).map(([currency, amount]) => {
        return `${amount.toLocaleString()} ${currency}`;
    });
    return totalStrings.join(' + ') || '0 USD';
};

export default function ManifestPage() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [allShipments, setAllShipments] = useState([]);
  const [selectedShipments, setSelectedShipments] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setIsLoading(true);
    
    // Fetch trips
    const tripsCollection = collection(db, 'trips');
    const tripsUnsubscribe = onSnapshot(tripsCollection, (snapshot) => {
      const tripsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTrips(tripsList);
    });

    // Fetch shipments
    const q = query(collection(db, 'shipments'), orderBy('createdAt', 'desc'));
    const shipmentsUnsubscribe = onSnapshot(q, (snapshot) => {
      const shipmentsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllShipments(shipmentsList);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching shipments: ", error);
      setIsLoading(false);
    });

    return () => {
      tripsUnsubscribe();
      shipmentsUnsubscribe();
    };
  }, []);

  const handleCheckboxChange = (shipmentId) => {
    setSelectedShipments(prevSelected =>
      prevSelected.includes(shipmentId)
        ? prevSelected.filter(id => id !== shipmentId)
        : [...prevSelected, shipmentId]
    );
  };

  const handleSelectAll = () => {
    if (selectedShipments.length === filteredShipments.length) {
      setSelectedShipments([]);
    } else {
      setSelectedShipments(filteredShipments.map(s => s.id));
    }
  };

  const handleAssignShipments = async () => {
    if (selectedShipments.length === 0) {
        alert('Please select at least one shipment');
        return;
    }
    if (!selectedTrip) {
        alert('Please choose a trip');
        return;
    }

    setIsSubmitting(true);
    
    try {
        const selectedTripData = trips.find(t => t.id === selectedTrip);
        
        // Update trip with new shipment IDs
        const tripRef = doc(db, 'trips', selectedTrip);
        const currentShipmentIds = selectedTripData.shipmentIds || [];
        const newShipmentIds = [...currentShipmentIds, ...selectedShipments];
        
        await updateDoc(tripRef, {
            shipmentIds: newShipmentIds
        });
        
        // Update shipments with trip assignment
        const updatePromises = selectedShipments.map(shipmentId => {
            const shipmentRef = doc(db, 'shipments', shipmentId);
            return updateDoc(shipmentRef, {
                assignedTrip: selectedTrip,
                assignedCar: selectedTripData.vehicleNumber || '',
                status: "in-transit"
            });
        });

        await Promise.all(updatePromises);

        alert(`Shipments assigned successfully!\n\nTrip: ${selectedTripData.tripName || selectedTripData.vehicleNumber}\nAdded Shipments: ${selectedShipments.length}\n\nStatus updated to In Transit`);
        
        setSelectedShipments([]);
        setSelectedTrip('');

    } catch (error) {
        console.error("Error assigning shipments: ", error);
        alert('Error assigning shipments');
    }

    setIsSubmitting(false);
  };

  // Filter shipments based on status and search term
  const filteredShipments = allShipments.filter(shipment => {
    // Only show shipments that are not assigned to any trip
    const isUnassigned = !shipment.assignedTrip || shipment.assignedTrip === '';
    
    const matchesSearch = (shipment.shipmentId && shipment.shipmentId.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (shipment.customerName && shipment.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (shipment.city && shipment.city.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (filterStatus === 'all') return isUnassigned && matchesSearch;
    if (filterStatus === 'pending') return isUnassigned && matchesSearch && shipment.status === 'pending';
    if (filterStatus === 'in-transit') return isUnassigned && matchesSearch && shipment.status === 'in-transit';
    if (filterStatus === 'delivered') return isUnassigned && matchesSearch && shipment.status === 'delivered';
    
    return isUnassigned && matchesSearch;
  });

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
        className="max-w-7xl mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <div className="mb-8" variants={itemVariants}>
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <SimpleButton
                onClick={() => navigate('/dashboard')}
                variant="outline"
                icon={ArrowLeftIcon}
                size="sm"
              >
                Back to Dashboard
              </SimpleButton>
              <h1 className="text-3xl font-bold text-gray-800">Manifest Management</h1>
            </div>
            <div className="flex items-center gap-4">
              <SimpleButton
                onClick={() => navigate('/create-trip')}
                variant="primary"
                icon={PlusCircleIcon}
              >
                Create New Trip
              </SimpleButton>
            </div>
          </div>
        </div>
        
        <SimpleCard className="overflow-hidden" delay={0.2}>
          <div className="p-6">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 bg-gray-50 p-4 rounded-lg">
              <h2 className="text-xl font-semibold">
                Select Shipments ({selectedShipments.length} selected)
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={selectedTrip}
                  onChange={(e) => setSelectedTrip(e.target.value)}
                  className="p-2 border rounded-md bg-white w-64"
                >
                  <option value="">Choose Trip</option>
                  {trips.filter(t => t.status !== 'delivered').map(trip => (
                    <option key={trip.id} value={trip.id}>
                      {trip.tripName || trip.vehicleNumber} - {trip.destination || 'Not Specified'}
                    </option>
                  ))}
                </select>
                <SimpleButton
                  onClick={handleAssignShipments}
                  disabled={isSubmitting || selectedShipments.length === 0 || !selectedTrip}
                  variant="primary"
                >
                  {isSubmitting ? 'Assigning...' : 'Assign Shipments'}
                </SimpleButton>
              </div>
            </div>

            {/* Filters */}
            <div className="mb-4 flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search by ID (e.g., SHP-123), customer name, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-2 border rounded-md"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="p-2 border rounded-md"
                >
                  <option value="all">All Shipments</option>
                  <option value="pending">Pending</option>
                  <option value="in-transit">In Transit</option>
                  <option value="delivered">Delivered</option>
                </select>
                <SimpleButton
                  onClick={handleSelectAll}
                  variant="outline"
                  size="sm"
                >
                  {selectedShipments.length === filteredShipments.length ? 'Deselect All' : 'Select All'}
                </SimpleButton>
              </div>
            </div>

            {isLoading ? (
              <div className="p-20 text-center">
                <SimpleLoader 
                  type="ring" 
                  size="xl" 
                  color="indigo" 
                  text="Loading data..."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3 w-12">Select</th>
                      <th className="p-3">Shipment Number</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">City</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Assigned Trip</th>
                      <th className="p-3">Collectible Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredShipments.map(shipment => (
                      <tr key={shipment.id} className="border-b hover:bg-gray-50">
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            checked={selectedShipments.includes(shipment.id)}
                            onChange={() => handleCheckboxChange(shipment.id)}
                          />
                        </td>
                        <td className="p-3 font-medium">{shipment.shipmentId}</td>
                        <td className="p-3">{shipment.customerName}</td>
                        <td className="p-3">{shipment.city}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 text-xs rounded-full font-semibold ${
                            shipment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            shipment.status === 'in-transit' ? 'bg-blue-100 text-blue-800' :
                            shipment.status === 'delivered' ? 'bg-green-100 text-green-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {shipment.status === 'pending' ? 'Pending' :
                             shipment.status === 'in-transit' ? 'In Transit' :
                             shipment.status === 'delivered' ? 'Delivered' : shipment.status}
                          </span>
                        </td>
                        <td className="p-3">
                          {shipment.assignedTrip ? (
                            <span className="text-green-600 font-medium">
                              {trips.find(t => t.id === shipment.assignedTrip)?.tripName || shipment.assignedTrip}
                            </span>
                          ) : (
                            <span className="text-gray-400">Not Assigned</span>
                          )}
                        </td>
                        <td className="p-3 font-semibold">{formatMultiCurrency(shipment)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {!isLoading && filteredShipments.length === 0 && (
              <div 
                className="text-center py-20"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No unassigned shipments found</p>
              </div>
            )}
          </div>
        </SimpleCard>
      </div>
    </div>
  );
}