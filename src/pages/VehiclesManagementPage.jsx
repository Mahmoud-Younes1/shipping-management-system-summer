import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { ArrowLeftIcon, PlusCircleIcon } from '../components/Icons';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import { Truck, Edit, Trash2, Car } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function VehiclesManagementPage() {
    const navigate = useNavigate();
    const [vehicles, setVehicles] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [formData, setFormData] = useState({
        vehicleNumber: '',
        vehicleType: '',
        ownerName: '',
        ownerPhone: '',
        capacity: '',
        status: 'active',
        notes: ''
    });

    useEffect(() => {
        setIsLoading(true);
        const vehiclesCollection = collection(db, 'vehicles');
        const unsubscribe = onSnapshot(vehiclesCollection, (snapshot) => {
            const vehiclesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setVehicles(vehiclesData);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            if (editingVehicle) {
                // Update existing vehicle
                await updateDoc(doc(db, 'vehicles', editingVehicle.id), {
                    ...formData,
                    capacity: parseFloat(formData.capacity) || 0,
                    updatedAt: new Date()
                });
                alert('Vehicle updated successfully!');
            } else {
                // Add new vehicle
                await addDoc(collection(db, 'vehicles'), {
                    ...formData,
                    capacity: parseFloat(formData.capacity) || 0,
                    createdAt: new Date()
                });
                alert('Vehicle added successfully!');
            }
            
            // Reset form and close modal
            setFormData({
                vehicleNumber: '',
                vehicleType: '',
                ownerName: '',
                ownerPhone: '',
                capacity: '',
                status: 'active',
                notes: ''
            });
            setEditingVehicle(null);
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving vehicle:', error);
            alert('Error saving vehicle');
        }
    };

    const handleEdit = (vehicle) => {
        setEditingVehicle(vehicle);
        setFormData({
            vehicleNumber: vehicle.vehicleNumber || '',
            vehicleType: vehicle.vehicleType || '',
            ownerName: vehicle.ownerName || vehicle.driverName || '',
            ownerPhone: vehicle.ownerPhone || vehicle.driverPhone || '',
            capacity: vehicle.capacity || '',
            status: vehicle.status || 'active',
            notes: vehicle.notes || ''
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (vehicleId) => {
        if (window.confirm('Are you sure you want to delete this vehicle?')) {
            try {
                await deleteDoc(doc(db, 'vehicles', vehicleId));
                alert('Vehicle deleted successfully!');
            } catch (error) {
                console.error('Error deleting vehicle:', error);
                alert('Error deleting vehicle');
            }
        }
    };

    const openAddModal = () => {
        setEditingVehicle(null);
        setFormData({
            vehicleNumber: '',
            vehicleType: '',
            driverName: '',
            driverPhone: '',
            capacity: '',
            status: 'active',
            notes: ''
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingVehicle(null);
        setFormData({
            vehicleNumber: '',
            vehicleType: '',
            driverName: '',
            driverPhone: '',
            capacity: '',
            status: 'active',
            notes: ''
        });
    };


    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-full mx-auto">
                {/* Header */}
                <div className="mb-8" >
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
                            <h1 className="text-3xl font-bold gradient-text">Vehicles Management</h1>
                        </div>
                        <SimpleButton
                            onClick={openAddModal}
                            variant="primary"
                            icon={PlusCircleIcon}
                        >
                            Add New Vehicle
                        </SimpleButton>
                    </div>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8" >
                    <SimpleCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">Total Vehicles</p>
                                <p className="text-2xl font-bold text-gray-900">{vehicles.length}</p>
                            </div>
                            <div className="p-3 bg-blue-100 rounded-lg">
                                <Truck className="w-6 h-6 text-blue-600" />
                            </div>
                        </div>
                    </SimpleCard>
                    
                    <SimpleCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">Active Vehicles</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {vehicles.filter(v => v.status === 'active').length}
                                </p>
                            </div>
                            <div className="p-3 bg-green-100 rounded-lg">
                                <Car className="w-6 h-6 text-green-600" />
                            </div>
                        </div>
                    </SimpleCard>
                    
                    <SimpleCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">Inactive Vehicles</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {vehicles.filter(v => v.status === 'inactive').length}
                                </p>
                            </div>
                            <div className="p-3 bg-red-100 rounded-lg">
                                <Truck className="w-6 h-6 text-red-600" />
                            </div>
                        </div>
                    </SimpleCard>
                </div>

                {/* Vehicles List */}
                <SimpleCard className="overflow-hidden">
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
                        <>
                            {/* Mobile View */}
                            <div className="md:hidden">
                                <div className="p-4 space-y-4">
                                    <>
                                        {vehicles.map((vehicle, index) => (
                                            <div
                                                key={vehicle.id}
                                                className="bg-white/80 backdrop-blur-sm p-4 rounded-xl shadow-sm border border-gray-200"
                                            >
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <h3 className="font-bold text-lg text-gray-900">{vehicle.vehicleNumber}</h3>
                                                        <p className="text-sm text-gray-600">{vehicle.vehicleType}</p>
                                                    </div>
                                                    <span className={`px-2 py-1 text-xs rounded-full font-semibold ${
                                                        vehicle.status === 'active' 
                                                            ? 'bg-green-100 text-green-800' 
                                                            : 'bg-red-100 text-red-800'
                                                    }`}>
                                                        {vehicle.status === 'active' ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>
                                                
                                                <div className="space-y-2 mb-4">
                                                    <p className="text-sm"><strong>Owner Name:</strong> {vehicle.ownerName || vehicle.driverName}</p>
                                                    <p className="text-sm"><strong>Owner Phone:</strong> {vehicle.ownerPhone || vehicle.driverPhone}</p>
                                                    <p className="text-sm"><strong>Destination:</strong> {vehicle.destination || 'Not Specified'}</p>
                                                    <p className="text-sm"><strong>Capacity (Tons):</strong> {vehicle.capacity}</p>
                                                </div>
                                                
                                                <div className="flex items-center justify-end gap-2 border-t pt-3">
                                                    <SimpleButton
                                                        onClick={() => handleEdit(vehicle)}
                                                        variant="outline"
                                                        size="sm"
                                                        icon={Edit}
                                                    />
                                                    <SimpleButton
                                                        onClick={() => handleDelete(vehicle.id)}
                                                        variant="outline"
                                                        size="sm"
                                                        icon={Trash2}
                                                        className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </>
                                </div>
                            </div>

                            {/* Desktop View */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-sm text-right">
                                    <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                                        <tr>
                                            <th className="p-4 font-semibold">Vehicle Number</th>
                                            <th className="p-4 font-semibold">Vehicle Type</th>
                                            <th className="p-4 font-semibold">Owner Name</th>
                                            <th className="p-4 font-semibold">Owner Phone</th>
                                            <th className="p-4 font-semibold">Destination</th>
                                            <th className="p-4 font-semibold">Capacity (Tons)</th>
                                            <th className="p-4 font-semibold">Status</th>
                                            <th className="p-4 font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        <>
                                            {vehicles.map((vehicle, index) => (
                                                <tr
                                                    key={vehicle.id}
                                                    className="hover:bg-gray-50/80 backdrop-blur-sm transition-colors duration-200"
                                                >
                                                    <td className="p-4 font-medium text-gray-900">{vehicle.vehicleNumber}</td>
                                                    <td className="p-4">{vehicle.vehicleType}</td>
                                                    <td className="p-4">{vehicle.ownerName || vehicle.driverName}</td>
                                                    <td className="p-4">{vehicle.ownerPhone || vehicle.driverPhone}</td>
                                                    <td className="p-4">{vehicle.destination || '-'}</td>
                                                    <td className="p-4">{vehicle.capacity}</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-1 text-xs rounded-full font-semibold ${
                                                            vehicle.status === 'active' 
                                                                ? 'bg-green-100 text-green-800' 
                                                                : 'bg-red-100 text-red-800'
                                                        }`}>
                                                            {vehicle.status === 'active' ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-2">
                                                            <SimpleButton
                                                                onClick={() => handleEdit(vehicle)}
                                                                variant="outline"
                                                                size="sm"
                                                                icon={Edit}
                                                            />
                                                            <SimpleButton
                                                                onClick={() => handleDelete(vehicle.id)}
                                                                variant="outline"
                                                                size="sm"
                                                                icon={Trash2}
                                                                className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </>
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                    
                    {vehicles.length === 0 && !isLoading && (
                        <div 
                            className="text-center py-20"
                        >
                            <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-500 text-lg">No vehicles found</p>
                        </div>
                    )}
                </SimpleCard>
            </div>

            {/* Add/Edit Modal */}
            <>
                {isModalOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div
                            className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">
                                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
                            </h2>
                            
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Number</label>
                                        <input
                                            type="text"
                                            name="vehicleNumber"
                                            value={formData.vehicleNumber}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            placeholder="Enter vehicle number"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
                                        <input
                                            type="text"
                                            name="vehicleType"
                                            value={formData.vehicleType}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            placeholder="Enter vehicle type"
                                        />
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Owner Name</label>
                                        <input
                                            type="text"
                                            name="ownerName"
                                            value={formData.ownerName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            placeholder="Enter owner name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Owner Phone</label>
                                        <input
                                            type="tel"
                                            name="ownerPhone"
                                            value={formData.ownerPhone}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            placeholder="Enter owner phone"
                                        />
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Capacity (Tons)</label>
                                        <input
                                            type="number"
                                            name="capacity"
                                            value={formData.capacity}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            placeholder="Enter capacity in tons"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                        <select
                                            name="status"
                                            value={formData.status}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                        >
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </select>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Additional Notes</label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleInputChange}
                                        rows={3}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Any additional notes about the vehicle..."
                                    />
                                </div>
                                
                                <div className="flex justify-end gap-4 pt-6 border-t">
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
                                        {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
                                    </SimpleButton>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </>
        </div>
    );
}         