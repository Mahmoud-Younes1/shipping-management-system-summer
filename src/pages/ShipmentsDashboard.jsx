import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, updateDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { db, auth } from '../firebaseConfig';
import { PlusCircleIcon, SearchIcon, LogoutIcon, LinkIcon, ClipboardIcon, UserCogIcon, ClipboardListIcon, TrashIcon, Menu } from '../components/Icons';
import StatusSelector from '../components/StatusSelector';
import AddShipmentModal from '../components/AddShipmentModal';
import SimpleCard from '../components/SimpleCard';
import SimpleButton from '../components/SimpleButton';
import SimpleLoader from '../components/SimpleLoader';
import Sidebar from '../components/Sidebar';
import { 
  Package, 
  Truck, 
  DollarSign, 
  TrendingUp, 
  Users, 
  MapPin,
  Calendar,
  Clock,
  Building,
  Route,
  BookOpen,
  CreditCard,
  ArrowLeftRight
} from 'lucide-react';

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

    // Add custom fees
    const customFee1Val = parseFloat(shipment.customFee1Amount) || 0;
    if (customFee1Val > 0 && shipment.customFee1Name && shipment.customFee1Name.trim()) {
        const currency = shipment.customFee1Currency || 'USD';
        totals[currency] = (totals[currency] || 0) + customFee1Val;
    }

    const customFee2Val = parseFloat(shipment.customFee2Amount) || 0;
    if (customFee2Val > 0 && shipment.customFee2Name && shipment.customFee2Name.trim()) {
        const currency = shipment.customFee2Currency || 'USD';
        totals[currency] = (totals[currency] || 0) + customFee2Val;
    }

    const totalStrings = Object.entries(totals).map(([currency, amount]) => {
        if (currency === 'undefined') return null;
        return `${amount.toLocaleString()} ${currency}`;
    });

    return totalStrings.filter(Boolean).join(' + ') || '0 USD';
};

export default function ShipmentsDashboard({ user, role }) {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copySuccess, setCopySuccess] = useState('');
  const [selectedView, setSelectedView] = useState('all');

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



  const handleStatusChange = async (shipmentId, newStatus) => {
    const shipmentRef = doc(db, 'shipments', shipmentId);
    try {
        
        let statusToUpdate = newStatus;
        if (newStatus === 'pending') statusToUpdate = 'pending';
        if (newStatus === 'in-transit') statusToUpdate = 'in-transit';
        if (newStatus === 'delivered') statusToUpdate = 'delivered';
        
        await updateDoc(shipmentRef, { status: statusToUpdate });
    } catch (error) {
        console.error("Error updating status: ", error);
        alert("Error updating status.");
    }
  };

  const handleDeleteShipment = async (shipmentId) => {
    if (window.confirm("Are you sure you want to permanently delete this shipment?")) {
      try {
        await deleteDoc(doc(db, 'shipments', shipmentId));
      } catch (error) {
        console.error("Error deleting shipment: ", error);
        alert("Error deleting shipment.");
      }
    }
  };

  const handleCopyLink = (shipmentId) => {
      const link = `${window.location.origin}/track/${shipmentId}`;
      const tempInput = document.createElement('input');
      document.body.appendChild(tempInput);
      tempInput.value = link;
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);

      setCopySuccess(shipmentId);
      setTimeout(() => setCopySuccess(''), 2000);
  };

  const filteredShipments = shipments.filter(shipment => {
    const matchesSearch = (shipment.shipmentId && shipment.shipmentId.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (shipment.customerName && shipment.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (shipment.courierName && shipment.courierName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (selectedView === 'all') return matchesSearch;
    if (selectedView === 'pending') return matchesSearch && (shipment.status === 'pending' || shipment.status ===
       'pending');
    if (selectedView === 'in-transit') return matchesSearch && (shipment.status === 'in-transit');
    if (selectedView === 'delivered') return matchesSearch && (shipment.status === 'delivered');
    
    return matchesSearch;
  });

  const handleLogout = async () => {
      await signOut(auth);
  };

  // Calculate statistics - always calculate from all shipments regardless of selectedView
  const stats = {
    totalShipments: shipments.length,
    pendingShipments: shipments.filter(s => s.status === 'pending').length,
    inTransitShipments: shipments.filter(s => s.status === 'in-transit').length,
    deliveredShipments: shipments.filter(s => s.status === 'delivered').length,
    totalValue: shipments.reduce((sum, s) => sum + (parseFloat(s.goodsValue) || 0), 0)
  };
  





  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => { setSidebarOpen(!sidebarOpen); };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} role={role} />
      {/* Main */}
      <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <div className="p-6">
          {/* Header with Sidebar Toggle */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <button
                onClick={toggleSidebar}
                className="p-2 rounded-lg bg-white shadow-sm hover:bg-gray-50 transition-colors"
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Shipments Dashboard</h1>
                <p className="text-gray-600">Welcome {user.displayName || user.email}</p>
              </div>
            </div>
            
            {/* Logout Button */}
            <div className="flex gap-2">
              <SimpleButton
                onClick={() => navigate('/')}
                variant="outline"
                className="bg-white border-gray-300 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600"
              >
                Go to Home
              </SimpleButton>
              <SimpleButton
                onClick={handleLogout}
                variant="outline"
                icon={LogoutIcon}
                className="bg-white border-gray-300 hover:bg-red-50 hover:border-red-300 hover:text-red-600"
              >
                Logout
              </SimpleButton>
            </div>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Shipments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalShipments.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Package className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Shipments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingShipments.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-orange-100 rounded-lg">
                  <Clock className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">In Transit Shipments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.inTransitShipments.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Truck className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Delivered Shipments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.deliveredShipments.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <SimpleCard className="mb-8 p-6 bg-white shadow-sm">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-4">
              {/* Search Bar */}
              <div className="relative flex-grow max-w-md">
                <SearchIcon className="absolute top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 left-3" />
                <input 
                  type="text" 
                  placeholder="Search by ID (e.g., SHP-123), customer name, or phone..." 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)} 
                  className="w-full py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 pl-10 pr-4" 
                />
              </div>

              {/* View Filters */}
              <div className="flex gap-2">
                {[
                  { key: 'all', label: 'All', color: 'blue' },
                  { key: 'pending', label: 'Pending', color: 'orange' },
                  { key: 'in-transit', label: 'In Transit', color: 'purple' },
                  { key: 'delivered', label: 'Delivered', color: 'green' }
                ].map((filter) => (
                  <SimpleButton
                    key={filter.key}
                    onClick={() => setSelectedView(filter.key)}
                    variant={selectedView === filter.key ? 'primary' : 'outline'}
                    size="sm"
                    className="text-sm"
                  >
                    {filter.label}
                  </SimpleButton>
                ))}
              </div>
            </div>
          </SimpleCard>

          {/* Shipments Table */}
          <SimpleCard className="bg-white shadow-sm">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Shipments List</h2>
                  <p className="text-gray-600">Manage Shipments</p>
                </div>
                <SimpleButton
                  onClick={() => navigate('/add-shipment')}
                  variant="primary"
                  icon={PlusCircleIcon}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Add New Shipment
                </SimpleButton>
              </div>
            </div>
            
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
                <div className="md:hidden p-4">
                  <div className="space-y-4">
                      {filteredShipments.map((shipment, index) => (
                        <div
                          key={shipment.id}
                          className="bg-white p-4 rounded-lg shadow-sm border border-gray-200"
                        >
                          <div className="flex justify-between items-center mb-3">
                            <span className="font-bold text-indigo-600 text-lg">{shipment.shipmentId}</span>
                            <span className="text-sm text-gray-500">{shipment.date}</span>
                          </div>
                          <div className="mb-3">
                            <p className="font-semibold text-gray-800">{shipment.customerName}</p>
                            <p className="text-sm text-gray-600 flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {shipment.governorate}
                            </p>
                          </div>
                          <div className="flex justify-between items-center mb-3">
                            <span className="font-semibold text-gray-700">
                              Collectible Amount: {formatMultiCurrency(shipment)}
                            </span>
                            <StatusSelector 
                              currentStatus={shipment.status} 
                              onStatusChange={(newStatus) => handleStatusChange(shipment.id, newStatus)} 
                            />
                          </div>
                          <div className="flex items-center justify-end gap-3 border-t pt-3">
                            <SimpleButton
                              onClick={() => handleCopyLink(shipment.shipmentId)}
                              variant="outline"
                              size="sm"
                              icon={LinkIcon}
                            />
                            <SimpleButton
                              onClick={() => handleDeleteShipment(shipment.id)}
                              variant="outline"
                              size="sm"
                              icon={TrashIcon}
                              className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Desktop View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-700">
                      <tr>
                        <th className="p-4 font-semibold text-left">Shipment Number</th>
                        <th className="p-4 font-semibold text-left">Customer</th>
                        <th className="p-4 font-semibold text-left">City</th>
                        <th className="p-4 font-semibold text-left">Goods Value</th>
                        <th className="p-4 font-semibold text-left">Collectible Amount</th>
                        <th className="p-4 font-semibold text-left">Date</th>
                        <th className="p-4 font-semibold text-left">Status</th>
                        <th className="p-4 font-semibold text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredShipments.map((shipment, index) => (
                          <tr
                            key={shipment.id}
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="p-4 font-medium text-gray-900">{shipment.shipmentId}</td>
                            <td className="p-4">{shipment.customerName}</td>
                            <td className="p-4">{shipment.governorate}</td>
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
                                  onClick={() => handleCopyLink(shipment.shipmentId)}
                                  variant="outline"
                                  size="sm"
                                  icon={LinkIcon}
                                  className="hover:bg-green-50 hover:border-green-300"
                                />
                                <SimpleButton
                                  onClick={() => handleDeleteShipment(shipment.id)}
                                  variant="outline"
                                  size="sm"
                                  icon={TrashIcon}
                                  className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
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
              <div className="text-center py-20 bg-gray-50 rounded-lg m-6">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No shipments found</h3>
                <p className="text-gray-500 text-lg mb-4">Add New Shipment</p>
                <SimpleButton
                  onClick={() => navigate('/add-shipment')}
                  variant="primary"
                  icon={PlusCircleIcon}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Add New Shipment
                </SimpleButton>
              </div>
            )}
          </SimpleCard>
        </div>
      </div>
      {isModalOpen && <AddShipmentModal closeModal={() => setIsModalOpen(false)} />}
    </div>
  );
}
