import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, updateDoc, doc, deleteDoc, orderBy, writeBatch } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { DownloadIcon, PlusCircleIcon, ArrowLeftIcon } from '../components/Icons';
import StatusSelector from '../components/StatusSelector';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import { Package, MapPin, TrashIcon, LinkIcon, Search } from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Link, useNavigate } from 'react-router-dom';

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
    if (shipment.transferFeePaymentMethod === 'collect') {
        const transferVal = parseFloat(shipment.transferFee) || 0;
        if (transferVal > 0) {
            const currency = shipment.transferFeeCurrency || 'USD';
            totals[currency] = (totals[currency] || 0) + transferVal;
        }
    }
    const totalStrings = Object.entries(totals).map(([currency, amount]) => {
        if (currency === 'undefined') return null;
        return `${amount.toLocaleString()} ${currency}`;
    });
    return totalStrings.filter(Boolean).join(' + ') || '0 USD';
};

export default function ShipmentsManagementPage() {
    const [shipments, setShipments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [copySuccess, setCopySuccess] = useState('');
    const [vehicles, setVehicles] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    
    const navigate = useNavigate();

    useEffect(() => {
        setIsLoading(true);
        const shipmentsCollection = collection(db, 'shipments');
        const q = query(shipmentsCollection, orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const shipmentsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().createdAt?.toDate().toLocaleDateString('en-CA') || 'Not Specified'
            }));
            setShipments(shipmentsData);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // Fetch vehicles
    useEffect(() => {
        const vehiclesCollection = collection(db, 'vehicles');
        const unsubscribe = onSnapshot(vehiclesCollection, (snapshot) => {
            const vehiclesData = snapshot.docs.map(doc => ({ 
                id: doc.id, 
                ...doc.data() 
            }));
            setVehicles(vehiclesData);
        });
        return () => unsubscribe();
    }, []);


    const handleStatusChange = async (shipmentId, newStatus) => {
        const shipmentRef = doc(db, 'shipments', shipmentId);
        try {
            await updateDoc(shipmentRef, { status: newStatus });
        } catch (error) {
            console.error("Error updating status: ", error);
            alert('Error updating status');
        }
    };

    const handleDeleteShipment = async (shipmentId) => {
        if (window.confirm('Are you sure you want to delete this shipment?')) {
            try {
                await deleteDoc(doc(db, 'shipments', shipmentId));
            } catch (error) {
                console.error("Error deleting shipment: ", error);
                alert('Error deleting shipment');
            }
        }
    };

    const handleCopyLink = (shipmentId) => {
        const link = `${window.location.origin}/track/${shipmentId}`;
        navigator.clipboard.writeText(link);
        setCopySuccess(shipmentId);
        setTimeout(() => setCopySuccess(''), 2000);
    };

    // Filter shipments based on search term
    const filteredShipments = shipments.filter(shipment => {
        if (!searchTerm) return true;
        
        const searchLower = searchTerm.toLowerCase();
        const shipmentId = (shipment.shipmentId || '').toLowerCase();
        const customerName = (shipment.customerName || '').toLowerCase();
        const senderName = (shipment.senderName || '').toLowerCase();
        const recipientPhone = (shipment.recipientPhone || '').toLowerCase();
        const senderPhone = (shipment.senderPhone || '').toLowerCase();
        const city = (shipment.city || '').toLowerCase();
        const status = (shipment.status || '').toLowerCase();
        
        return shipmentId.includes(searchLower) || 
               customerName.includes(searchLower) || 
               senderName.includes(searchLower) || 
               recipientPhone.includes(searchLower) || 
               senderPhone.includes(searchLower) || 
               city.includes(searchLower) || 
               status.includes(searchLower);
    });

    const handleExport = async () => {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Shipments Report');

        // Simple title
        worksheet.getCell('A1').value = 'Shipments Report';
        worksheet.getCell('A1').font = { bold: true, size: 14 };
        worksheet.addRow([]);

        // Simple headers
        worksheet.getCell('A3').value = 'Shipment ID';
        worksheet.getCell('B3').value = 'Customer';
        worksheet.getCell('C3').value = 'City';
        worksheet.getCell('D3').value = 'Status';
        worksheet.getCell('E3').value = 'Date';
        worksheet.getCell('F3').value = 'Amount';
        worksheet.getCell('A3').font = { bold: true };
        worksheet.getCell('B3').font = { bold: true };
        worksheet.getCell('C3').font = { bold: true };
        worksheet.getCell('D3').font = { bold: true };
        worksheet.getCell('E3').font = { bold: true };
        worksheet.getCell('F3').font = { bold: true };

        // Add shipment data
        filteredShipments.forEach((shipment, index) => {
            const row = 4 + index;
            worksheet.getCell(`A${row}`).value = shipment.shipmentId;
            worksheet.getCell(`B${row}`).value = shipment.customerName;
            worksheet.getCell(`C${row}`).value = shipment.city;
            worksheet.getCell(`D${row}`).value = shipment.status;
            worksheet.getCell(`E${row}`).value = shipment.date;
            worksheet.getCell(`F${row}`).value = formatMultiCurrency(shipment);
        });

        // Simple summary at the bottom
        const summaryRow = 5 + filteredShipments.length;
        worksheet.getCell(`A${summaryRow}`).value = 'Total Shipments:';
        worksheet.getCell(`B${summaryRow}`).value = filteredShipments.length;
        worksheet.getCell(`A${summaryRow}`).font = { bold: true };

        // Auto-fit columns
        worksheet.columns.forEach(column => {
            column.width = 15;
        });

        workbook.xlsx.writeBuffer().then((buffer) => {
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const today = new Date().toISOString().split('T')[0];
            saveAs(blob, `Shipments_${today}.xlsx`);
        });
    };


    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-full mx-auto">
                {/* Header */}
                <div className="mb-8">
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
                            <h1 className="text-3xl font-bold gradient-text">Shipments Management</h1>
                        </div>
                        <div className="flex items-center gap-3">
                            <SimpleButton
                                onClick={handleExport}
                                variant="primary"
                                icon={DownloadIcon}
                            >
                                Export Excel
                            </SimpleButton>
                            <SimpleButton
                                onClick={() => navigate('/add-shipment')}
                                variant="primary"
                                icon={PlusCircleIcon}
                            >
                                Add New Shipment
                            </SimpleButton>
                        </div>
                    </div>
                    
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                                <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-gray-400" />
                        </div>
                                    <input
                                        type="text"
                            placeholder="Search by ID (e.g., SHP-123), customer name, phone, or city..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full py-3 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                        />
                    </div>
                </div>

                {/* Shipments Table */}
                <SimpleCard className="overflow-hidden" delay={1}>
                    {isLoading ? (
                        <div className="p-20 text-center">
                            <SimpleLoader 
                                type="ring" 
                                size="xl" 
                                color="indigo" 
                                text="Loading shipments..."
                            />
                        </div>
                    ) : (
                        <>
                            {/* Mobile View */}
                            <div className="md:hidden">
                                <div className="p-4 space-y-4">
                                        {filteredShipments.map((shipment, index) => (
                                            <div
                                                key={shipment.id}
                                                className="bg-white/80 backdrop-blur-sm p-4 rounded-xl shadow-sm border border-gray-200"
                                            >
                                                <div className="flex justify-between items-center mb-3">
                                                    <span className="font-bold text-indigo-600 text-lg">{shipment.shipmentId}</span>
                                                    <span className="text-sm text-gray-500">{shipment.date}</span>
                                                </div>
                                                <div className="mb-3">
                                                    <p className="font-semibold text-gray-800">{shipment.customerName}</p>
                                                    <p className="text-sm text-gray-600 flex items-center gap-1">
                                                        <MapPin className="w-4 h-4" />
                                                        {shipment.city}
                                                    </p>
                                                </div>
                                                <div className="flex justify-between items-center mb-3">
                                                    <span className="font-semibold text-gray-700">
                                                         Amount: {formatMultiCurrency(shipment)}
                                                    </span>
                                                    <StatusSelector 
                                                        currentStatus={shipment.status} 
                                                        onStatusChange={(newStatus) => handleStatusChange(shipment.id, newStatus)} 
                                                    />
                                                </div>
                                                <div className="flex items-center justify-end gap-3 border-t pt-3">
                                                    <SimpleButton
                                                        onClick={() => navigate(`/edit-shipment/${shipment.id}`)}
                                                        variant="outline"
                                                        size="sm"
                                                        icon={Package}
                                                        className="text-blue-600 border-blue-600 hover:bg-blue-600 hover:text-white"
                                                        title="View/Edit Shipment"
                                                    />
                                                    <SimpleButton
                                                        onClick={() => handleCopyLink(shipment.shipmentId)}
                                                        variant="outline"
                                                        size="sm"
                                                        icon={LinkIcon}
                                                        title="Copy Tracking Link"
                                                    />
                                                    <SimpleButton
                                                        onClick={() => handleDeleteShipment(shipment.id)}
                                                        variant="outline"
                                                        size="sm"
                                                        icon={TrashIcon}
                                                        className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                                                        title="Delete Shipment"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Desktop View */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-sm text-right">
                                    <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                                        <tr>
                                            <th className="p-4 font-semibold">Shipment Number</th>
                                            <th className="p-4 font-semibold">Customer</th>
                                            <th className="p-4 font-semibold">City</th>
                                            <th className="p-4 font-semibold">Goods Value</th>
                                            <th className="p-4 font-semibold">Collectible Amount</th>
                                            <th className="p-4 font-semibold">Date</th>
                                            <th className="p-4 font-semibold">Status</th>
                                            <th className="p-4 font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                            {filteredShipments.map((shipment, index) => (
                                                <tr
                                                    key={shipment.id}
                                                    className="hover:bg-gray-50/80 backdrop-blur-sm transition-colors duration-200"
                                                >
                                                    <td className="p-4 font-medium text-gray-900">{shipment.shipmentId}</td>
                                                    <td className="p-4">{shipment.customerName}</td>
                                                    <td className="p-4">{shipment.city}</td>
                                                    <td className="p-4">{`${shipment.goodsValue || 0} ${shipment.goodsCurrency || ''}`}</td>
                                                    <td className="p-4 font-semibold">{formatMultiCurrency(shipment)}</td>
                                                    <td className="p-4">{shipment.date}</td>
                                                    <td className="p-4">
                                                        <StatusSelector 
                                                            currentStatus={shipment.status} 
                                                            onStatusChange={(newStatus) => handleStatusChange(shipment.id, newStatus)}
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-2">
                                                            <SimpleButton
                                                                onClick={() => navigate(`/edit-shipment/${shipment.id}`)}
                                                                variant="outline"
                                                                size="sm"
                                                                icon={Package}
                                                                className="text-blue-600 border-blue-600 hover:bg-blue-600 hover:text-white"
                                                                title="View/Edit Shipment"
                                                            />
                                                            <SimpleButton
                                                                onClick={() => handleCopyLink(shipment.shipmentId)}
                                                                variant="outline"
                                                                size="sm"
                                                                icon={LinkIcon}
                                                                title="Copy Tracking Link"
                                                            />
                                                            <SimpleButton
                                                                onClick={() => handleDeleteShipment(shipment.id)}
                                                                variant="outline"
                                                                size="sm"
                                                                icon={TrashIcon}
                                                                className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                                                                title="Delete Shipment"
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                    
                    {filteredShipments.length === 0 && !isLoading && (
                        <div className="text-center py-20">
                            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-500 text-lg">No shipments found matching your criteria</p>
                        </div>
                    )}
                </SimpleCard>
                        </div>
        </div>
    );
} 