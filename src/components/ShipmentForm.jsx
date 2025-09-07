import { useState, useEffect } from 'react';
import SimpleButton from './SimpleButton';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function ShipmentForm({ onSubmit, initialData = null, isLoading = false }) {
    const [formData, setFormData] = useState(initialData || {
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
    const [customerType, setCustomerType] = useState('new');
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [recipientRole, setRecipientRole] = useState('receiver');
    const [recipientExistingRole, setRecipientExistingRole] = useState('receiver');
    const [senderType, setSenderType] = useState('new');
    const [selectedSender, setSelectedSender] = useState('');
    const [senderRole, setSenderRole] = useState('sender');
    const [senderExistingRole, setSenderExistingRole] = useState('sender');

    // Generate new shipment ID if not provided in initialData
    useEffect(() => {
        if (!initialData?.shipmentId) {
            setFormData(prev => ({
                ...prev,
                shipmentId: `SHP-${crypto.randomUUID().split('-')[0].toUpperCase()}`
            }));
        }
    }, [initialData]);

    // Fetch registered customers
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const customersSnapshot = await getDocs(collection(db, 'customers'));
                const list = customersSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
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

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(formData);
    };

    const handleCustomerTypeChange = (type) => {
        setCustomerType(type);
        if (type === 'new') {
            setSelectedCustomer('');
            setFormData(prev => ({ ...prev, customerName: '', recipientPhone: '' }));
        }
    };

    const handleCustomerSelect = (customerId) => {
        setSelectedCustomer(customerId);
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
            setFormData(prev => ({
                ...prev,
                customerName: customer.name || '',
                recipientPhone: customer.phone || ''
            }));
        }
    };

    const handleSenderTypeChange = (type) => {
        setSenderType(type);
        if (type === 'new') {
            setSelectedSender('');
            setFormData(prev => ({ ...prev, senderName: '', senderPhone: '' }));
        }
    };

    const handleSenderSelect = (customerId) => {
        setSelectedSender(customerId);
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
            setFormData(prev => ({
                ...prev,
                senderName: customer.name || '',
                senderPhone: customer.phone || ''
            }));
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div>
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
            <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Recipient Information</h2>
                <div className="mb-3 flex gap-6 items-center">
                    <label className="flex items-center gap-2">
                        <input type="radio" name="customerType" value="new" checked={customerType === 'new'} onChange={(e) => handleCustomerTypeChange(e.target.value)} />
                        New Customer
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="radio" name="customerType" value="existing" checked={customerType === 'existing'} onChange={(e) => handleCustomerTypeChange(e.target.value)} />
                        Registered Customer
                    </label>
                </div>

                {customerType === 'existing' ? (
                    <div className="grid grid-cols-1 gap-4">
                        <div className="flex gap-6 items-center">
                            <label className="flex items-center gap-2">
                                <input type="radio" name="recipientExistingRole" value="receiver" checked={recipientExistingRole === 'receiver'} onChange={(e) => setRecipientExistingRole(e.target.value)} />
                                Receiver
                            </label>
                            <label className="flex items-center gap-2">
                                <input type="radio" name="recipientExistingRole" value="sender" checked={recipientExistingRole === 'sender'} onChange={(e) => setRecipientExistingRole(e.target.value)} />
                                Sender
                            </label>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Select Customer</label>
                            <select
                                value={selectedCustomer}
                                onChange={(e) => handleCustomerSelect(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                            >
                                <option value="">Select customer...</option>
                                {customers
                                    .filter(c => {
                                        if (recipientExistingRole === 'receiver') return c.type === 'receiver' || c.type === 'both';
                                        return c.type === 'sender' || c.type === 'both';
                                    })
                                    .map(c => (
                                        <option key={c.id} value={c.id}>{c.name} - {c.phone}{c.type ? ` (${c.type === 'sender' ? 'Sender' : c.type === 'receiver' ? 'Receiver' : 'Both'})` : ''}</option>
                                    ))}
                            </select>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Customer Type</label>
                            <div className="flex gap-6 items-center">
                                <label className="flex items-center gap-2">
                                    <input type="radio" name="recipientRole" value="receiver" checked={recipientRole === 'receiver'} onChange={(e) => setRecipientRole(e.target.value)} />
                                    Receiver
                                </label>
                                <label className="flex items-center gap-2">
                                    <input type="radio" name="recipientRole" value="sender" checked={recipientRole === 'sender'} onChange={(e) => setRecipientRole(e.target.value)} />
                                    Sender
                                </label>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Name</label>
                            <input
                                type="text"
                                name="customerName"
                                value={formData.customerName}
                                onChange={handleInputChange}
                                required
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                placeholder="Recipient Name"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Phone</label>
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
                )}
            </div>

            {/* Sender Information */}
            <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Sender Information</h2>
                <div className="mb-3 flex gap-6 items-center">
                    <label className="flex items-center gap-2">
                        <input type="radio" name="senderType" value="new" checked={senderType === 'new'} onChange={(e) => handleSenderTypeChange(e.target.value)} />
                        New Customer
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="radio" name="senderType" value="existing" checked={senderType === 'existing'} onChange={(e) => handleSenderTypeChange(e.target.value)} />
                        Registered Customer
                    </label>
                </div>

                {senderType === 'existing' ? (
                    <div className="grid grid-cols-1 gap-4">
                        <div className="flex gap-6 items-center">
                            <label className="flex items-center gap-2">
                                <input type="radio" name="senderExistingRole" value="sender" checked={senderExistingRole === 'sender'} onChange={(e) => setSenderExistingRole(e.target.value)} />
                                Sender
                            </label>
                            <label className="flex items-center gap-2">
                                <input type="radio" name="senderExistingRole" value="receiver" checked={senderExistingRole === 'receiver'} onChange={(e) => setSenderExistingRole(e.target.value)} />
                                Receiver
                            </label>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Select Sender</label>
                            <select
                                value={selectedSender}
                                onChange={(e) => handleSenderSelect(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                            >
                                <option value="">Select sender...</option>
                                {customers
                                    .filter(c => {
                                        if (senderExistingRole === 'sender') return c.type === 'sender' || c.type === 'both';
                                        return c.type === 'receiver' || c.type === 'both';
                                    })
                                    .map(c => (
                                        <option key={c.id} value={c.id}>{c.name} - {c.phone}{c.type ? ` (${c.type === 'sender' ? 'Sender' : c.type === 'receiver' ? 'Receiver' : 'Both'})` : ''}</option>
                                    ))}
                            </select>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Customer Type</label>
                            <div className="flex gap-6 items-center">
                                <label className="flex items-center gap-2">
                                    <input type="radio" name="senderRole" value="sender" checked={senderRole === 'sender'} onChange={(e) => setSenderRole(e.target.value)} />
                                    Sender
                                </label>
                                <label className="flex items-center gap-2">
                                    <input type="radio" name="senderRole" value="receiver" checked={senderRole === 'receiver'} onChange={(e) => setSenderRole(e.target.value)} />
                                    Receiver
                                </label>
                            </div>
                        </div>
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
                            <label className="block text-sm font-medium text-gray-700 mb-2">Sender Phone</label>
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
                )}
            </div>

            {/* Location and Package Details */}
            <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Location and Parcel Details</h2>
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
                            <option value="Eskale">Eskale</option>
                            <option value="Lefka">Lefka</option>
                            <option value="Guzelyurt">Guzelyurt</option>
                            <option value="Dipkarpaz">Dipkarpaz</option>
                            <option value="Bogaz">Bogaz</option>
                            <option value="Akdogan">Akdogan</option>
                            <option value="Arkan">Arkan</option>
                            <option value="Karpaz">Karpaz</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
                        <input
                            type="number"
                            name="weight"
                            value={formData.weight}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                            placeholder="Weight in kilograms"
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
                            placeholder="Number of parcels"
                        />
                    </div>
                </div>
            </div>

            {/* Financial Information */}
            <div>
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
                            placeholder="Goods value"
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
                            placeholder="Shipping fee"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                        <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                            USD
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Payment Method</label>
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

                {/* Hwala Fee */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Transfer Fee</label>
                        <input
                            type="number"
                            name="transferFee"
                            value={formData.transferFee}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                            placeholder="Transfer fee"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                        <div className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700">
                            USD
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Transfer Payment Method</label>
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
                            placeholder="Internal transfer fee"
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
            <div>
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
            <div className="flex justify-end gap-4 pt-6 border-t">
                <SimpleButton
                    type="submit"
                    variant="primary"
                    loading={isLoading}
                >
                    {isLoading ? 'Adding...' : 'Add Shipment'}
                </SimpleButton>
            </div>
        </form>
    );
} 