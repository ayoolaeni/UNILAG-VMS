import React, { useState } from 'react';
import { Search, User, Building, Calendar, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { api } from '../../utils/api';

interface Vendor {
  id: string;
  email: string;
  full_name: string;
  user_type: 'vendor';
  created_at: string;
  business_name: string;
  nin: string;
  contact_address: string;
  what_to_sell: string;
  ticket_number?: string;
  expiry_date?: string;
  application_status?: string;
  catchment_area_name?: string;
}

export const SearchPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Vendor[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    setHasSearched(true);
    setError(null);

    try {
      const response = await api.searchVendors(searchTerm);
      const data = await response.json();
      
      if (response.ok) {
        setSearchResults(data.vendors || []);
      } else {
        setError(data.error || 'Search failed');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setError('Network error. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const getTicketStatus = (vendor: Vendor) => {
    if (!vendor.expiry_date) return 'no-expiry';
    
    const expiryDate = new Date(vendor.expiry_date);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) return 'expired';
    if (daysUntilExpiry <= 30) return 'expiring';
    return 'valid';
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'valid':
        return {
          text: 'Valid',
          color: 'text-green-600',
          bgColor: 'bg-green-100',
          icon: CheckCircle,
        };
      case 'expiring':
        return {
          text: 'Expiring Soon',
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-100',
          icon: Clock,
        };
      case 'expired':
        return {
          text: 'Expired',
          color: 'text-red-600',
          bgColor: 'bg-red-100',
          icon: AlertTriangle,
        };
      default:
        return {
          text: 'No Expiry',
          color: 'text-gray-600',
          bgColor: 'bg-gray-100',
          icon: Clock,
        };
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Search Vendors</h1>
        <p className="mt-2 text-gray-600">Search for vendors by ticket number, business name, or vendor name</p>
      </div>

      {/* Search Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Enter ticket number, business name, or vendor name..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-lg"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={!searchTerm.trim() || isSearching}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isSearching ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Search className="h-5 w-5" />
                <span>Search</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <div className="mt-4 text-sm text-gray-600">
          <p><strong>Search tips:</strong></p>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>Use ticket numbers like "UNILAG-2024-001" for exact matches</li>
            <li>Search by business name or vendor name for broader results</li>
            <li>Search is case-insensitive</li>
          </ul>
        </div>
      </div>

      {/* Search Results */}
      {hasSearched && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Search Results ({searchResults.length})
            </h2>
          </div>
          
          {searchResults.length === 0 ? (
            <div className="p-8 text-center">
              <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No vendors found</h3>
              <p className="text-gray-600">
                No vendors match your search criteria. Try searching with different terms.
              </p>
            </div>
          ) : (
            <div className="p-6">
              <div className="space-y-6">
                {searchResults.map((vendor) => {
                  const ticketStatus = getTicketStatus(vendor);
                  const statusDisplay = getStatusDisplay(ticketStatus);
                  const StatusIcon = statusDisplay.icon;

                  return (
                    <div
                      key={vendor.id}
                      className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-4">
                            <div className="bg-green-100 rounded-full p-2">
                              <User className="h-6 w-6 text-green-600" />
                            </div>
                            <div>
                              <h3 className="text-xl font-semibold text-gray-900">{vendor.full_name}</h3>
                              <p className="text-gray-600">{vendor.email}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                              <div className="flex items-center space-x-2">
                                <Building className="h-5 w-5 text-gray-400" />
                                <div>
                                  <p className="text-sm font-medium text-gray-600">Business Name</p>
                                  <p className="text-gray-900">{vendor.business_name}</p>
                                </div>
                              </div>

                              <div>
                                <p className="text-sm font-medium text-gray-600">What They Sell</p>
                                <p className="text-gray-900">{vendor.what_to_sell}</p>
                              </div>

                              <div>
                                <p className="text-sm font-medium text-gray-600">Contact Address</p>
                                <p className="text-gray-900">{vendor.contact_address}</p>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div>
                                <p className="text-sm font-medium text-gray-600">Ticket Number</p>
                                <p className="text-gray-900 font-mono text-lg">
                                  {vendor.ticket_number || 'Not assigned'}
                                </p>
                              </div>

                              {vendor.expiry_date && (
                                <div className="flex items-center space-x-2">
                                  <Calendar className="h-5 w-5 text-gray-400" />
                                  <div>
                                    <p className="text-sm font-medium text-gray-600">Expiry Date</p>
                                    <p className="text-gray-900">
                                      {new Date(vendor.expiry_date).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                              )}

                              <div>
                                <p className="text-sm font-medium text-gray-600">NIN</p>
                                <p className="text-gray-900 font-mono">{vendor.nin}</p>
                              </div>

                              {vendor.catchment_area_name && (
                                <div>
                                  <p className="text-sm font-medium text-gray-600">Catchment Area</p>
                                  <p className="text-gray-900">{vendor.catchment_area_name}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="ml-6">
                          <div className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium ${statusDisplay.bgColor} ${statusDisplay.color}`}>
                            <StatusIcon className="h-4 w-4 mr-2" />
                            {statusDisplay.text}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <p className="text-sm text-gray-500">
                          Registered: {new Date(vendor.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};