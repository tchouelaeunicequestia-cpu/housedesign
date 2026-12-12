'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAssets } from '@/hooks/useAssets';
import { getTranslator } from '@/lib/translations';
import { Plus, Trash2, Upload, Building, Wrench, MapPin, CheckCircle2, ArrowLeft, Image as ImageIcon, Home, Package, Edit, Inbox, Check, X, Mail, Phone, Clock, DollarSign, Loader2 } from 'lucide-react';
import GoogleTranslate from '@/components/GoogleTranslate';
import api from '@/lib/api';
import { toast } from 'sonner';
import { parseCoordinate } from '@/lib/location';

// Leaflet only works in the browser
const LocationPicker = dynamic(() => import('@/components/LocationPicker'), {
  ssr: false,
  loading: () => <div className="h-64 w-full rounded-lg border border-slate-200 bg-slate-100" />,
});

interface Offer {
  id: string;
  offerAmount: number;
  message?: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  asset?: {
    id: string;
    title: string;
    price: number;
  };
}

export default function AdminMarketplacePage() {
  const t = getTranslator('AdminMarketplacePage');
  const { data: assets, isLoading, isError, mutate } = useAssets();

  const [activeTab, setActiveTab] = useState<'listings' | 'offers'>('listings');
  
  // Offers State
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);

  // Form State
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [editingHasImages, setEditingHasImages] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('design');
  const [status, setStatus] = useState('available');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locationName, setLocationName] = useState('');
  const pinLat = parseCoordinate(latitude, 90);
  const pinLng = parseCoordinate(longitude, 180);

  // File Upload State
  const [imageFiles, setImageFiles] = useState<FileList | null>(null);
  const [docFiles, setDocFiles] = useState<FileList | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchOffers = async () => {
    setIsLoadingOffers(true);
    try {
      const res = await api.get('/asset/offers/all');
      setOffers(res.data);
    } catch (error) {
      console.error('Failed to fetch offers:', error);
    } finally {
      setIsLoadingOffers(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleUploadFiles = async (files: FileList): Promise<string[]> => {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('files', file));

    const response = await api.post('/media/upload-multiple', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data.map((item: { url: string }) => item.url);
  };

  const handleStartEdit = (asset: any) => {
    setEditingAssetId(asset.id);
    setEditingHasImages((asset.mediaUrls?.length || 0) > 0);
    setTitle(asset.title || '');
    setDescription(asset.description || '');
    setPrice(asset.price?.toString() || '');
    setCategory(asset.category || 'design');
    setStatus(asset.status || 'available');
    setLatitude(asset.latitude != null ? String(asset.latitude) : '');
    setLongitude(asset.longitude != null ? String(asset.longitude) : '');
    setLocationName(asset.locationName || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingAssetId(null);
    setEditingHasImages(false);
    setTitle('');
    setDescription('');
    setPrice('');
    setCategory('design');
    setStatus('available');
    setLatitude('');
    setLongitude('');
    setLocationName('');
    setImageFiles(null);
    setDocFiles(null);
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();

    if ((latitude.trim() !== '' || longitude.trim() !== '') && (pinLat === null || pinLng === null)) {
      toast.error(t('form.locationInvalid'));
      return;
    }
    // At least one picture is required (when editing, the existing pictures count)
    if (!(imageFiles && imageFiles.length > 0) && !(editingAssetId && editingHasImages)) {
      toast.error('Please add at least one image.');
      return;
    }
    setIsSubmitting(true);

    try {
      let mediaUrls: string[] = [];
      let documentUrls: string[] = [];

      if (imageFiles && imageFiles.length > 0) {
        mediaUrls = await handleUploadFiles(imageFiles);
      }

      if (docFiles && docFiles.length > 0) {
        documentUrls = await handleUploadFiles(docFiles);
      }

      const payload: any = {
        title,
        description,
        price: Number(price),
        category,
        status,
        // null clears a location that was set before
        latitude: pinLat,
        longitude: pinLng,
        locationName: pinLat !== null && locationName.trim() ? locationName.trim() : null,
      };

      if (mediaUrls.length > 0) payload.mediaUrls = mediaUrls;
      if (documentUrls.length > 0) payload.documentUrls = documentUrls;

      if (editingAssetId) {
        await api.put(`/asset/${editingAssetId}`, payload);
        toast.success(t('editModal.success'));
        handleCancelEdit();
      } else {
        await api.post('/asset', payload);
        toast.success(t('createSuccess'));
        handleCancelEdit();
      }

      mutate();
    } catch (error: any) {
      toast.error(error.response?.data?.message || t('createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAsset = async (id: string, assetTitle: string) => {
    if (!confirm(t('confirmDelete', { title: assetTitle }))) return;

    try {
      await api.delete(`/asset/${id}`);
      toast.success(t('deleteSuccess'));
      mutate();
    } catch (error) {
      toast.error(t('deleteError'));
    }
  };

  const handleOfferStatusChange = async (offerId: string, newStatus: 'accepted' | 'rejected') => {
    try {
      await api.patch(`/asset/offer/${offerId}/status`, { status: newStatus });
      toast.success(t('offers.statusSuccess'));
      fetchOffers();
    } catch (error) {
      toast.error('Failed to update offer status');
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'design':
        return <Home className="w-4 h-4 text-blue-700" />;
      case 'land':
        return <MapPin className="w-4 h-4 text-emerald-700" />;
      case 'material':
        return <Package className="w-4 h-4 text-amber-700" />;
      case 'tool':
        return <Wrench className="w-4 h-4 text-purple-700" />;
      default:
        return <Building className="w-4 h-4 text-blue-700" />;
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Navigation Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-5 gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
              <p className="text-xs text-slate-600 mt-0.5">{t('subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <GoogleTranslate />
            <Link
              href="/marketplace"
              target="_blank"
              className="text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-lg text-blue-700 transition-colors"
            >
              {t('liveMarketplaceLink')}
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-50 border border-slate-200 rounded-xl p-1.5 w-fit gap-2">
          <button
            onClick={() => setActiveTab('listings')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'listings'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>{t('tabs.listings')}</span>
          </button>
          <button
            onClick={() => setActiveTab('offers')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'offers'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>{t('tabs.offers', { count: offers.length })}</span>
          </button>
        </div>

        {activeTab === 'offers' ? (
          /* Offers Management Tab */
          <div className="space-y-6">
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl shadow-xl">
              <h2 className="text-lg font-bold text-slate-900 mb-1">{t('offers.title')}</h2>
              <p className="text-xs text-slate-600">Review, negotiate, accept, or reject client purchase and site visit proposals.</p>
            </div>

            {isLoadingOffers ? (
              <div className="text-center py-20 text-slate-600 text-sm bg-slate-50 border border-slate-200 rounded-2xl">
                Loading offers...
              </div>
            ) : offers.length === 0 ? (
              <div className="text-center py-20 text-slate-600 text-sm bg-slate-50 border border-slate-200 rounded-2xl">
                {t('offers.empty')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {offers.map((offer) => (
                  <div
                    key={offer.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-6 shadow-lg flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">{t('offers.buyer')}</span>
                          <h3 className="text-base font-bold text-slate-900">{offer.senderName}</h3>
                        </div>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full border font-bold uppercase ${
                          offer.status === 'accepted' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          offer.status === 'rejected' ? 'bg-red-50 text-red-600 border-red-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {t(`offers.statusValues.${offer.status}` as any) || offer.status}
                        </span>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
                        <div className="flex justify-between items-center text-slate-700">
                          <span className="text-slate-500">{t('offers.asset')}:</span>
                          <span className="font-semibold text-slate-900 truncate max-w-[200px]">{offer.asset?.title || 'Unknown Listing'}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-700">
                          <span className="text-slate-500">{t('offers.offered')}:</span>
                          <span className="font-bold text-blue-700 text-sm">${Number(offer.offerAmount).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600 pt-1 border-t border-slate-200">
                          <Mail className="w-3.5 h-3.5" />
                          <a href={`mailto:${offer.senderEmail}`} className="hover:text-blue-700 truncate">{offer.senderEmail}</a>
                        </div>
                        {offer.senderPhone && (
                          <div className="flex items-center gap-2 text-slate-600">
                            <Phone className="w-3.5 h-3.5" />
                            <a href={`tel:${offer.senderPhone}`} className="hover:text-blue-700">{offer.senderPhone}</a>
                          </div>
                        )}
                        {offer.message && (
                          <div className="pt-2 border-t border-slate-200 text-slate-700 italic">
                            "{offer.message}"
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 pt-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(offer.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Offer Actions */}
                    {offer.status === 'pending' && (
                      <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
                        <button
                          onClick={() => handleOfferStatusChange(offer.id, 'accepted')}
                          className="flex-1 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs rounded-lg font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('offers.actions.accept')}</span>
                        </button>
                        <button
                          onClick={() => handleOfferStatusChange(offer.id, 'rejected')}
                          className="flex-1 py-2 bg-red-50 hover:bg-red-900 text-red-600 border border-red-800 text-xs rounded-lg font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t('offers.actions.reject')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Main Listings Grid Layout */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Form Column */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-xl h-fit space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  {editingAssetId ? <Edit className="w-5 h-5 text-blue-700" /> : <Plus className="w-5 h-5 text-blue-700" />}
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingAssetId ? t('editModal.title') : t('form.heading')}
                  </h2>
                </div>
                {editingAssetId && (
                  <button
                    onClick={handleCancelEdit}
                    className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveAsset} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.assetTitle')} *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t('form.assetTitlePlaceholder')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.description')} *</label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('form.descriptionPlaceholder')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.price')} *</label>
                    <input
                      type="number"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="12000"
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.category')}</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="design">{t('categories.design')}</option>
                      <option value="land">{t('categories.land')}</option>
                      <option value="material">{t('categories.material')}</option>
                      <option value="tool">{t('categories.tool')}</option>
                      <option value="object">{t('categories.object')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.status')}</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="available">{t('statuses.available')}</option>
                    <option value="pending">{t('statuses.pending')}</option>
                    <option value="sold">{t('statuses.sold')}</option>
                  </select>
                </div>

                {/* Location */}
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-red-600" /> {t('form.location')}
                    </label>
                    <p className="text-[11px] text-slate-500">{t('form.locationHelp')}</p>
                  </div>
                  <LocationPicker
                    latitude={pinLat !== null && pinLng !== null ? pinLat : null}
                    longitude={pinLat !== null && pinLng !== null ? pinLng : null}
                    onChange={(lat, lng) => {
                      setLatitude(String(lat));
                      setLongitude(String(lng));
                    }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.latitude')}</label>
                      <input type="text" inputMode="decimal" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="3.848"
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.longitude')}</label>
                      <input type="text" inputMode="decimal" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="11.502"
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t('form.locationName')}</label>
                    <input type="text" maxLength={200} value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder={t('form.locationNamePlaceholder')}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                  </div>
                  {(latitude || longitude || locationName) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLatitude('');
                        setLongitude('');
                        setLocationName('');
                      }}
                      className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
                    >
                      {t('form.clearLocation')}
                    </button>
                  )}
                </div>

                {/* Media File Upload */}
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-blue-700" /> {t('form.images')}
                    </label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      required={!(editingAssetId && editingHasImages)}
                      onChange={(e) => setImageFiles(e.target.files)}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-700" /> {t('form.documents')}
                    </label>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => setDocFiles(e.target.files)}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{editingAssetId ? t('editModal.saving') : t('form.submitting')}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>{editingAssetId ? t('editModal.saveBtn') : t('form.submitButton')}</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Active Inventory Column */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                {t('inventory.heading', { count: assets?.length || 0 })}
              </h2>

              {isLoading && (
                <p className="text-blue-700 text-sm py-8 text-center">{t('inventory.loading')}</p>
              )}

              {isError && (
                <p className="text-red-600 text-sm p-4 bg-red-50/50 rounded-lg border border-red-200">
                  {t('inventory.loadError')}
                </p>
              )}

              {assets && assets.length === 0 && (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
                  {t('inventory.empty')}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets?.map((asset: any) => (
                  <div
                    key={asset.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-lg flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(asset.category)}
                          <span className="text-xs uppercase font-bold text-slate-700">
                            {asset.category}
                          </span>
                        </div>
                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded border bg-white text-blue-700 border-slate-200">
                          {asset.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{asset.title}</h3>
                        <p className="text-sm text-slate-600 line-clamp-2 mt-1">{asset.description}</p>
                      </div>

                      <div className="text-base font-extrabold text-blue-700">
                        ${Number(asset.price).toLocaleString()}
                      </div>
                    </div>

                    {/* Attached Media Counter & Actions */}
                    <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600">
                      <div className="flex items-center gap-3">
                        <span>🖼️ {t('inventory.rendersCount', { count: asset.mediaUrls?.length || 0 })}</span>
                        <span>📄 {t('inventory.specsCount', { count: asset.documentUrls?.length || 0 })}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleStartEdit(asset)}
                          className="p-2 bg-slate-100 hover:bg-slate-200 text-blue-700 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                          title={t('inventory.editTitle')}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAsset(asset.id, asset.title)}
                          className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg transition-colors cursor-pointer"
                          title={t('inventory.deleteTitle')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}