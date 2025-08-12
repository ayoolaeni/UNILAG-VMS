import React, { useState } from 'react';
import { useEffect } from 'react';
import { Plus, Edit, Trash2, MapPin, Users, Eye, X, Phone, Mail, Calendar, CheckCircle, Clock, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '../../utils/api';
import { useSocket } from '../../contexts/SocketContext';

interface CatchmentArea {
  id: string;
  name: string;
  description: string;
  created_at: string;
  created_by_name?: string;
  active_vendors: number;
}

interface Vendor {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  business_name: string;
  nin: string;
  contact_address: string;
  what_to_sell: string;
  ticket_number?: string;
  expiry_date?: string;
  application_status?: string;
  application_date?: string;
  registration_status: 'active' | 'expired' | 'pending' | 'disapproved' | 'no_application';
}

export const CatchmentAreasPage: React.FC = () => {
  const { socket } = useSocket();
  const [catchmentAreas, setCatchmentAreas] = useState<CatchmentArea[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showVendorsModal, setShowVendorsModal] = useState(false);
  const [editingArea, setEditingArea] = useState<CatchmentArea | null>(null);
  const [selectedArea, setSelectedArea] = useState<CatchmentArea | null>(null);
  const [areaVendors, setAreaVendors] = useState<Vendor[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  useEffect(() => {
    fetchCatchmentAreas();
  }, []);

  useEffect(() => {
    if (socket) {
      // Listen for real-time updates
      socket.on('catchment-area-created', (newArea) => {
        setCatchmentAreas(prev => [...prev, { ...newArea, active_vendors: 0 }]);
      });

      socket.on('catchment-area-updated', (updatedArea) => {
        setCatchmentAreas(prev => 
          prev.map(area => area.id === updatedArea.id ? { ...area, ...updatedArea } : area)
        );
      });

      socket.on('catchment-area-deleted', ({ id }) => {
        setCatchmentAreas(prev => prev.filter(area => area.id !== id));
      });

      return () => {
        socket.off('catchment-area-created');
        socket.off('catchment-area-updated');
        socket.off('catchment-area-deleted');
      };
    }
  }, [socket]);

  const fetchCatchmentAreas = async () => {
    try {
      setLoading(true);
      const response = await api.getCatchmentAreas();
      const data = await response.json();
      
      if (response.ok) {
        setCatchmentAreas(data.catchment_areas || []);
      } else {
        console.error('Failed to fetch catchment areas:', data.error);
      }
    } catch (error) {
      console.error('Error fetching catchment areas:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAreaVendors = async (area: CatchmentArea) => {
    try {
      setVendorsLoading(true);
      setSelectedArea(area);
      setShowVendorsModal(true);
      
      const response = await api.getCatchmentAreaVendors(area.id);
      const data = await response.json();
      
      if (response.ok) {
        setAreaVendors(data.vendors || []);
      } else {
        console.error('Failed to fetch area vendors:', data.error);
        setAreaVendors([]);
      }
    } catch (error) {
      console.error('Error fetching area vendors:', error);
      setAreaVendors([]);
    } finally {
      setVendorsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      let response;
      
      if (editingArea) {
        // Update existing area
        response = await api.updateCatchmentArea(editingArea.id, formData);
      } else {
        // Create new area
        response = await api.createCatchmentArea(formData);
      }
      
      const data = await response.json();
      
      if (response.ok) {
        await fetchCatchmentAreas(); // Refresh the list
        setShowModal(false);
        setEditingArea(null);
        setFormData({ name: '', description: '' });
      } else {
        alert(data.error || 'Operation failed');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      alert('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (area: CatchmentArea) => {
    setEditingArea(area);
    setFormData({ name: area.name, description: area.description });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this catchment area?')) {
      return;
    }
    
    try {
      const response = await api.deleteCatchmentArea(id);
      const data = await response.json();
      
      if (response.ok) {
        await fetchCatchmentAreas(); // Refresh the list
      } else {
        alert(data.error || 'Failed to delete catchment area');
      }
    } catch (error) {
      console.error('Error deleting catchment area:', error);
      alert('Network error. Please try again.');
    }
  };

  const openCreateModal = () => {
    setEditingArea(null);
    setFormData({ name: '', description: '' });
    setShowModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'disapproved':
        return 'bg-red-100 text-red-800';
      case 'no_application':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'expired':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'disapproved':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'no_application':
        return <Clock className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const totalActiveVendors = catchmentAreas.reduce((sum, area) => sum + (area.active_vendors || 0), 0);
  const avgVendorsPerArea = catchmentAreas.length > 0 ? Math.round(totalActiveVendors / catchmentAreas.length) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Catchment Areas</h1>
          <p className="mt-2 text-gray-600">Manage vendor catchment areas across the university</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Add New Area</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-500 rounded-lg p-3">
              <MapPin className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Areas</p>
              <p className="text-2xl font-semibold text-gray-900">{catchmentAreas.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-blue-500 rounded-lg p-3">
              <Users className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Vendors</p>
              <p className="text-2xl font-semibold text-gray-900">{totalActiveVendors}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-yellow-500 rounded-lg p-3">
              <MapPin className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Vendors/Area</p>
              <p className="text-2xl font-semibold text-gray-900">{avgVendorsPerArea}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Catchment Areas List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">All Catchment Areas</h2>
        </div>
        {catchmentAreas.length === 0 ? (
          <div className="p-8 text-center">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Catchment Areas</h3>
            <p className="text-gray-600 mb-4">Create your first catchment area to get started.</p>
            <button
              onClick={openCreateModal}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Add New Area
            </button>
          </div>
        ) : (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {catchmentAreas.map((area) => (
                <div
                  key={area.id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 
                        className="text-lg font-semibold text-gray-900 mb-2 cursor-pointer hover:text-green-600 transition-colors"
                        onClick={() => fetchAreaVendors(area)}
                      >
                        {area.name}
                      </h3>
                      <p className="text-gray-600 text-sm mb-4">{area.description}</p>
                      <div className="flex items-center text-sm text-gray-500">
                        <Users className="h-4 w-4 mr-1" />
                        <span 
                          className="cursor-pointer hover:text-green-600 transition-colors"
                          onClick={() => fetchAreaVendors(area)}
                        >
                          {area.active_vendors || 0} vendors
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => fetchAreaVendors(area)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="View vendors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(area)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(area.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500">
                      Created: {new Date(area.created_at).toLocaleDateString()}
                      {area.created_by_name && ` by ${area.created_by_name}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {editingArea ? 'Edit Catchment Area' : 'Create New Catchment Area'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Area Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Faculty of Science"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the area and its boundaries"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Saving...' : editingArea ? 'Update Area' : 'Create Area'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendors Modal */}
      {showVendorsModal && selectedArea && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-6xl mx-4 max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Vendors in {selectedArea.name}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {areaVendors.length} vendor{areaVendors.length !== 1 ? 's' : ''} found
                </p>
              </div>
              <button
                onClick={() => setShowVendorsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {vendorsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  <span className="ml-3 text-gray-600">Loading vendors...</span>
                </div>
              ) : areaVendors.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Vendors Found</h3>
                  <p className="text-gray-600">No vendors have applied for this catchment area yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {areaVendors.map((vendor) => (
                    <div
                      key={vendor.id}
                      className="border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">{vendor.full_name}</h3>
                              <p className="text-sm text-gray-600">{vendor.business_name}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center space-x-2">
                              <Mail className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">Email</p>
                                <p className="text-sm text-gray-900">{vendor.email}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Phone className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">NIN</p>
                                <p className="text-sm text-gray-900 font-mono">{vendor.nin}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">Registered</p>
                                <p className="text-sm text-gray-900">
                                  {new Date(vendor.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="mb-4">
                            <p className="text-xs font-medium text-gray-600 mb-1">Contact Address</p>
                            <p className="text-sm text-gray-900">{vendor.contact_address}</p>
                          </div>

                          <div className="mb-4">
                            <p className="text-xs font-medium text-gray-600 mb-1">What They Sell</p>
                            <p className="text-sm text-gray-900">{vendor.what_to_sell}</p>
                          </div>

                          {vendor.ticket_number && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div>
                                <p className="text-xs font-medium text-gray-600">Ticket Number</p>
                                <p className="text-sm text-gray-900 font-mono">{vendor.ticket_number}</p>
                              </div>
                              {vendor.expiry_date && (
                                <div>
                                  <p className="text-xs font-medium text-gray-600">Expiry Date</p>
                                  <p className="text-sm text-gray-900">
                                    {new Date(vendor.expiry_date).toLocaleDateString()}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="ml-6 flex flex-col items-end space-y-2">
                          <div className="flex items-center">
                            {getStatusIcon(vendor.registration_status)}
                            <span className={`ml-2 inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(vendor.registration_status)}`}>
                              {vendor.registration_status.replace('_', ' ')}
                            </span>
                          </div>
                          
                          {vendor.application_date && (
                            <p className="text-xs text-gray-500">
                              Applied: {new Date(vendor.application_date).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Vendors Modal */}
      {showVendorsModal && selectedArea && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-6xl mx-4 max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Vendors in {selectedArea.name}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {areaVendors.length} vendor{areaVendors.length !== 1 ? 's' : ''} found
                </p>
              </div>
              <button
                onClick={() => setShowVendorsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {vendorsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  <span className="ml-3 text-gray-600">Loading vendors...</span>
                </div>
              ) : areaVendors.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Vendors Found</h3>
                  <p className="text-gray-600">No vendors have applied for this catchment area yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {areaVendors.map((vendor) => (
                    <div
                      key={vendor.id}
                      className="border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">{vendor.full_name}</h3>
                              <p className="text-sm text-gray-600">{vendor.business_name}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center space-x-2">
                              <Mail className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">Email</p>
                                <p className="text-sm text-gray-900">{vendor.email}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Phone className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">NIN</p>
                                <p className="text-sm text-gray-900 font-mono">{vendor.nin}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs font-medium text-gray-600">Registered</p>
                                <p className="text-sm text-gray-900">
                                  {new Date(vendor.created_at).toLocaleDateString()}
                                </p>
                          <div className="mb-4">
                            <p className="text-xs font-medium text-gray-600 mb-1">Contact Address</p>
                            <p className="text-sm text-gray-900">{vendor.contact_address}</p>
                          </div>
                              </div>
                          <div className="mb-4">
                            <p className="text-xs font-medium text-gray-600 mb-1">What They Sell</p>
                            <p className="text-sm text-gray-900">{vendor.what_to_sell}</p>
                          </div>
                            </div>
                          {vendor.ticket_number && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div>
                                <p className="text-xs font-medium text-gray-600">Ticket Number</p>
                                <p className="text-sm text-gray-900 font-mono">{vendor.ticket_number}</p>
                              </div>
                              {vendor.expiry_date && (
                                <div>
                                  <p className="text-xs font-medium text-gray-600">Expiry Date</p>
                                  <p className="text-sm text-gray-900">
                                    {new Date(vendor.expiry_date).toLocaleDateString()}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                          </div>
                        <div className="ml-6 flex flex-col items-end space-y-2">
                          <div className="flex items-center">
                            {getStatusIcon(vendor.registration_status)}
                            <span className={`ml-2 inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(vendor.registration_status)}`}>
                              {vendor.registration_status.replace('_', ' ')}
                            </span>
                          </div>
                          
                          {vendor.application_date && (
                            <p className="text-xs text-gray-500">
                              Applied: {new Date(vendor.application_date).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};