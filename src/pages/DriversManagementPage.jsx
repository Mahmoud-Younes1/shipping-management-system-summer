import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { ArrowLeftIcon, PlusCircleIcon } from '../components/Icons';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import { User, Phone, MapPin, Edit, Trash2, Users, DollarSign, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DriversManagementPage() {
    const navigate = useNavigate();
    const [drivers, setDrivers] = useState([]);
    const [trips, setTrips] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingDriver, setEditingDriver] = useState(null);
    const [formData, setFormData] = useState({
        driverName: '',
        driverPhone: '',
        location: '',
        status: 'active',
        notes: ''
    });

    useEffect(() => {
        setIsLoading(true);
        const driversCollection = collection(db, 'drivers');
        const unsubscribe = onSnapshot(driversCollection, (snapshot) => {
            const driversData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setDrivers(driversData);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // Fetch trips
    useEffect(() => {
        const tripsCollection = collection(db, 'trips');
        const unsubscribe = onSnapshot(tripsCollection, (snapshot) => {
            const tripsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setTrips(tripsData);
        });
        return () => unsubscribe();
    }, []);

    // Calculate actual trip count for each driver
    const getDriverTripCount = (driverId) => {
        const uniqueTrips = new Set();
        trips.forEach(trip => {
            if (trip.stations && trip.stations.length > 0) {
                trip.stations.forEach(station => {
                    if (station.driverId === driverId) {
                        uniqueTrips.add(trip.id);
                    }
                });
            }
        });
        return uniqueTrips.size;
    };

    // Calculate last trip date for each driver
    const getDriverLastTripDate = (driverId) => {
        let lastTripDate = null;
        trips.forEach(trip => {
            if (trip.stations && trip.stations.length > 0) {
                trip.stations.forEach(station => {
                    if (station.driverId === driverId && trip.createdAt) {
                        const tripDate = trip.createdAt.toDate ? trip.createdAt.toDate() : new Date(trip.createdAt);
                        if (!lastTripDate || tripDate > lastTripDate) {
                            lastTripDate = tripDate;
                        }
                    }
                });
            }
        });
        return lastTripDate;
    };

    // Calculate stats
    const totalDrivers = drivers.length;
    const activeDrivers = drivers.filter(driver => driver.status === 'active').length;
    const inactiveDrivers = drivers.filter(driver => driver.status === 'inactive').length;
    const totalEarnings = drivers.reduce((sum, driver) => sum + (driver.totalEarnings || 0), 0);

    // Use all drivers (no filtering)
    const filteredDrivers = drivers;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            if (editingDriver) {
                // Update existing driver
                await updateDoc(doc(db, 'drivers', editingDriver.id), {
                    ...formData,
                    updatedAt: serverTimestamp()
                });
            } else {
                // Add new driver
                await addDoc(collection(db, 'drivers'), {
                    ...formData,
                    totalTrips: 0,
                    totalEarnings: 0,
                    lastTripDate: null,
                    averageCommission: 0,
                    createdAt: serverTimestamp()
                });
            }
            
            // Reset form and close modal
            setFormData({
                driverName: '',
                driverPhone: '',
                location: '',
                status: 'active',
                notes: ''
            });
            setEditingDriver(null);
            setIsModalOpen(false);
            
            alert(editingDriver ? 'Driver updated successfully!' : 'Driver added successfully!');
        } catch (error) {
            console.error('Error saving driver:', error);
            alert('Error saving driver');
        }
    };

    const handleDelete = async (driverId) => {
        if (window.confirm('Are you sure you want to delete this driver?')) {
            try {
                await deleteDoc(doc(db, 'drivers', driverId));
                alert('Driver deleted successfully!');
            } catch (error) {
                console.error('Error deleting driver:', error);
                alert('Error deleting driver');
            }
        }
    };

    const handleEdit = (driver) => {
        setEditingDriver(driver);
        setFormData({
            driverName: driver.driverName || '',
            driverPhone: driver.driverPhone || '',
            location: driver.location || '',
            status: driver.status || 'active',
            notes: driver.notes || ''
        });
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setEditingDriver(null);
        setFormData({
            driverName: '',
            driverPhone: '',
            location: '',
            status: 'active',
            notes: ''
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setEditingDriver(null);
        setFormData({
            driverName: '',
            driverPhone: '',
            location: '',
            status: 'active',
            notes: ''
        });
        setIsModalOpen(false);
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
                className="max-w-7xl mx-auto"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* Header */}
                <div className="mb-8" variants={itemVariants}>
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <SimpleButton
                                onClick={() => navigate('/dashboard')}
                                variant="outline"
                                icon={ArrowLeftIcon}
                                size="sm"
                            >
                                Back to Dashboard
                            </SimpleButton>
                            <h1 className="text-3xl font-bold gradient-text">Drivers Management</h1>
                        </div>
                        <SimpleButton
                            onClick={openAddModal}
                            variant="primary"
                            icon={PlusCircleIcon}
                        >
                            Add New Driver
                        </SimpleButton>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" variants={itemVariants}>
                    <SimpleCard className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center">
                            <div className="p-3 bg-blue-100 rounded-lg">
                                <Users className="w-6 h-6 text-blue-600" />
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Total Drivers</p>
                                <p className="text-2xl font-bold text-gray-900">{totalDrivers}</p>
                            </div>
                        </div>
                    </SimpleCard>

                    <SimpleCard className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center">
                            <div className="p-3 bg-green-100 rounded-lg">
                                <Activity className="w-6 h-6 text-green-600" />
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Active Drivers</p>
                                <p className="text-2xl font-bold text-gray-900">{activeDrivers}</p>
                            </div>
                        </div>
                    </SimpleCard>

                    <SimpleCard className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center">
                            <div className="p-3 bg-red-100 rounded-lg">
                                <User className="w-6 h-6 text-red-600" />
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Inactive Drivers</p>
                                <p className="text-2xl font-bold text-gray-900">{inactiveDrivers}</p>
                            </div>
                        </div>
                    </SimpleCard>

                    <SimpleCard className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center">
                            <div className="p-3 bg-yellow-100 rounded-lg">
                                <DollarSign className="w-6 h-6 text-yellow-600" />
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Total Earnings</p>
                                <p className="text-2xl font-bold text-gray-900">{totalEarnings.toLocaleString()} USD</p>
                            </div>
                        </div>
                    </SimpleCard>
                </div>


                {/* Drivers List */}
                <SimpleCard className="p-6" delay={0.2}>
                    {isLoading ? (
                        <div className="p-20 text-center">
                            <SimpleLoader 
                                type="ring" 
                                size="xl" 
                                color="indigo" 
                                text="Loading drivers..."
                            />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50">
                                        <th className="p-4 text-left font-semibold text-gray-700">Driver Name</th>
                                        <th className="p-4 text-left font-semibold text-gray-700">Phone</th>
                                        <th className="p-4 text-left font-semibold text-gray-700">Location</th>
                                        <th className="p-4 text-center font-semibold text-gray-700">Trips</th>
                                        <th className="p-4 text-center font-semibold text-gray-700">Total Earnings</th>
                                        <th className="p-4 text-center font-semibold text-gray-700">Last Trip</th>
                                        <th className="p-4 text-center font-semibold text-gray-700">Status</th>
                                        <th className="p-4 text-center font-semibold text-gray-700">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDrivers.map((driver) => (
                                        <tr 
                                            key={driver.id}
                                            className="border-b hover:bg-gray-50 transition-colors"
                                            variants={itemVariants}
                                        >
                                            <td className="p-4 font-medium text-gray-900">{driver.driverName}</td>
                                            <td className="p-4 text-gray-600">{driver.driverPhone}</td>
                                            <td className="p-4 text-gray-600">{driver.location}</td>
                                            <td className="p-4 text-center text-gray-600">{getDriverTripCount(driver.id)}</td>
                                            <td className="p-4 text-center text-gray-600">
                                                {driver.totalEarnings ? `${driver.totalEarnings.toLocaleString()} USD` : '0 USD'}
                                            </td>
                                            <td className="p-4 text-center text-gray-600">
                                                {(() => {
                                                    const lastTripDate = getDriverLastTripDate(driver.id);
                                                    return lastTripDate ? lastTripDate.toLocaleDateString('en-US') : 'No trips yet';
                                                })()}
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`px-3 py-1 text-xs rounded-full font-semibold ${
                                                    driver.status === 'active' 
                                                        ? 'bg-green-100 text-green-800' 
                                                        : 'bg-red-100 text-red-800'
                                                }`}>
                                                    {driver.status === 'active' ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => handleEdit(driver)}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit Driver"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(driver.id)}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete Driver"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            
                            {filteredDrivers.length === 0 && (
                                <div className="text-center py-12 text-gray-500">
                                    <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                    <p className="text-lg font-medium mb-2">No drivers found</p>
                                    <p className="text-sm">Add your first driver to get started</p>
                                </div>
                            )}
                        </div>
                    )}
                </SimpleCard>

                {/* Add/Edit Modal */}
                <>
                    {isModalOpen && (
                        <div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
                        >
                            <div
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                className="bg-white rounded-lg p-6 w-full max-w-md mx-4"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <h2 className="text-xl font-bold mb-4">
                                    {editingDriver ? 'Edit Driver' : 'Add New Driver'}
                                </h2>
                                
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Driver Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="driverName"
                                            value={formData.driverName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="Enter driver name"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Phone <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="tel"
                                            name="driverPhone"
                                            value={formData.driverPhone}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="Enter phone number"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Location <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="Enter location"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Status
                                        </label>
                                        <select
                                            name="status"
                                            value={formData.status}
                                            onChange={handleInputChange}
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        >
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Notes
                                        </label>
                                        <textarea
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleInputChange}
                                            rows="3"
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="Additional notes (optional)"
                                        />
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <SimpleButton
                                            type="button"
                                            onClick={closeModal}
                                            variant="outline"
                                        >
                                            Cancel
                                        </SimpleButton>
                                        <SimpleButton
                                            type="submit"
                                            variant="primary"
                                        >
                                            {editingDriver ? 'Update' : 'Add'}
                                        </SimpleButton>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </>
            </div>
        </div>
    );
}
