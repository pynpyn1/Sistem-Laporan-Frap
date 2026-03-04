import React, { useState, useEffect, useMemo } from 'react';
import { 
  Save, Download, Edit, Trash2, PlusCircle, X, CalendarDays, BarChart3, 
  Loader2, Database, AlertCircle, CheckCircle2, TrendingUp, Package, Receipt, Info
} from 'lucide-react';

// --- CSS Animasi & Gaya ---
const customStyles = `
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(100%); }
    to { opacity: 1; transform: translateX(0); }
  }
  .animate-fade-in-up {
    animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    opacity: 0;
  }
  .animate-fade-in {
    animation: fadeIn 0.4s ease-in-out forwards;
  }
  .animate-slide-in-right {
    animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  
  /* Scrollbar Kustom */
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
  ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
`;

// --- Fungsi Bantuan ---
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
};

const getMonthName = (monthIndex) => {
  const months = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
  return months[monthIndex];
};

const formatDateToIndonesian = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return `${date.getDate()} ${getMonthName(date.getMonth())} ${date.getFullYear()}`;
};

export default function App() {
  // --- STATE ---
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [dbStatus, setDbStatus] = useState('connecting'); 
  const [debugUrl, setDebugUrl] = useState(''); 
  
  // State Notifikasi
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 5000);
  };

  // State Formulir
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formItems, setFormItems] = useState([{ id: Date.now(), productCode: '', price: '', qty: 1 }]);
  const [editingSaleId, setEditingSaleId] = useState(null);
  const [selectedMonthYear, setSelectedMonthYear] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });

  // --- API URL KINI DISEREDERHANAKAN ---
  // Vite Proxy akan menangani penerusan (forwarding) ke port 8000 secara otomatis
  const API_URL = typeof window !== 'undefined' && (window.location.protocol === 'blob:' || window.location.hostname.includes('usercontent.goog'))
    ? 'http://127.0.0.1:8000/api/sales' // Mode Preview AI Canvas
    : '/api/sales'; // Mode Lokal Komputer Anda

  // --- MENGAMBIL DATA DARI MYSQL ---
  useEffect(() => {
    setDebugUrl(API_URL);
    fetchSalesData();
  }, []);

  const fetchSalesData = async () => {
    setIsLoading(true);
    setDbStatus('connecting');
    try {
      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: Laravel tidak merespons rute API`);
      }
      
      const data = await response.json();
      
      const formattedData = data.map(item => ({
        ...item,
        productCode: item.product_code || item.productCode 
      }));
      
      setSales(formattedData);
      setDbStatus('connected');
    } catch (error) {
      let errorMsg = error.message;
      if (errorMsg === 'Failed to fetch' || error.name === 'TypeError') {
         errorMsg = 'Gagal memanggil API. Pastikan Laravel (127.0.0.1:8000) menyala.';
      }
      
      console.error("Fetch API Error:", errorMsg);
      showNotification(errorMsg, 'error');
      setDbStatus('error');
      setSales([]); 
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGIKA FORMULIR BANYAK BARIS ---
  const handleAddItemRow = () => {
    setFormItems([...formItems, { id: Date.now(), productCode: '', price: '', qty: 1 }]);
  };

  const handleRemoveItemRow = (id) => {
    if (formItems.length > 1) {
      setFormItems(formItems.filter(item => item.id !== id));
    }
  };

  const handleItemChange = (id, field, value) => {
    setFormItems(formItems.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const calculateGrandTotal = () => {
    return formItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.qty || 1)), 0);
  };

  // --- MENYIMPAN KE MYSQL ---
  const handleSaleSubmit = async (e) => {
    e.preventDefault();
    
    if (dbStatus === 'error') {
      showNotification('Koneksi Terputus. Muat Ulang Koneksi terlebih dahulu.', 'error');
      return;
    }

    setIsSaving(true);

    if (editingSaleId) {
      const item = formItems[0];
      const updatedSale = {
        date: formDate,
        product_code: item.productCode,
        qty: Number(item.qty),
        price: Number(item.price),
        total: Number(item.price) * Number(item.qty)
      };

      try {
        const res = await fetch(`${API_URL}/${editingSaleId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(updatedSale)
        });
        
        if (!res.ok) throw new Error(`Gagal Update (Error ${res.status})`);
        
        showNotification('Transaksi Berhasil Diperbarui!');
        await fetchSalesData(); 
        
        setEditingSaleId(null);
        setFormItems([{ id: Date.now(), productCode: '', price: '', qty: 1 }]);
      } catch (error) {
        showNotification(`Gagal: ${error.message}`, 'error');
      }
    } else {
      const newSalesArray = formItems
        .filter(item => item.productCode.trim() !== '') 
        .map(item => ({
            date: formDate,
            product_code: item.productCode,
            qty: Number(item.qty),
            price: Number(item.price),
            total: Number(item.price) * Number(item.qty)
        }));

      if (newSalesArray.length > 0) {
        try {
          const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ sales: newSalesArray })
          });
          
          if (!res.ok) throw new Error(`Error ${res.status}`);
          
          showNotification('Transaksi Harian Berhasil Disimpan!');
          await fetchSalesData(); 
          
          setFormItems([{ id: Date.now(), productCode: '', price: '', qty: 1 }]);
        } catch (error) {
          showNotification(`Gagal: ${error.message}`, 'error');
        }
      } else {
         showNotification('Mohon lengkapi kode barang dan harga.', 'error');
      }
    }
    setIsSaving(false);
  };

  const handleEditSale = (sale) => {
    setFormDate(sale.date);
    setFormItems([{
      id: sale.id,
      productCode: sale.productCode || sale.product_code,
      price: sale.price,
      qty: sale.qty
    }]);
    setEditingSaleId(sale.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingSaleId(null);
    setFormItems([{ id: Date.now(), productCode: '', price: '', qty: 1 }]);
  };

  const handleDeleteSale = async (id) => {
    if (confirm('Yakin ingin menghapus transaksi ini permanen dari Database?')) {
      try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Gagal Hapus');
        showNotification('Transaksi Berhasil Dihapus.');
        await fetchSalesData();
      } catch (error) {
         showNotification(`Gagal: ${error.message}`, 'error');
      }
    }
  };

  // --- LOGIKA FILTER BULANAN ---
  const availableMonths = useMemo(() => {
    const monthsSet = new Set();
    sales.forEach(s => {
      if(s.date) monthsSet.add(s.date.substring(0, 7)); 
    });
    
    const currentMonthYear = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    monthsSet.add(currentMonthYear);
    
    return Array.from(monthsSet).sort().reverse(); 
  }, [sales]);

  const { groupedSales, monthlyTotal, monthlyItemsCount } = useMemo(() => {
    const filtered = sales.filter(s => s.date && s.date.startsWith(selectedMonthYear));
    const sorted = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    const groups = {};
    let totalBulanIni = 0;
    let itemsCount = 0;

    sorted.forEach(sale => {
      if (!groups[sale.date]) groups[sale.date] = [];
      groups[sale.date].push(sale);
      totalBulanIni += Number(sale.total || 0);
      itemsCount += Number(sale.qty || 0);
    });

    return { groupedSales: groups, monthlyTotal: totalBulanIni, monthlyItemsCount: itemsCount };
  }, [sales, selectedMonthYear]);

  // --- EXPORT KE EXCEL (.xlsx) ---
  const handleDownloadExcel = () => {
    const [year, month] = selectedMonthYear.split('-');
    const monthName = getMonthName(parseInt(month) - 1);
    
    const doExport = () => {
      const XLSX = window.XLSX;
      // Menyiapkan data baris untuk Excel
      const excelRows = [];
      
      // Baris Judul
      excelRows.push(["LAPORAN PENJUALAN FRAP", "", "", "", "", ""]);
      // Baris Header
      excelRows.push(["NO", "HARI & TANGGAL", "SELL OUT", "QTY", "PRICE", "TOTAL"]);

      let dayIndex = 1;
      for (const date in groupedSales) {
        const daySales = groupedSales[date];
        let dailyTotal = 0;

        daySales.forEach((sale, idx) => {
          const no = idx === 0 ? dayIndex : "";
          const dateStr = idx === 0 ? formatDateToIndonesian(date) : "";
          const code = sale.productCode || sale.product_code;
          
          // Memasukkan baris transaksi (Harga dan Total dikonversi ke Number agar di Excel terbaca sebagai angka)
          excelRows.push([
            no, 
            dateStr, 
            code, 
            Number(sale.qty), 
            Number(sale.price), 
            Number(sale.total)
          ]);
          dailyTotal += Number(sale.total || 0);
        });

        // Baris Total Harian
        excelRows.push(["TOTAL HARIAN", "", "", "", "", dailyTotal]);
        dayIndex++;
      }

      // Baris Spasi & Total Bulanan
      excelRows.push(["", "", "", "", "", ""]);
      excelRows.push(["TOTAL BULANAN", "", "", "", "", monthlyTotal]);

      // Membuat Worksheet & Workbook Excel
      const ws = XLSX.utils.aoa_to_sheet(excelRows);
      
      // Opsional: Mengatur lebar kolom agar lebih rapi
      ws['!cols'] = [
        { wch: 15 }, // NO
        { wch: 25 }, // HARI & TANGGAL
        { wch: 25 }, // SELL OUT
        { wch: 10 }, // QTY
        { wch: 15 }, // PRICE
        { wch: 20 }  // TOTAL
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan Penjualan");

      // Mengunduh file Excel (.xlsx)
      XLSX.writeFile(wb, `Laporan_Penjualan_${monthName}_${year}.xlsx`);
    };

    // Muat script SheetJS secara otomatis jika belum ada agar terhindar dari error module
    if (typeof window.XLSX === 'undefined') {
      showNotification('Menyiapkan dokumen Excel...', 'success');
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      script.onload = doExport;
      document.head.appendChild(script);
    } else {
      doExport();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12 selection:bg-blue-200">
      <style>{customStyles}</style>

      {/* --- NOTIFIKASI POP-UP --- */}
      {notification.show && (
        <div className={`fixed top-24 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl animate-slide-in-right ${notification.type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'}`}>
          {notification.type === 'error' ? <AlertCircle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
          <p className="font-medium text-sm">{notification.message}</p>
        </div>
      )}
      
      {/* --- HEADER --- */}
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-40 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-4 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600/20 rounded-xl border border-blue-500/30">
              <Database className="w-7 h-7 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                FRAP Sayangkuu
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dbStatus === 'connected' ? 'bg-emerald-400' : (dbStatus === 'error' ? 'bg-red-400' : 'bg-amber-400')}`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dbStatus === 'connected' ? 'bg-emerald-500' : (dbStatus === 'error' ? 'bg-red-500' : 'bg-amber-500')}`}></span>
                </div>
                <p className="text-slate-400 text-xs font-semibold tracking-wide uppercase">
                  {dbStatus === 'connected' ? 'MySQL Online' : (dbStatus === 'connecting' ? 'Memuat Database...' : 'Koneksi Terputus')}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700/50 flex flex-col items-end gap-1">
             <div className="flex items-center gap-2">
               <CalendarDays className="w-4 h-4 text-slate-400" />
               <span className="font-semibold tracking-wide text-sm">{formatDateToIndonesian(new Date().toISOString())}</span>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        
        {/* --- KARTU RINGKASAN (DASHBOARD STATS) --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up">
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-50 rounded-full group-hover:scale-110 transition-transform duration-500"></div>
              <div className="relative z-10">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-blue-500"/> Total Saat ini</p>
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">
                  {isLoading ? <span className="text-slate-300 text-xl">Memuat...</span> : formatCurrency(monthlyTotal)}
                </h3>
                <p className="text-xs text-slate-400 mt-2 font-medium">Data {getMonthName(parseInt(selectedMonthYear.split('-')[1])-1)}</p>
              </div>
           </div>

           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-50 rounded-full group-hover:scale-110 transition-transform duration-500"></div>
              <div className="relative z-10">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2"><Package className="w-4 h-4 text-emerald-500"/> Barang Terjual</p>
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">
                   {isLoading ? <span className="text-slate-300 text-xl">...</span> : `${monthlyItemsCount} Unit`}
                </h3>
                 <p className="text-xs text-slate-400 mt-2 font-medium">Total keseluruhan kuantitas</p>
              </div>
           </div>

           <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-6 rounded-2xl shadow-lg shadow-indigo-200 relative overflow-hidden group hover:shadow-xl transition-shadow text-white flex flex-col justify-center">
              <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-bl-full group-hover:bg-white/10 transition-colors duration-500"></div>
              <div className="relative z-10 h-full flex flex-col justify-center">
                <p className="text-sm font-bold text-blue-100 uppercase tracking-wider mb-3 flex items-center gap-2"><Receipt className="w-4 h-4"/> Download Laporan</p>
                <button 
                  onClick={handleDownloadExcel}
                  disabled={Object.keys(groupedSales).length === 0}
                  className="w-full py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 border border-white/20 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all backdrop-blur-sm shadow-sm"
                >
                  <Download className="w-5 h-5" />
                  UNDUH EXCEL (.xlsx)
                </button>
              </div>
           </div>
        </div>
          
        {/* --- FORMULIR INPUT --- */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200/60 animate-fade-in-up delay-100">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 pb-4 border-b border-slate-100 gap-4">
            <h2 className="text-xl font-bold flex items-center gap-3 text-slate-800">
              {editingSaleId ? (
                <span className="flex items-center gap-2 text-amber-600 bg-amber-50 px-4 py-2 rounded-xl border border-amber-100">
                  <Edit className="w-5 h-5" /> Edit Transaksi MySQL
                </span>
              ) : (
                <span className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
                  <PlusCircle className="w-5 h-5" /> Input Penjualan Baru
                </span>
              )}
            </h2>
            {editingSaleId && (
               <button type="button" onClick={handleCancelEdit} className="text-sm px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-sm">
                 <X className="w-4 h-4" /> Batal Edit
               </button>
            )}
          </div>
          
          <form onSubmit={handleSaleSubmit}>
            <div className="mb-6 w-full sm:w-64 group">
              <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 group-focus-within:text-emerald-600 transition-colors">Pilih Tanggal Transaksi</label>
              <input 
                type="date" required
                value={formDate} 
                onChange={e => setFormDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 outline-none transition-all font-semibold text-slate-700 shadow-sm"
              />
            </div>

            <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-200/50 mb-8 shadow-inner">
              <div className="hidden lg:grid grid-cols-12 gap-4 mb-3 px-2">
                <div className="col-span-5 text-xs font-bold text-slate-400 uppercase tracking-wider">Kode Barang (Sesuai Nota)</div>
                <div className="col-span-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Harga Jual Satuan</div>
                <div className="col-span-2 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">QTY</div>
                <div className="col-span-2 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Subtotal</div>
              </div>

              <div className="space-y-4">
                {formItems.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start lg:items-center bg-white p-5 lg:p-2 border border-slate-200 lg:border-transparent rounded-xl hover:bg-white lg:hover:shadow-sm lg:hover:border-slate-200 transition-all animate-fade-in relative group shadow-sm lg:shadow-none">
                    
                    {/* Tombol Hapus Mobile */}
                    {!editingSaleId && formItems.length > 1 && (
                      <button type="button" onClick={() => handleRemoveItemRow(item.id)} className="lg:hidden absolute top-4 right-4 text-slate-400 hover:text-red-500 p-1" title="Hapus Baris">
                        <X className="w-5 h-5" />
                      </button>
                    )}

                    <div className="col-span-1 lg:col-span-5">
                      <label className="lg:hidden text-xs font-bold text-slate-400 mb-1.5 block uppercase tracking-wider">Kode Barang</label>
                      <input 
                        type="text" required
                        value={item.productCode} 
                        onChange={e => handleItemChange(item.id, 'productCode', e.target.value)}
                        placeholder="Ketik Kode Barang..."
                        className="w-full px-4 py-3 bg-slate-50 lg:bg-transparent border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white outline-none font-semibold text-slate-700 transition-all placeholder-slate-300"
                      />
                    </div>
                    
                    <div className="col-span-1 lg:col-span-3">
                      <label className="lg:hidden text-xs font-bold text-slate-400 mb-1.5 block uppercase tracking-wider">Harga Satuan</label>
                      <div className="relative">
                        <span className="absolute left-4 top-3.5 text-slate-400 text-sm font-bold">Rp</span>
                        <input 
                          type="number" required min="0"
                          value={item.price} 
                          onChange={e => handleItemChange(item.id, 'price', e.target.value)}
                          placeholder="0"
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 lg:bg-transparent border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white outline-none font-semibold text-slate-700 transition-all"
                        />
                      </div>
                    </div>
                    
                    <div className="col-span-1 lg:col-span-2">
                      <label className="lg:hidden text-xs font-bold text-slate-400 mb-1.5 block uppercase tracking-wider">QTY</label>
                      <input 
                        type="number" required min="1"
                        value={item.qty} 
                        onChange={e => handleItemChange(item.id, 'qty', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 lg:bg-transparent border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white outline-none font-semibold text-slate-700 lg:text-center transition-all"
                      />
                    </div>
                    
                    <div className="col-span-1 lg:col-span-2 flex justify-between lg:justify-end items-center gap-3 pt-2 border-t border-slate-100 lg:border-none lg:pt-0 mt-2 lg:mt-0">
                      <span className="lg:hidden text-xs font-bold text-slate-400 uppercase tracking-wider">Subtotal:</span>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-slate-700 text-lg">
                          {formatCurrency(Number(item.price || 0) * Number(item.qty || 1))}
                        </span>
                        {!editingSaleId && formItems.length > 1 && (
                          <button type="button" onClick={() => handleRemoveItemRow(item.id)} className="hidden lg:flex text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-all" title="Hapus Baris">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!editingSaleId && (
                <button type="button" onClick={handleAddItemRow} className="mt-5 text-sm text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-2 px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100/70 rounded-xl transition-all border border-emerald-100/50 w-full sm:w-auto justify-center shadow-sm">
                  <PlusCircle className="w-5 h-5" /> Tambah Baris Transaksi
                </button>
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-800 p-6 sm:p-5 rounded-2xl text-white shadow-xl shadow-slate-200 relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
              
               <div className="mb-6 sm:mb-0 relative z-10 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto text-center sm:text-left">
                <span className="text-slate-300 font-medium uppercase tracking-wider text-sm">Estimasi Total Penjualan:</span>
                <strong className="text-3xl font-black tracking-tight text-emerald-400">{formatCurrency(calculateGrandTotal())}</strong>
              </div>
              
              <button 
                type="submit" 
                disabled={isSaving || dbStatus === 'error'}
                className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-600 text-slate-900 disabled:text-slate-400 font-black tracking-wide uppercase text-sm rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95 relative z-10"
              >
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {isSaving ? 'MEMPROSES...' : (editingSaleId ? 'SIMPAN PERUBAHAN' : 'SIMPAN LAPORAN')}
              </button>
            </div>
          </form>
        </div>

        {/* --- TABEL DATA --- */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden animate-fade-in-up delay-200">
          <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                 <h3 className="text-xl font-bold text-slate-800 tracking-tight">Data Laporan FRAP</h3>
                 <p className="text-sm text-slate-500 mt-1 font-medium">Rekap penjualan frap yang tersimpan secara permanen</p>
              </div>
            </div>
            
            <div className="relative w-full sm:w-auto">
              <select 
                value={selectedMonthYear}
                onChange={(e) => setSelectedMonthYear(e.target.value)}
                className="w-full sm:w-48 pl-5 pr-12 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none font-bold text-slate-700 shadow-sm transition-all appearance-none cursor-pointer"
              >
                {availableMonths.map(my => {
                  const [year, month] = my.split('-');
                  return <option key={my} value={my}>{getMonthName(parseInt(month)-1)} {year}</option>
                })}
              </select>
              <div className="absolute right-4 top-3.5 pointer-events-none">
                <CalendarDays className="w-5 h-5 text-slate-400" />
              </div>
            </div>
          </div>

          {isLoading ? (
             <div className="py-24 flex flex-col items-center justify-center gap-4 bg-slate-50/30">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                <p className="text-slate-500 font-bold uppercase tracking-widest text-sm">Menyinkronkan Data Server...</p>
             </div>
          ) : dbStatus === 'error' ? (
             <div className="py-24 flex flex-col items-center justify-center gap-4 bg-red-50/30 px-4 text-center">
                <AlertCircle className="w-16 h-16 text-red-400 mb-2" />
                <h3 className="text-xl font-black text-slate-800">Koneksi Database Terputus (404 / Gagal)</h3>
                <p className="text-slate-500 font-medium max-w-md">Sistem gagal mencari rute API di <strong>{debugUrl}</strong>. Pastikan server Laravel Anda menyala di port 8000.</p>
                <div className="flex gap-3 mt-4">
                  <button onClick={fetchSalesData} className="px-6 py-2.5 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-700 shadow-md transition-all">Muat Ulang Koneksi</button>
                </div>
             </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/50 border-b border-slate-200 text-slate-500 text-xs font-black uppercase tracking-widest">
                  <th className="px-6 py-5 border-r border-slate-100 text-center w-16">NO</th>
                  <th className="px-6 py-5 border-r border-slate-100 min-w-[180px]">HARI & TANGGAL</th>
                  <th className="px-6 py-5 border-r border-slate-100">KODE BARANG</th>
                  <th className="px-6 py-5 border-r border-slate-100 text-center w-20">QTY</th>
                  <th className="px-6 py-5 border-r border-slate-100 text-right min-w-[140px]">HARGA</th>
                  <th className="px-6 py-5 border-r border-slate-100 text-right min-w-[150px]">TOTAL</th>
                  <th className="px-6 py-5 text-center w-28">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.keys(groupedSales).length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-20 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <div className="p-5 bg-slate-100 rounded-full">
                          <Info className="w-10 h-10 text-slate-400" />
                        </div>
                        <p className="font-bold text-slate-500 text-lg">Belum Ada Transaksi</p>
                        <p className="text-slate-400 text-sm">Gunakan formulir di atas untuk menyimpan data ke database.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  Object.keys(groupedSales).map((date, index) => {
                    const daySales = groupedSales[date];
                    let dailyTotal = 0;
                    const dayIndex = index + 1;

                    return (
                      <React.Fragment key={date}>
                        {daySales.map((sale, idx) => {
                          dailyTotal += Number(sale.total || 0);
                          return (
                            <tr key={sale.id} className="hover:bg-blue-50/40 group transition-all duration-200">
                              <td className="px-6 py-4 border-r border-slate-100/50 text-center text-sm font-bold text-slate-400">{idx === 0 ? dayIndex : ''}</td>
                              <td className="px-6 py-4 border-r border-slate-100/50 font-black text-sm text-slate-700">
                                {idx === 0 ? formatDateToIndonesian(date) : ''}
                              </td>
                              <td className="px-6 py-4 border-r border-slate-100/50 text-sm font-bold text-slate-600">
                                <span className="bg-slate-100 group-hover:bg-white px-3 py-1.5 rounded-md border border-slate-200 group-hover:border-blue-200 group-hover:text-blue-700 transition-colors">{sale.productCode || sale.product_code}</span>
                              </td>
                              <td className="px-6 py-4 border-r border-slate-100/50 text-center text-sm font-black text-slate-700">{sale.qty}</td>
                              <td className="px-6 py-4 border-r border-slate-100/50 text-right text-sm text-slate-500 font-bold">{formatCurrency(sale.price)}</td>
                              <td className="px-6 py-4 border-r border-slate-100/50 text-right font-black text-sm text-slate-800">{formatCurrency(sale.total)}</td>
                              <td className="px-6 py-4 text-center">
                                <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                  <button onClick={() => handleEditSale(sale)} className="p-2 text-blue-500 bg-blue-50 hover:bg-blue-500 hover:text-white rounded-lg transition-all shadow-sm" title="Edit Baris Ini"><Edit className="w-4 h-4" /></button>
                                  <button onClick={() => handleDeleteSale(sale.id)} className="p-2 text-red-500 bg-red-50 hover:bg-red-500 hover:text-white rounded-lg transition-all shadow-sm" title="Hapus"><Trash2 className="w-4 h-4" /></button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50/50 border-t border-slate-200 border-b-4 border-b-slate-100">
                          <td colSpan="5" className="px-6 py-4 border-r border-slate-200/50 text-right font-black text-slate-400 text-xs tracking-widest uppercase">TOTAL HARIAN</td>
                          <td className="px-6 py-4 border-r border-slate-200/50 text-right font-black text-emerald-600 text-base">{formatCurrency(dailyTotal)}</td>
                          <td className="px-6 py-4"></td>
                        </tr>
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}
        </div>
        
      </main>
    </div>
  );
}