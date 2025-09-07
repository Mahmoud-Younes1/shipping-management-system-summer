import React, { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, getDocs, documentId, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { format } from 'date-fns';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { DownloadIcon, ArrowLeftIcon } from '../components/Icons';
import { useParams, Link, useNavigate } from 'react-router-dom';
import StatusSelector from '../components/StatusSelector';
import SimpleButton from '../components/SimpleButton';

const getCollectibleAmount = (shipment) => {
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
    return totals;
};

export default function TripDetailsPage() {
    const { tripId } = useParams();
    const [trip, setTrip] = useState(null);
    const [shipments, setShipments] = useState([]);
    const [dispatchedBranchItems, setDispatchedBranchItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [expenses, setExpenses] = useState({
        vehicleRental: 0,
        driverCommissionValue: 0,
        driverCommissionType: 'fixed',
        expense1_name: '',
        expense1_value: 0,
        expense2_name: '',
        expense2_value: 0,
    });
    
    const calculateTotalShippingFees = () => {
        const totals = {};
        shipments.forEach(shipment => {
            if (shipment.shippingFeePaymentMethod === 'collect') {
                const shippingVal = parseFloat(shipment.shippingFee) || 0;
                if (shippingVal > 0) {
                    const currency = shipment.shippingFeeCurrency || 'USD';
                    totals[currency] = (totals[currency] || 0) + shippingVal;
                }
            }
        });
        return totals;
    };
    
    const calculateDriverCommission = () => {
        if (expenses.driverCommissionType !== 'percentage') {
            return expenses.driverCommissionValue;
        }
        
        const totalShippingFees = calculateTotalShippingFees();
        const percentage = parseFloat(expenses.driverCommissionValue) || 0;
        
        const usdTotal = totalShippingFees.USD || 0;
        return (usdTotal * percentage) / 100;
    };

    const calculateStationDriverCommission = (station) => {
        const totalShippingFees = calculateTotalShippingFees();
        const percentage = parseFloat(station.commissionPercentage) || 0;
        
        const usdTotal = totalShippingFees.USD || 0;
        return (usdTotal * percentage) / 100;
    };
    
    const [isUpdatingExpenses, setIsUpdatingExpenses] = useState(false);
    const [originalEntriesData, setOriginalEntriesData] = useState({});
    const [isEditingStations, setIsEditingStations] = useState(false);
    const [editingStations, setEditingStations] = useState([]);
    const navigate = useNavigate();

    const fetchTripDetails = async () => {
        setIsLoading(true);
        setError('');
        try {
            const tripRef = doc(db, 'trips', tripId);
            const tripSnap = await getDoc(tripRef);

            if (!tripSnap.exists()) {
                setError("Trip not found");
                setIsLoading(false);
                return;
            }

            const tripData = tripSnap.data();
            setTrip({ id: tripSnap.id, ...tripData });

            setExpenses({
                vehicleRental: tripData.vehicleRental || 0,
                driverCommissionValue: tripData.driverCommissionValue || 0,
                driverCommissionType: tripData.driverCommissionType || 'fixed',
                expense1_name: tripData.expense1_name || '',
                expense1_value: tripData.expense1_value || 0,
                expense2_name: tripData.expense2_name || '',
                expense2_value: tripData.expense2_value || 0,
            });

            setEditingStations(tripData.stations ? [...tripData.stations] : []);

            if (tripData.shipmentIds && tripData.shipmentIds.length > 0) {
                const shipmentsQuery = query(collection(db, 'shipments'), where(documentId(), 'in', tripData.shipmentIds));
                const shipmentsSnapshot = await getDocs(shipmentsQuery);
                const fetchedShipments = shipmentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setShipments(fetchedShipments);
            } else {
                setShipments([]);
            }

            setDispatchedBranchItems(tripData.dispatchedBranchItems || []);

            if (tripData.dispatchedBranchItems && tripData.dispatchedBranchItems.length > 0) {
                const uniqueEntryIds = [...new Set(tripData.dispatchedBranchItems.map(item => item.originalEntryId))];
                if (uniqueEntryIds.length > 0) {
                    const originalEntriesQuery = query(collection(db, 'branch_entries'), where(documentId(), 'in', uniqueEntryIds));
                    const originalEntriesSnap = await getDocs(originalEntriesQuery);
                    const fetchedOriginalEntries = {};
                    originalEntriesSnap.forEach(doc => {
                        fetchedOriginalEntries[doc.id] = doc.data();
                    });
                    setOriginalEntriesData(fetchedOriginalEntries);
                }
            }

        } catch (err) {
            console.error("Error fetching trip details:", err);
            setError("Failed to load trip details.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTripDetails();
    }, [tripId]);

    const handleExpenseChange = (e) => {
        const { name, value, type } = e.target;
        setExpenses(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) : value
        }));
    };

    const handleUpdateExpenses = async () => {
        setIsUpdatingExpenses(true);
        try {
            const tripRef = doc(db, 'trips', tripId);
            
            await updateDoc(tripRef, {
                vehicleRental: expenses.vehicleRental,
                expense1_name: expenses.expense1_name,
                expense1_value: expenses.expense1_value,
                expense2_name: expenses.expense2_name,
                expense2_value: expenses.expense2_value,
                totalShippingFeesCalculated: calculateTotalShippingFees(),
            });
            alert('Expenses updated successfully!');
        } catch (error) {
            console.error("Error updating expenses:", error);
            alert('Error updating expenses.');
        } finally {
            setIsUpdatingExpenses(false);
        }
    };

    const handleStationCommissionChange = (stationIndex, newPercentage) => {
        setEditingStations(prev => prev.map((station, index) => 
            index === stationIndex 
                ? { ...station, commissionPercentage: parseInt(newPercentage) || 0 }
                : station
        ));
    };

    const handleSaveStations = async () => {
        try {
            const tripRef = doc(db, 'trips', tripId);
            await updateDoc(tripRef, {
                stations: editingStations,
                updatedAt: new Date()
            });
            
            setTrip(prev => ({ ...prev, stations: editingStations }));
            setIsEditingStations(false);
            alert('Commission rates updated successfully!');
        } catch (error) {
            console.error("Error updating stations:", error);
            alert('Error updating commission rates.');
        }
    };

    const handleCancelStationsEdit = () => {
        setEditingStations(trip.stations ? [...trip.stations] : []);
        setIsEditingStations(false);
    };

    const handleStatusChange = async (newStatus) => {
        if (!trip || newStatus === trip.status) return;

        try {
            const tripRef = doc(db, 'trips', tripId);
            await updateDoc(tripRef, { status: newStatus });
            setTrip(prev => ({ ...prev, status: newStatus }));
            
            let statusToUpdate = newStatus;
            if (newStatus === 'pending') statusToUpdate = 'pending';
            if (newStatus === 'in-transit') statusToUpdate = 'in-transit';
            if (newStatus === 'delivered') statusToUpdate = 'delivered';
            
            if (shipments.length > 0) {
                const shipmentUpdates = shipments.map(shipment => {
                    const shipmentRef = doc(db, 'shipments', shipment.id);
                    return updateDoc(shipmentRef, { status: statusToUpdate });
                });
                
                await Promise.all(shipmentUpdates);
            }
            
            alert(`Trip status and all associated shipments updated to: ${statusToUpdate}`);
        } catch (error) {
            console.error("Error updating trip status:", error);
            alert("Error updating trip status.");
        }
    };

    const handleDeleteTrip = async () => {
        if (!window.confirm('Are you sure you want to delete this trip?\n\nNote: Associated shipments will be returned to pending status.')) {
            return;
        }

        try {
            console.log('Deleting trip:', tripId);
            console.log('Associated shipments:', trip.shipmentIds);
            
            if (trip.shipmentIds && trip.shipmentIds.length > 0) {
                console.log(`Updating ${trip.shipmentIds.length} shipments...`);
                
                const updatePromises = trip.shipmentIds.map(shipmentId => {
                    console.log('Updating shipment:', shipmentId);
                    const shipmentRef = doc(db, 'shipments', shipmentId);
                    return updateDoc(shipmentRef, {
                        assignedTrip: null,
                        assignedCar: null,
                        status: 'pending',
                        updatedAt: new Date()
                    });
                });
                
                await Promise.all(updatePromises);
                console.log('All shipments updated successfully');
            } else {
                console.log('No shipments associated with this trip');
            }
            
            const tripRef = doc(db, 'trips', tripId);
            await deleteDoc(tripRef);
            console.log('Trip deleted successfully');
            
            const shipmentCount = trip.shipmentIds?.length || 0;
            if (shipmentCount > 0) {
                alert(`Trip deleted successfully!\n\n${shipmentCount} shipments have been returned to pending status.\n\nYou can check the shipments in the shipments management page.`);
            } else {
                alert('Trip deleted successfully!');
            }
            
            navigate('/trips');
            
            setTimeout(() => {
                if (window.confirm('Do you want to go to the shipments management page to check the shipment status?')) {
                    navigate('/shipments');
                }
            }, 1000);
        } catch (error) {
            console.error("Error deleting trip:", error);
            alert('Error deleting trip: ' + error.message);
        }
    };

    const calculateTotals = () => {
        let collectionsByCurrency = {};
        let expensesByCurrency = {
            [trip?.officeExpensesCurrency || 'USD']: parseFloat(trip?.officeExpenses || 0),
            [trip?.carExpensesCurrency || 'USD']: parseFloat(trip?.carExpenses || 0),
        };

        shipments.forEach(shipment => {
            const collectible = getCollectibleAmount(shipment);
            for (const currency in collectible) {
                collectionsByCurrency[currency] = (collectionsByCurrency[currency] || 0) + collectible[currency];
            }
        });

        dispatchedBranchItems.forEach(item => {
            const itemValue = parseFloat(item.itemValue) || 0;
            if (itemValue > 0) {
                collectionsByCurrency[item.itemCurrency] = (collectionsByCurrency[item.itemCurrency] || 0) + itemValue;
            }
        });

        expensesByCurrency['USD'] = (expensesByCurrency['USD'] || 0) + parseFloat(expenses.vehicleRental) + parseFloat(expenses.expense1_value) + parseFloat(expenses.expense2_value);

        let profitByCurrency = {};
        for (const currency in collectionsByCurrency) {
            profitByCurrency[currency] = collectionsByCurrency[currency];
        }
        for (const currency in expensesByCurrency) {
            profitByCurrency[currency] = (profitByCurrency[currency] || 0) - expensesByCurrency[currency];
        }

        return { collections: collectionsByCurrency, expenses: expensesByCurrency, profit: profitByCurrency };
    };

    const totals = calculateTotals();

    const renderTotals = (totalsObject) => {
        const parts = Object.entries(totalsObject)
            .filter(([, amount]) => amount !== 0)
            .map(([currency, amount]) => `${amount.toLocaleString()} ${currency}`);
        return parts.join(' + ') || '0 USD';
    };

    const handleExportTrip = async () => {
        if (!trip) return;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Trip Report');

        // Simple title
        worksheet.getCell('A1').value = `Trip Report - ${trip.tripName || trip.id}`;
        worksheet.getCell('A1').font = { bold: true, size: 14 };
        worksheet.addRow([]);

        // Basic trip info
        worksheet.getCell('A3').value = 'Trip Information:';
        worksheet.getCell('A3').font = { bold: true };
        
        const tripInfo = [
            ['Trip Number:', trip.id],
            ['Vehicle:', trip.carName || 'Not Specified'],
            ['Destination:', trip.destination || 'Not Specified'],
            ['Status:', trip.status || 'Not Specified'],
            ['Created:', trip.createdAt ? format(trip.createdAt.toDate(), 'yyyy-MM-dd') : 'Not Specified']
        ];

        tripInfo.forEach(([label, value], index) => {
            worksheet.getCell(`A${4 + index}`).value = label;
            worksheet.getCell(`B${4 + index}`).value = value;
        });

        worksheet.addRow([]);

        // Simple financial summary
        const totals = calculateTotals();
        worksheet.getCell('A10').value = 'Financial Summary:';
        worksheet.getCell('A10').font = { bold: true };
        
        worksheet.getCell('A11').value = 'Total Collections:';
        worksheet.getCell('B11').value = renderTotals(totals.collections);
        
        worksheet.getCell('A12').value = 'Total Expenses:';
        worksheet.getCell('B12').value = renderTotals(totals.expenses);
        
        worksheet.getCell('A13').value = 'Net Profit:';
        worksheet.getCell('B13').value = renderTotals(totals.profit);
        worksheet.getCell('B13').font = { bold: true };

        worksheet.addRow([]);

        // Simple shipments list
        if (shipments.length > 0) {
            worksheet.getCell('A15').value = 'Shipments:';
            worksheet.getCell('A15').font = { bold: true };
            
            worksheet.getCell('A16').value = 'Shipment ID';
            worksheet.getCell('B16').value = 'Customer';
            worksheet.getCell('C16').value = 'City';
            worksheet.getCell('D16').value = 'Amount';
            worksheet.getCell('A16').font = { bold: true };
            worksheet.getCell('B16').font = { bold: true };
            worksheet.getCell('C16').font = { bold: true };
            worksheet.getCell('D16').font = { bold: true };

            shipments.forEach((shipment, index) => {
                const collectible = getCollectibleAmount(shipment);
                const amount = Object.entries(collectible).map(([c,v]) => `${v} ${c}`).join(' + ');
                
                worksheet.getCell(`A${17 + index}`).value = shipment.shipmentId;
                worksheet.getCell(`B${17 + index}`).value = shipment.customerName;
                worksheet.getCell(`C${17 + index}`).value = shipment.city;
                worksheet.getCell(`D${17 + index}`).value = amount;
            });
        }

        // Auto-fit columns
        worksheet.columns.forEach(column => {
            column.width = 15;
        });

        workbook.xlsx.writeBuffer().then((buffer) => {
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const today = new Date().toISOString().split('T')[0];
            const fileName = `Trip_${trip.id}_${today}.xlsx`;
            saveAs(blob, fileName);
        });
    };

    if (isLoading) {
        return <div className="text-center p-10 text-gray-600">Loading trip details...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-500 bg-red-100 rounded-md m-4">{error}</div>;
    }

    if (!trip) {
        return <div className="text-center p-10 text-gray-500">No data to display</div>;
    }

    return (
        <div className="bg-gray-50 min-h-screen p-4 sm:p-8 font-sans">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-4">
                        <SimpleButton
                            onClick={() => navigate('/trips')}
                            variant="outline"
                            icon={ArrowLeftIcon}
                            size="sm"
                        >
                            Back to Trips List
                        </SimpleButton>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Trip Details: <span className="text-indigo-600">{trip.carName} - {trip.destination}</span></h1>
                            <p className="text-gray-500">Creation Date: {trip.createdAt ? format(trip.createdAt.toDate(), 'yyyy-MM-dd HH:mm') : 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <SimpleButton
                            onClick={handleExportTrip}
                            variant="primary"
                            icon={DownloadIcon}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            Export Excel
                        </SimpleButton>
                        <SimpleButton
                            onClick={handleDeleteTrip}
                            variant="danger"
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete Trip
                        </SimpleButton>
                    </div>
                </div>

                {/* Trip General Info */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                    <h2 className="text-xl font-semibold mb-4 border-b pb-2">Trip Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-gray-700">
                        <p><strong>Vehicle:</strong> {trip.carName}</p>
                        <p><strong>Destination:</strong> {trip.destination}</p>
                        <p className="flex items-center gap-2">
                            <strong>Status:</strong>
                            <StatusSelector currentStatus={trip.status} onStatusChange={handleStatusChange} />
                            <span className="text-xs text-gray-500 mr-2">(Change status of aggregated trip)</span>
                        </p>
                        <p><strong>Created By:</strong> {trip.createdBy || 'N/A'}</p>
                        <p><strong>Office Expenses:</strong> {trip.officeExpenses?.toLocaleString() || 0} {trip.officeExpensesCurrency || 'USD'}</p>
                        <p><strong>Vehicle Expenses:</strong> {trip.carExpenses?.toLocaleString() || 0} {trip.carExpensesCurrency || 'USD'}</p>
                        {trip.expense1_name && trip.expense1_value > 0 && (
                            <p><strong>{trip.expense1_name}:</strong> {trip.expense1_value?.toLocaleString() || 0} {trip.expense1_currency || 'USD'}</p>
                        )}
                        {trip.expense2_name && trip.expense2_value > 0 && (
                            <p><strong>{trip.expense2_name}:</strong> {trip.expense2_value?.toLocaleString() || 0} {trip.expense2_currency || 'USD'}</p>
                        )}
                        <p className="col-span-full"><strong>General Notes:</strong> {trip.notes || 'none'}</p>
                    </div>
                </div>

                {/* Stations and Mandoubs Section */}
                {trip.stations && trip.stations.length > 0 && (
                    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <h2 className="text-xl font-semibold">Trip Stations and Delegates</h2>
                            {!isEditingStations ? (
                                <button
                                    onClick={() => {
                                        setEditingStations(trip.stations ? [...trip.stations] : []);
                                        setIsEditingStations(true);
                                    }}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Edit Commission Rates
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleSaveStations}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                    >
                                        Save Changes
                                    </button>
                                    <button
                                        onClick={handleCancelStationsEdit}
                                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        <div className="space-y-4">
                            {(isEditingStations ? editingStations : trip.stations).map((station, index) => {
                                const commissionAmount = calculateStationDriverCommission(station);
                                return (
                                    <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-600">Station</p>
                                                <p className="text-lg font-bold text-gray-900">{station.stationName}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-gray-600">Responsible Delegate</p>
                                                <p className="text-lg font-bold text-blue-600">{station.driverName}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-gray-600">Commission Percentage</p>
                                                {isEditingStations ? (
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="100"
                                                            value={station.commissionPercentage}
                                                            onChange={(e) => handleStationCommissionChange(index, e.target.value)}
                                                            className="w-20 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                            onWheel={(e) => e.target.blur()}
                                                        />
                                                        <span className="text-lg font-bold text-green-600">%</span>
                                                    </div>
                                                ) : (
                                                    <p className="text-lg font-bold text-green-600">{station.commissionPercentage}%</p>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-gray-600">Commission Amount</p>
                                                <p className="text-lg font-bold text-green-600">
                                                    {commissionAmount.toLocaleString()} USD
                                                </p>
                                            </div>
                                        </div>
                                        {station.notes && (
                                            <div className="mt-3 pt-3 border-t border-gray-200">
                                                <p className="text-sm font-semibold text-gray-600">Notes</p>
                                                <p className="text-gray-700">{station.notes}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                            <p className="text-sm font-semibold text-blue-800">
                                Total Shipping Amount: {
                                    Object.entries(calculateTotalShippingFees())
                                        .filter(([, amount]) => amount > 0)
                                        .map(([currency, amount]) => `${amount.toLocaleString()} ${currency}`)
                                        .join(' + ') || '0 USD'
                                }
                            </p>
                            {isEditingStations && (
                                <p className="text-sm text-blue-600 mt-2">
                                    You can edit commission percentages for each station. Changes will be saved when you click "Save Changes".
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Financial Summary */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                    <h2 className="text-xl font-semibold mb-4 border-b pb-2">Financial Summary</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-gray-700 text-center">
                        <div>
                            <p className="text-lg font-semibold">Total Collections</p>
                            <p className="text-2xl font-bold text-green-600">{renderTotals(totals.collections)}</p>
                        </div>
                        <div>
                            <p className="text-lg font-semibold">Total Expenses</p>
                            <p className="text-2xl font-bold text-red-600">{renderTotals(totals.expenses)}</p>
                        </div>
                        <div>
                            <p className="text-lg font-semibold">Net Profit/Loss</p>
                            <p className="text-2xl font-bold text-blue-600">{renderTotals(totals.profit)}</p>
                        </div>
                    </div>
                </div>


                {/* Shipments in this Trip */}
                {shipments.length > 0 && (
                    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Shipments in this Trip ({shipments.length})</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-600">
                                <thead className="bg-gray-100 text-gray-700 uppercase">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Shipment Number</th>
                                        <th scope="col" className="px-4 py-3">Customer</th>
                                        <th scope="col" className="px-4 py-3">Phone</th>
                                        <th scope="col" className="px-4 py-3">City</th>
                                        <th scope="col" className="px-4 py-3">Collectible Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shipments.map(shipment => (
                                        <tr key={shipment.id} className="border-b hover:bg-gray-50 odd:bg-white even:bg-gray-50">
                                            <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{shipment.shipmentId}</td>
                                            <td className="px-4 py-3">{shipment.customerName}</td>
                                            <td className="px-4 py-3">{shipment.recipientPhone}</td>
                                            <td className="px-4 py-3">{shipment.city}</td>
                                            <td className="px-4 py-3 font-semibold">{Object.entries(getCollectibleAmount(shipment)).map(([c,v])=>`${v.toLocaleString()} ${c}`).join(' + ')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Dispatched Items from Branch Entries */}
                {dispatchedBranchItems.length > 0 && (
                    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Dispatched Items from Branch Entries ({dispatchedBranchItems.length})</h2>
                        <div className="overflow-x-auto">
                            {Object.keys(originalEntriesData).map(originalEntryId => {
                                const originalEntry = originalEntriesData[originalEntryId];
                                const itemsFromThisEntry = dispatchedBranchItems.filter(item => item.originalEntryId === originalEntryId);
                                if (itemsFromThisEntry.length === 0) return null;

                                return (
                                    <div key={originalEntryId} className="mb-6 border rounded-md p-4 bg-gray-50">
                                        <h3 className="text-lg font-semibold mb-3 text-gray-800 border-b pb-2">
                                            From Entry: {originalEntry?.branchName || 'N/A'} (ID: {originalEntryId.substring(0, 8)}...)
                                            <Link to={`/branch-entries/${originalEntryId}`} className="text-sm text-indigo-600 hover:underline mr-2">
                                                (View Original Entry)
                                            </Link>
                                        </h3>
                                        <table className="w-full text-sm text-left text-gray-600">
                                            <thead className="bg-gray-100 text-gray-700 uppercase">
                                                <tr>
                                                    <th scope="col" className="px-4 py-3">Item Number</th>
                                                    <th scope="col" className="px-4 py-3">Item Description</th>
                                                    <th scope="col" className="px-4 py-3">Dispatched Amount</th>
                                                    <th scope="col" className="px-4 py-3">Item Value</th>
                                                    <th scope="col" className="px-4 py-3">Currency</th>
                                                    <th scope="col" className="px-4 py-3">Recipient Name</th>
                                                    <th scope="col" className="px-4 py-3">Destination City</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {itemsFromThisEntry.map((item, itemIndex) => (
                                                    <tr key={item.originalEntryId + '-' + item.originalItemOrderIndex} className="border-b hover:bg-gray-50 odd:bg-white even:bg-gray-50">
                                                        <td className="px-4 py-3">{item.originalItemOrderIndex + 1}</td>
                                                        <td className="px-4 py-3">{item.itemDescription}</td>
                                                        <td className="px-4 py-3">{item.dispatchedAmount}</td>
                                                        <td className="px-4 py-3">{item.itemValue?.toLocaleString()}</td>
                                                        <td className="px-4 py-3">{item.itemCurrency}</td>
                                                        <td className="px-4 py-3">{item.recipientName || 'N/A'}</td>
                                                        <td className="px-4 py-3">{item.destinationCity || 'N/A'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
