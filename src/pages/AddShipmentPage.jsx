import { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc, getDocs, query, where, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { ArrowLeftIcon } from '../components/Icons';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import ShipmentForm from '../components/ShipmentForm';
import { useNavigate, useParams } from 'react-router-dom';

export default function AddShipmentPage() {
    const navigate = useNavigate();
    const { shipmentId } = useParams();
    const [isLoading, setIsLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        shipmentId: `SHP-${crypto.randomUUID().split('-')[0].toUpperCase()}`,
        customerName: '',
        recipientPhone: '',
        senderName: '',
        senderPhone: '',
        city: '',
        parcelType: '',
        weight: '',
        parcelCount: '',
        goodsValue: '',
        goodsCurrency: 'USD',
        shippingFee: '',
        shippingFeeCurrency: 'USD',
        shippingFeePaymentMethod: 'collect',
        transferFee: '',
        transferFeeCurrency: 'USD',
        transferFeePaymentMethod: 'collect',
        internalTransferFee: '',
        internalTransferFeeCurrency: 'USD',
        notes: ''
    });
    const [customers, setCustomers] = useState([]);

    // Check if we're editing an existing shipment
    useEffect(() => {
        const checkIfEditing = async () => {
            if (shipmentId) {
                setIsEditing(true);
                try {
                    const shipmentDoc = await getDoc(doc(db, 'shipments', shipmentId));
                    if (shipmentDoc.exists()) {
                        const shipmentData = shipmentDoc.data();
                        setFormData({
                            shipmentId: shipmentData.shipmentId || '',
                            customerName: shipmentData.customerName || '',
                            recipientPhone: shipmentData.recipientPhone || '',
                            senderName: shipmentData.senderName || '',
                            senderPhone: shipmentData.senderPhone || '',
                            city: shipmentData.city || '',
                            parcelType: shipmentData.parcelType || '',
                            weight: shipmentData.weight || '',
                            parcelCount: shipmentData.parcelCount || '',
                            goodsValue: shipmentData.goodsValue || '',
                            goodsCurrency: shipmentData.goodsCurrency || 'USD',
                            shippingFee: shipmentData.shippingFee || '',
                            shippingFeeCurrency: shipmentData.shippingFeeCurrency || 'USD',
                            shippingFeePaymentMethod: shipmentData.shippingFeePaymentMethod || 'collect',
                            transferFee: shipmentData.transferFee || '',
                            transferFeeCurrency: shipmentData.transferFeeCurrency || 'USD',
                            transferFeePaymentMethod: shipmentData.transferFeePaymentMethod || 'collect',
                            internalTransferFee: shipmentData.internalTransferFee || '',
                            internalTransferFeeCurrency: shipmentData.internalTransferFeeCurrency || 'USD',
                            notes: shipmentData.notes || ''
                        });
                    }
                } catch (error) {
                    console.error('Error fetching shipment:', error);
                }
            } else {
                // Generate new shipment ID for new shipments
                setFormData(prev => ({
                    ...prev,
                    shipmentId: `SHP-${crypto.randomUUID().split('-')[0].toUpperCase()}`
                }));
            }
        };

        checkIfEditing();
    }, [shipmentId]);

    // Fetch registered customers
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const snapshot = await getDocs(collection(db, 'customers'));
                const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                setCustomers(list);
            } catch (err) {
                console.error('Error fetching customers:', err);
            }
        };
        fetchCustomers();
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
        setIsLoading(true);

        try {
            const shipmentData = {
                ...formData,
                status: 'pending',
                goodsValue: parseFloat(formData.goodsValue) || 0,
                shippingFee: parseFloat(formData.shippingFee) || 0,
                transferFee: parseFloat(formData.transferFee) || 0,
                internalTransferFee: parseFloat(formData.internalTransferFee) || 0,
                weight: parseFloat(formData.weight) || 0,
                parcelCount: parseInt(formData.parcelCount) || 1
            };

            // Upsert customers for new entries
            const upsertCustomer = async (name, phone, type) => {
                if (!name || !phone) return;
                try {
                    const q = query(collection(db, 'customers'), where('phone', '==', phone));
                    const snap = await getDocs(q);
                    if (!snap.empty) {
                        const docRef = snap.docs[0].ref;
                        const existing = snap.docs[0].data();
                        let newType = existing.type || type;
                        if (existing.type && existing.type !== type && existing.type !== 'both') {
                            newType = 'both';
                        }
                        await updateDoc(docRef, { name, phone, type: newType, updatedAt: serverTimestamp() });
                    } else {
                        const newRef = doc(collection(db, 'customers'));
                        await setDoc(newRef, { name, phone, type, createdAt: serverTimestamp() });
                    }
                } catch (err) {
                    console.error('Error upserting customer:', err);
                }
            };

            // Always create/update customers
            await upsertCustomer(formData.customerName, formData.recipientPhone, 'receiver');
            await upsertCustomer(formData.senderName, formData.senderPhone, 'sender');

            if (isEditing) {
                // Update existing shipment
                await updateDoc(doc(db, 'shipments', shipmentId), {
                    ...shipmentData,
                    updatedAt: serverTimestamp()
                });
                alert('Shipment updated successfully!');
            } else {
                // Add new shipment
                shipmentData.createdAt = serverTimestamp();
                await addDoc(collection(db, 'shipments'), shipmentData);
                alert('Shipment added successfully!');
            }
            
            navigate('/shipments');
        } catch (error) {
            console.error('Error saving shipment:', error);
            alert(`Error ${isEditing ? 'updating' : 'adding'} shipment. Please try again.`);
        } finally {
            setIsLoading(false);
        }
    };



    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8" >
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <SimpleButton
                                onClick={() => navigate('/shipments')}
                                variant="outline"
                                icon={ArrowLeftIcon}
                                size="sm"
                            >
                                Back to Shipments
                            </SimpleButton>
                            <h1 className="text-3xl font-bold gradient-text">
                                {isEditing ? 'Edit Shipment' : 'Add New Shipment'}
                            </h1>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <SimpleCard className="p-8" delay={1}>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Basic Information */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Basic Information</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Shipment Number</label>
                                    <input
                                        type="text"
                                        name="shipmentId"
                                        value={formData.shipmentId}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Shipment Number"
                                        readOnly
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Parcel Type</label>
                                    <input
                                        type="text"
                                        name="parcelType"
                                        value={formData.parcelType}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Enter parcel type"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Customer Information */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Customer Information</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Customer Name</label>
                                        <input
                                            type="text"
                                            name="customerName"
                                            value={formData.customerName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                            placeholder="Customer Name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                                        <input
                                            type="tel"
                                            name="recipientPhone"
                                            value={formData.recipientPhone}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                            placeholder="Phone Number"
                                        />
                                    </div>
                                </div>
                        </div>

                        {/* Sender Information */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Sender Information</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Sender Name</label>
                                        <input
                                            type="text"
                                            name="senderName"
                                            value={formData.senderName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                            placeholder="Sender Name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                                        <input
                                            type="tel"
                                            name="senderPhone"
                                            value={formData.senderPhone}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                            placeholder="Phone Number"
                                        />
                                    </div>
                                </div>
                        </div>

                        {/* Location and Package Details */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Location and Package Details</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                                    <select
                                        name="city"
                                        value={formData.city}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                    >
                                        <option value="">Select City</option>
                                        <option value="Nicosia">Nicosia</option>
                                        <option value="Famagusta">Famagusta</option>
                                        <option value="Kyrenia">Kyrenia</option>
                                        <option value="Morphou">Morphou</option>
                                        <option value="Iskele">Iskele</option>
                                        <option value="Lefke">Lefke</option>
                                        <option value="Güzelyurt">Güzelyurt</option>
                                        <option value="Dipkarpaz">Dipkarpaz</option>
                                        <option value="Bogaz">Bogaz</option>
                                        <option value="Akdogan">Akdogan</option>
                                        <option value="Ercan">Ercan</option>
                                        <option value="Karpaz">Karpaz</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Weight (Kg)</label>
                                    <input
                                        type="number"
                                        name="weight"
                                        value={formData.weight}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Weight in kg"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Parcel Count</label>
                                    <input
                                        type="number"
                                        name="parcelCount"
                                        value={formData.parcelCount}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Parcel Count"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Financial Information */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Financial Information</h2>
                            
                            {/* Goods Value */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Goods Value</label>
                                    <input
                                        type="number"
                                        name="goodsValue"
                                        value={formData.goodsValue}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Goods Value"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                                    <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                                        USD
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Fee */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Fee</label>
                                    <input
                                        type="number"
                                        name="shippingFee"
                                        value={formData.shippingFee}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Shipping Fee"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                                    <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                                        USD
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                                    <select
                                        name="shippingFeePaymentMethod"
                                        value={formData.shippingFeePaymentMethod}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                    >
                                        <option value="collect">Collect</option>
                                        <option value="prepaid">Prepaid</option>
                                    </select>
                                </div>
                            </div>

                            {/* Transfer Fee */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Transfer Fee</label>
                                    <input
                                        type="number"
                                        name="transferFee"
                                        value={formData.transferFee}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Transfer Fee"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                                    <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                                        USD
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                                    <select
                                        name="transferFeePaymentMethod"
                                        value={formData.transferFeePaymentMethod}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                    >
                                        <option value="collect">Collect</option>
                                        <option value="prepaid">Prepaid</option>
                                    </select>
                                </div>
                            </div>

                            {/* Internal Transfer Fee */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Internal Transfer Fee</label>
                                    <input
                                        type="number"
                                        name="internalTransferFee"
                                        value={formData.internalTransferFee}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                        placeholder="Internal Transfer Fee"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                                    <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                                        USD
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Notes */}
                        <div >
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Additional Notes</h2>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleInputChange}
                                    rows={4}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                    placeholder="Any additional notes..."
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div  className="flex justify-end gap-4 pt-6 border-t">
                            <SimpleButton
                                type="button"
                                onClick={() => navigate('/shipments')}
                                variant="outline"
                            >
                                Cancel
                            </SimpleButton>
                            <SimpleButton
                                type="submit"
                                variant="primary"
                                loading={isLoading}
                            >
                                {isLoading ? `${isEditing ? 'Updating' : 'Adding'}...` : `${isEditing ? 'Update Shipment' : 'Add Shipment'}`}
                            </SimpleButton>
                        </div>
                    </form>
                </SimpleCard>
            </div>
        </div>
    );
}