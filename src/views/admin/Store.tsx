import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { settingsService } from '../../services/settingsService';
import { useToastStore } from '../../store/useToastStore';
import { useAuthStore } from '../../store/useAuthStore';
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  Users,
  CreditCard,
  DollarSign,
  Coffee,
  PlusCircle,
  Receipt,
  ChevronRight,
  X,
  Sparkles,
  Filter,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Edit,
  ArrowUpRight,
  Package,
  CheckCircle,
  Clock,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
  stock: number;
  unit_name?: string;
}

export function Store() {
  const toast = useToastStore((s) => s.show);
  const { user, profile } = useAuthStore();
  
  // Tabs: 'pos' | 'tabs' | 'inventory' | 'history' | 'cash_audit'
  const [activeTab, setActiveTab] = useState<'pos' | 'tabs' | 'inventory' | 'history' | 'cash_audit'>('pos');
  
  // Data lists
  const [products, setProducts] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [inventorySearch, setInventorySearch] = useState<string>('');
  
  // Pagination & Tabs Search
  const [inventoryPage, setInventoryPage] = useState<number>(1);
  const [tabSearch, setTabSearch] = useState<string>('');
  const INVENTORY_PAGE_SIZE = 10;

  // Sales History Pagination & Search
  const [historyPage, setHistoryPage] = useState<number>(1);
  const [historySearch, setHistorySearch] = useState<string>('');
  const SALES_PAGE_SIZE = 10;

  // Reset inventory page when search changes
  useEffect(() => {
    setInventoryPage(1);
  }, [inventorySearch]);

  // Reset history page when search changes
  useEffect(() => {
    setHistoryPage(1);
  }, [historySearch]);
  
  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedClient, setSelectedClient] = useState<any>(null); // null means Anónimo/Ocasional
  const [cartClientSearch, setCartClientSearch] = useState<string>('');
  const [isCartClientDropdownOpen, setIsCartClientDropdownOpen] = useState<boolean>(false);
  const [paymentOption, setPaymentOption] = useState<'paid' | 'pending'>('paid'); // paid = Inmediato, pending = Cuenta del cliente
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'tab'>('cash');
  
  // Modals / Inputs
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [editingProductData, setEditingProductData] = useState<any>(null);
  
  // View Details Modal for Cash Register Session
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);

  // Custom Confirm Dialog State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: 'Bebidas',
    unit_name: 'Unidad',
    weight_lb: '',
    scoops_per_lb: '15',
    supplement_type: 'proteina', // 'proteina' | 'creatina_pre'
    presentation_preset: '', // '300g' | '310g' | '360g' | '1lb' | '2lb' | '5lb' | '10lb' | 'custom'
    custom_unit: 'LB'
  });
  
  // Outstanding Tabs State (Grouped pending sales)
  const [selectedTabClient, setSelectedTabClient] = useState<any>(null);
  const [checkoutTabModalOpen, setCheckoutTabModalOpen] = useState(false);
  const [checkoutTabMethod, setCheckoutTabMethod] = useState<'cash' | 'transfer'>('cash');
  
  // View Ticket Modal
  const [selectedHistorySale, setSelectedHistorySale] = useState<any>(null);
  const [viewTicketModalOpen, setViewTicketModalOpen] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  // --- ARQUEO DE CAJA STATE & HANDLERS ---
  const [registerHistory, setRegisterHistory] = useState<any[]>([]);

  const [registerSession, setRegisterSession] = useState<any>({
    isOpen: false,
    openedAt: null,
    closedAt: null,
    openedBy: 'Recepcionista/Admin',
    openingBalance: 0,
    notes: '',
    actualCash: 0
  });

  const [isLoadingArqueo, setIsLoadingArqueo] = useState(false);

  useEffect(() => {
    const loadArqueoData = async () => {
      setIsLoadingArqueo(true);
      try {
        const history = await adminService.getCashRegisterHistory();
        // Map DB fields to component state names
        const mappedHistory = (history || []).map((h: any) => ({
          ...h,
          isOpen: h.is_open,
          openedAt: h.opened_at,
          closedAt: h.closed_at,
          openedBy: h.opened_by,
          openingBalance: h.opening_balance,
          cashInflows: h.cash_inflows,
          transferInflows: h.transfer_inflows,
          expectedBalance: h.expected_balance,
          actualBalanceEntered: h.actual_balance,
          actualCash: h.actual_balance
        }));
        setRegisterHistory(mappedHistory);
        
        const openedByUser = profile?.full_name || user?.email || 'Administración';
        const openSession = await adminService.getCurrentOpenSession(openedByUser);
        if (openSession) {
          setRegisterSession({
            ...openSession,
            dbId: openSession.id, // Save actual DB ID
            isOpen: true,
            openedAt: openSession.opened_at,
            openedBy: openSession.opened_by,
            openingBalance: openSession.opening_balance,
            notes: openSession.notes,
            actualCash: openSession.actual_balance || openSession.opening_balance
          });
        } else {
          setRegisterSession({
            isOpen: false,
            openedAt: null,
            closedAt: null,
            openedBy: 'Recepcionista/Admin',
            openingBalance: 0,
            notes: '',
          });
        }
      } catch (err) {
        console.error('Error loading arqueo data:', err);
      } finally {
        setIsLoadingArqueo(false);
      }
    };
    loadArqueoData();
  }, [profile, user]);

  const [openingBalanceInput, setOpeningBalanceInput] = useState<string>('0');
  const [actualCashInput, setActualCashInput] = useState<string>('');
  const [registerNotesInput, setRegisterNotesInput] = useState<string>('');

  const [registerHistoryPage, setRegisterHistoryPage] = useState<number>(1);
  const [registerHistoryDateFrom, setRegisterHistoryDateFrom] = useState<string>('');
  const [registerHistoryDateTo, setRegisterHistoryDateTo] = useState<string>('');
  const REGISTER_HISTORY_PAGE_SIZE = 10;

  const getSessionInflows = () => {
    if (!registerSession.isOpen || !registerSession.openedAt) {
      return { cash: 0, transfer: 0, count: 0 };
    }
    
    const openingTime = new Date(registerSession.openedAt).getTime();
    
    const sessionSales = sales.filter(s => {
      const saleTime = new Date(s.created_at).getTime();
      return saleTime >= openingTime && s.payment_status === 'paid';
    });
    
    const cash = sessionSales
      .filter(s => s.payment_method === 'cash')
      .reduce((acc, s) => acc + Number(s.total_amount), 0);
      
    const transfer = sessionSales
      .filter(s => s.payment_method === 'transfer')
      .reduce((acc, s) => acc + Number(s.total_amount), 0);
      
    return { cash, transfer, count: sessionSales.length };
  };

  const handleOpenRegister = async (openingBalance: number) => {
    setIsLoadingArqueo(true);
    try {
      const openingData = {
        openedAt: new Date().toISOString(),
        openedBy: profile?.full_name || user?.email || 'Administración',
        openingBalance,
        notes: ''
      };
      
      const session = await adminService.openCashRegister(openingData);
      
      const newSession = {
        ...session,
        dbId: session.id,
        isOpen: true,
        openedAt: session.opened_at,
        openedBy: session.opened_by,
        openingBalance: session.opening_balance,
        notes: session.notes,
        actualCash: session.opening_balance
      };
      
      setRegisterSession(newSession);
      setActualCashInput('');
      toast(`Caja abierta con éxito. Saldo inicial: $${openingBalance.toLocaleString()}`, 'success');
    } catch (err) {
      toast('Error al abrir la caja en el servidor', 'error');
    } finally {
      setIsLoadingArqueo(false);
    }
  };

  const handleCloseRegister = async (actualCash: number, notes: string) => {
    if (!registerSession.dbId) {
      toast('Error: No se encontró el ID de la sesión actual en el servidor.', 'error');
      return;
    }

    setIsLoadingArqueo(true);
    try {
      const inflows = getSessionInflows();
      const expected = registerSession.openingBalance + inflows.cash;
      const diff = actualCash - expected;
      
      const closingData = {
        closedAt: new Date().toISOString(),
        cashInflows: inflows.cash,
        transferInflows: inflows.transfer,
        expectedBalance: expected,
        actualBalanceEntered: actualCash,
        difference: diff,
        notes
      };
      
      await adminService.closeCashRegister(registerSession.dbId, closingData);
      
      const closedSession = {
        ...registerSession,
        ...closingData,
        isOpen: false
      };
      
      setRegisterHistory([closedSession, ...registerHistory]);
      
      const resetSession = {
        isOpen: false,
        openedAt: null,
        closedAt: null,
        openedBy: 'Recepcionista/Admin',
        openingBalance: 0,
        notes: '',
        actualCash: 0
      };
      setRegisterSession(resetSession);
      setActualCashInput('');
      setRegisterNotesInput('');
      toast('Caja cerrada con éxito y guardada en el historial del servidor.', 'success');
    } catch (err) {
      toast('Error al cerrar la caja en el servidor', 'error');
    } finally {
      setIsLoadingArqueo(false);
    }
  };
  // ----------------------------------------
  
  const categories = ['Todos', 'Bebidas', 'Suplementos', 'Snacks'];

  useEffect(() => {
    loadAllData();
    loadSettings();
    
    const onSettingsChanged = (e: any) => setSettings(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);
    return () => window.removeEventListener('app-settings-changed', onSettingsChanged);
  }, []);

  async function loadSettings() {
    try {
      const s = await settingsService.getSettings();
      setSettings(s);
    } catch(e) {
      console.error(e);
    }
  }

  async function loadAllData() {
    setLoading(true);
    try {
      const prodData = await adminService.getProducts();
      setProducts(prodData || []);
      
      const salesData = await adminService.getSales();
      setSales(salesData || []);
      
      const clientsData = await adminService.getClients();
      setClients(clientsData || []);
    } catch (e: any) {
      console.error(e);
      toast('Error al sincronizar datos de la tienda', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handlePrintTicket = (sale: any) => {
    if (!sale) return;
    toast('Iniciando impresión del recibo...', 'success');

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast('El navegador bloqueó la ventana emergente. Por favor permite las ventanas emergentes para imprimir.', 'error');
      return;
    }

    const logoHtml = settings?.logo_url 
      ? `<img src="${settings.logo_url}" alt="Logo" style="max-width: 80px; max-height: 80px; display: block; margin: 0 auto 5px auto; border-radius: 12px;" />` 
      : '';
    const gymName = settings?.gym_name || 'MONSTER CLUB';
    const taxIdHtml = settings?.tax_id ? `<p style="margin: 2px 0;">NIT: ${settings.tax_id}</p>` : '';
    const phoneHtml = settings?.contact_phone ? `<p style="margin: 2px 0;">Tel: ${settings.contact_phone}</p>` : '';
    const addressHtml = settings?.address ? `<p style="margin: 2px 0;">${settings.address}</p>` : '';

    const ref = `#${sale.id?.toUpperCase() || 'TX-LOCAL'}`;
    const fecha = formatDateTime(sale.created_at);
    const atleta = sale.user_id 
      ? (clients.find(c => c.id === sale.user_id)?.full_name || 'Atleta Vinculado')
      : 'Consumo Ocasional';
    
    const met = sale.payment_method === 'cash' 
      ? 'EFECTIVO' 
      : sale.payment_method === 'transfer' 
      ? 'TRANSFERENCIA' 
      : 'CUENTA TAB (POR COBRAR)';

    let itemsRows = '';
    if (sale.items && sale.items.length > 0) {
      sale.items.forEach((item: any) => {
        itemsRows += `
          <tr>
            <td style="padding: 3px 0; vertical-align: top;">${item.quantity}x</td>
            <td style="padding: 3px 0; vertical-align: top;">${item.product_name}</td>
            <td style="padding: 3px 0; vertical-align: top; text-align: right;">$${(item.unit_price * item.quantity).toLocaleString()}</td>
          </tr>
        `;
      });
    } else {
      itemsRows = `
        <tr>
          <td style="padding: 3px 0;">1x</td>
          <td style="padding: 3px 0;">Consumo Cafetería</td>
          <td style="padding: 3px 0; text-align: right;">$${Number(sale.total_amount).toLocaleString()}</td>
        </tr>
      `;
    }

    const total = Number(sale.total_amount).toLocaleString();
    const estado = sale.payment_status === 'paid' ? 'PAGADO COMPLETO' : 'SALDO POR PAGAR (TAB)';

    const htmlContent = `
      <html>
        <head>
          <title>Imprimir Ticket</title>
          <style>
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              margin: 0 auto;
              padding: 4mm;
              width: 76mm;
              background: #ffffff;
              color: #000000;
              font-family: 'Courier New', Courier, monospace;
              font-size: 12pt;
              line-height: 1.3;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th, td {
              font-size: 10px;
            }
          </style>
        </head>
        <body>
          <div style="text-align: center; margin-bottom: 12px; border-bottom: 2px solid #000; padding-bottom: 12px;">
            <div style="margin-bottom: 8px;">${logoHtml}</div>
            <h2 style="font-size: 18pt; font-weight: 900; margin: 0 0 4px 0; letter-spacing: 1px; text-transform: uppercase;">${gymName}</h2>
            <p style="font-size: 10pt; margin: 0; font-weight: bold; opacity: 0.8;">TIENDA Y CAFETERÍA DEPORTIVA</p>
            <div style="font-size: 9pt; margin-top: 4px; opacity: 0.7;">
              ${taxIdHtml}
              ${phoneHtml}
              ${addressHtml}
            </div>
          </div>
          
          <div style="font-size: 10px; margin-bottom: 10px; border-bottom: 1px dashed #000; padding-bottom: 8px;">
            <p style="margin: 2px 0;"><b>REF:</b> ${ref}</p>
            <p style="margin: 2px 0;"><b>FECHA:</b> ${fecha}</p>
            <p style="margin: 2px 0;"><b>ATLETA:</b> ${atleta}</p>
            <p style="margin: 2px 0;"><b>MÉTODO:</b> ${met}</p>
          </div>

          <table style="border-bottom: 1px dashed #000; margin-bottom: 10px; padding-bottom: 8px;">
            <thead>
              <tr style="border-bottom: 1px dashed #000;">
                <th style="text-align: left; padding: 3px 0;">CANT.</th>
                <th style="text-align: left; padding: 3px 0;">PRODUCTO</th>
                <th style="text-align: right; padding: 3px 0;">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 14pt; margin-top: 8px; border-top: 2px solid #000; padding-top: 6px;">
            <span>NETO TOTAL:</span>
            <span>$${total} COP</span>
          </div>

          <div style="display: flex; justify-content: space-between; font-size: 9px; margin-top: 4px; text-transform: uppercase;">
            <span>ESTADO:</span>
            <span>${estado}</span>
          </div>

          <div style="text-align: center; margin-top: 25px; border-top: 1px dashed #000; padding-top: 12px; font-size: 10pt;">
            <p style="font-weight: 900; margin: 2px 0; text-transform: uppercase;">¡Gracias por tu compra!</p>
            <p style="margin: 4px 0 0 0; font-style: italic; font-size: 8pt; opacity: 0.7;">Monster - Potenciando tu Rendimiento de Campeones</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      // Optional: Close the window after a delay if desired
      // printWindow.close();
    }, 500);
  };

  // Cart operations
  const addToCart = (product: any) => {
    if (product.stock <= 0) {
      toast('Este producto se encuentra sin stock', 'warning');
      return;
    }

    const existingIndex = cart.findIndex((item) => item.id === product.id);
    if (existingIndex !== -1) {
      if (cart[existingIndex].quantity >= product.stock) {
        toast(`Máximo stock disponible alcanzado (${product.stock} unidades)`, 'warning');
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += 1;
      setCart(updatedCart);
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        category: product.category,
        stock: product.stock,
        unit_name: product.unit_name
      }]);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId: string, amount: number) => {
    const updatedCart = cart.map((item) => {
      if (item.id === productId) {
        const freshQty = item.quantity + amount;
        if (freshQty <= 0) return null;
        if (freshQty > item.stock) {
          toast(`Stock insuficiente (${item.stock} unidades disponibles)`, 'warning');
          return item;
        }
        return { ...item, quantity: freshQty };
      }
      return item;
    }).filter(Boolean) as CartItem[];
    setCart(updatedCart);
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleRegisterSale = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!registerSession.isOpen) {
      toast('Por favor, abre la caja registradora en el módulo de Arqueo antes de registrar ventas.', 'error');
      return;
    }

    if (cart.length === 0) {
      toast('Por favor, agrega productos al carrito de compras', 'warning');
      return;
    }

    if (paymentOption === 'pending' && !selectedClient) {
      toast('Debes seleccionar un Atleta/Cliente de la lista para asignar a su cuenta', 'error');
      return;
    }

    try {
      // Determine payment status & method
      const finalStatus = paymentOption; // 'paid' or 'pending'
      const finalMethod = paymentOption === 'pending' ? 'tab' : paymentMethod;

      const salePayload = {
        user_id: selectedClient ? selectedClient.id : null,
        seller_id: user?.id,
        total_amount: cartTotal,
        payment_status: finalStatus,
        payment_method: finalMethod,
        items: cart.map(item => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          subtotal: item.price * item.quantity
        }))
      };

      const createdSale = await adminService.createSale(salePayload);
      
      const fullCreatedSale = {
        ...(createdSale || {}),
        items: salePayload.items,
        user_id: salePayload.user_id,
        total_amount: salePayload.total_amount,
        payment_status: salePayload.payment_status,
        payment_method: salePayload.payment_method,
        created_at: createdSale?.created_at || new Date().toISOString()
      };

      toast(
        finalStatus === 'pending'
          ? `Pedido asignado a la cuenta de ${selectedClient.full_name || selectedClient.email} correctamente. Cargador de ticket abierto.`
          : 'Venta registrada e inventario actualizado. Comprobante abierto para impresión.',
        'success'
      );

      // Clean Cart state
      setCart([]);
      setSelectedClient(null);
      setPaymentOption('paid');
      setPaymentMethod('cash');
      
      // Auto-open ticket modal for instant printing
      setSelectedHistorySale(fullCreatedSale);
      setViewTicketModalOpen(true);

      // Reload Lists
      await loadAllData();
    } catch (err: any) {
      console.error(err);
      toast(err.message || 'Error registrando la venta', 'error');
    }
  };

  // outstanding pending tabs
  const getPendingTabsGrouped = (filterBySearch: boolean = true) => {
    const pendingSales = sales.filter(s => s.payment_status === 'pending');
    const grouped: { [key: string]: { client: any; sales: any[]; total: number } } = {};
    
    pendingSales.forEach(sale => {
      // Si tiene user_id localizable...
      const userId = sale.user_id;
      if (!userId) return; // Omitir anónimos sin cuenta vinculada
      
      const clientProfile = clients.find(c => c.id === userId) || {
        id: userId,
        full_name: sale.profiles?.full_name || 'Atleta Monster',
        email: sale.profiles?.email || 'Sin Correo',
        avatar_url: sale.profiles?.avatar_url
      };

      if (!grouped[userId]) {
        grouped[userId] = {
          client: clientProfile,
          sales: [],
          total: 0
        };
      }
      grouped[userId].sales.push(sale);
      grouped[userId].total += Number(sale.total_amount);
    });

    const result = Object.values(grouped);
    if (filterBySearch && tabSearch.trim() !== '') {
      const query = tabSearch.toLowerCase();
      return result.filter(item => 
        (item.client.full_name || '').toLowerCase().includes(query) ||
        (item.client.email || '').toLowerCase().includes(query)
      );
    }
    return result;
  };

  const handlePayTabClient = async (clientId: string) => {
    if (!registerSession.isOpen) {
      toast('Por favor, abre la caja registradora en el módulo de Arqueo antes de liquidar cuentas pendientes.', 'error');
      return;
    }

    const group = getPendingTabsGrouped(false).find(g => g.client.id === clientId);
    if (!group) return;
    
    setSelectedTabClient(group);
    setCheckoutTabMethod('cash');
    setCheckoutTabModalOpen(true);
  };

  const confirmPayTabClient = async () => {
    if (!selectedTabClient) return;

    try {
      await adminService.payClientEntireTab(selectedTabClient.client.id, checkoutTabMethod);
      toast(`Cuenta total de $${selectedTabClient.total.toLocaleString()} pagada en ${checkoutTabMethod === 'cash' ? 'Efectivo' : 'Transferencia'}. Tab cerrado para el atleta.`, 'success');
      setCheckoutTabModalOpen(false);
      setSelectedTabClient(null);
      await loadAllData();
    } catch (e: any) {
      console.error(e);
      toast('Error al liquidar la cuenta', 'error');
    }
  };

  // Inventory forms operations
  const handleOpenAddProduct = () => {
    setProductForm({
      name: '',
      description: '',
      price: '',
      stock: '',
      category: 'Bebidas',
      unit_name: 'Unidad',
      weight_lb: '',
      scoops_per_lb: '15',
      supplement_type: 'proteina',
      presentation_preset: '',
      custom_unit: 'LB'
    });
    setIsEditingProduct(false);
    setEditingProductData(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: any) => {
    const isCustomG = product.presentation_preset === 'custom_g';
    const isCustomLb = product.presentation_preset === 'custom_lb';
    const isCustom = product.presentation_preset === 'custom' || isCustomG || isCustomLb;
    
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      stock: product.stock.toString(),
      category: product.category || 'Bebidas',
      unit_name: product.unit_name || 'Unidad',
      weight_lb: product.weight_lb?.toString() || '',
      scoops_per_lb: product.scoops_per_lb?.toString() || '15',
      supplement_type: product.supplement_type || 'proteina',
      presentation_preset: isCustom ? 'custom' : (product.presentation_preset || ''),
      custom_unit: isCustomG ? 'G' : 'LB'
    });
    setIsEditingProduct(true);
    setEditingProductData(product);
    setIsProductModalOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.price || !productForm.stock) {
      toast('Completa todos los campos obligatorios (*)', 'warning');
      return;
    }

    try {
      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock),
        category: productForm.category,
        unit_name: productForm.unit_name,
        ...(productForm.category === 'Suplementos' ? {
          weight_lb: parseFloat(productForm.weight_lb) || 0,
          scoops_per_lb: parseInt(productForm.scoops_per_lb) || 1,
          supplement_type: productForm.supplement_type,
          presentation_preset: productForm.presentation_preset === 'custom'
            ? (productForm.custom_unit === 'G' ? 'custom_g' : 'custom_lb')
            : productForm.presentation_preset
        } : {})
      };

      if (isEditingProduct && editingProductData) {
        await adminService.updateProduct(editingProductData.id, payload);
        toast('Producto actualizado correctamente.', 'success');
      } else {
        await adminService.createProduct(payload);
        toast('Nuevo producto añadido al inventario.', 'success');
      }

      setIsProductModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      console.error(err);
      toast(err.message || 'Error guardando producto', 'error');
    }
  };

  const handleDeleteProduct = async (product: any) => {
    setConfirmModal({
      isOpen: true,
      title: 'Eliminar Producto',
      message: `¿Estás seguro de eliminar el producto "${product.name}"? Esta acción no se puede deshacer.`,
      onConfirm: async () => {
        try {
          await adminService.deleteProduct(product.id);
          toast('Producto eliminado de la base de datos.', 'success');
          await loadAllData();
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (e: any) {
          console.error(e);
          toast('No se pudo eliminar el producto', 'error');
        }
      }
    });
  };

  // Stats summaries
  const getStoreStatsSummary = () => {
    const isToday = (dateStr: string) => {
      const d = new Date(dateStr);
      const today = new Date();
      return d.getDate() === today.getDate() &&
             d.getMonth() === today.getMonth() &&
             d.getFullYear() === today.getFullYear();
    };

    const totalSalesPaidToday = sales
      .filter(s => s.payment_status === 'paid' && isToday(s.created_at))
      .reduce((ac, s) => ac + Number(s.total_amount), 0);

    const totalSalesPending = sales
      .filter(s => s.payment_status === 'pending')
      .reduce((ac, s) => ac + Number(s.total_amount), 0);

    const lowStockCount = products.filter(p => p.stock <= 5).length;
    const transactionsTodayCount = sales.filter(s => isToday(s.created_at)).length;
    
    return {
      totalRevenue: totalSalesPaidToday,
      outstandingReceivables: totalSalesPending,
      lowStock: lowStockCount,
      transactionsCount: transactionsTodayCount
    };
  };

  const storeStats = getStoreStatsSummary();

  const calculatePortions = (preset: string, type: string, customWeight?: string, customUnit?: string) => {
    if (!preset) return productForm.stock;
    
    if (preset === 'custom') {
      const weightStr = customWeight !== undefined ? customWeight : productForm.weight_lb;
      const weight = parseFloat(weightStr);
      if (isNaN(weight) || weight <= 0) return productForm.stock;
      
      const unit = customUnit !== undefined ? customUnit : (productForm.custom_unit || 'LB');
      if (unit === 'G') {
        const factor = type === 'proteina' ? 30 : 5;
        return Math.round(weight / factor).toString();
      } else {
        const factor = type === 'proteina' ? 15 : 90;
        return Math.round(weight * factor).toString();
      }
    }
    
    // servings per preset (standard approximation)
    const data: { [key: string]: { proteina: number, creatina_pre: number } } = {
      '300g': { proteina: 10, creatina_pre: 60 },
      '310g': { proteina: 10, creatina_pre: 62 },
      '360g': { proteina: 12, creatina_pre: 30 }, // Pre-workouts are often concentrated 30 servings
      '1lb': { proteina: 15, creatina_pre: 90 },
      '2lb': { proteina: 30, creatina_pre: 180 },
      '3.9lb': { proteina: 58, creatina_pre: 350 },
      '4.5lb': { proteina: 67, creatina_pre: 400 },
      '5lb': { proteina: 75, creatina_pre: 450 },
      '10lb': { proteina: 150, creatina_pre: 900 }
    };

    const result = data[preset];
    if (!result) return productForm.stock;
    
    return (type === 'proteina' ? result.proteina : result.creatina_pre).toString();
  };

  // Filters for POS Products Grid
  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'Todos' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredInventory = products.filter((p) => {
    return p.name.toLowerCase().includes(inventorySearch.toLowerCase()) || 
           p.category?.toLowerCase().includes(inventorySearch.toLowerCase());
  });

  const totalInventoryPages = Math.ceil(filteredInventory.length / INVENTORY_PAGE_SIZE);
  const paginatedInventory = filteredInventory.slice(
    (inventoryPage - 1) * INVENTORY_PAGE_SIZE,
    inventoryPage * INVENTORY_PAGE_SIZE
  );

  // Filters & Pagination for Sales History
  const filteredSales = sales.filter((s) => {
    const query = historySearch.toLowerCase();
    if (!query) return true;
    
    const clientNode = clients.find(c => c.id === s.user_id) || s.profiles;
    const clientName = clientNode?.full_name || '';
    const clientEmail = clientNode?.email || '';
    const saleId = s.id || '';
    const paymentMethodText = s.payment_method === 'cash' ? 'efectivo' : s.payment_method === 'transfer' ? 'transferencia' : 'tab cuenta';
    
    return clientName.toLowerCase().includes(query) ||
           clientEmail.toLowerCase().includes(query) ||
           saleId.toLowerCase().includes(query) ||
           paymentMethodText.toLowerCase().includes(query);
  });

  const totalSalesPages = Math.ceil(filteredSales.length / SALES_PAGE_SIZE);
  const paginatedSales = filteredSales.slice(
    (historyPage - 1) * SALES_PAGE_SIZE,
    historyPage * SALES_PAGE_SIZE
  );

  // Filters & Pagination for Register History
  const filteredRegisterHistory = registerHistory.filter((item) => {
    let match = true;
    if (registerHistoryDateFrom) {
      const fromDate = new Date(registerHistoryDateFrom);
      fromDate.setHours(0, 0, 0, 0);
      const itemDate = new Date(item.openedAt || item.closedAt || Date.now());
      if (itemDate < fromDate) match = false;
    }
    if (registerHistoryDateTo) {
      const toDate = new Date(registerHistoryDateTo);
      toDate.setHours(23, 59, 59, 999);
      const itemDate = new Date(item.openedAt || item.closedAt || Date.now());
      if (itemDate > toDate) match = false;
    }
    return match;
  }).sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());

  // Accumulate totals for filtered history
  const filteredRegisterTotals = filteredRegisterHistory.reduce((acc, item) => {
    return {
      cashInflows: acc.cashInflows + (item.cashInflows || 0),
      difference: acc.difference + (item.difference || 0),
      expectedBalance: acc.expectedBalance + (item.expectedBalance || 0),
      actualBalanceEntered: acc.actualBalanceEntered + (item.actualBalanceEntered || 0)
    };
  }, { cashInflows: 0, difference: 0, expectedBalance: 0, actualBalanceEntered: 0 });

  const totalRegisterPages = Math.ceil(filteredRegisterHistory.length / REGISTER_HISTORY_PAGE_SIZE);
  const paginatedRegisterHistory = filteredRegisterHistory.slice(
    (registerHistoryPage - 1) * REGISTER_HISTORY_PAGE_SIZE,
    registerHistoryPage * REGISTER_HISTORY_PAGE_SIZE
  );

  // Helper date text
  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Cabecera & Estadísticas */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter flex items-center gap-2">
            <Coffee className="w-8 h-8 text-lime-400" />
            Ventas y Cafetería
          </h1>
          <p className="text-zinc-500 font-medium italic mt-1">
            Administración de bebidas, porciones de suplementos, agua de hidratación y cuentas por cobrar
          </p>
        </div>

        {/* Dynamic stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:w-full xl:w-auto">
          <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-3xl flex flex-col justify-between">
            <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Caja Hoy</p>
            <p className="text-lg font-mono font-black text-lime-400 mt-1">
              ${storeStats.totalRevenue.toLocaleString()}
            </p>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-3xl flex flex-col justify-between">
            <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Por Cobrar (Atletas)</p>
            <p className="text-lg font-mono font-black text-orange-400 mt-1">
              ${storeStats.outstandingReceivables.toLocaleString()}
            </p>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-3xl flex flex-col justify-between">
            <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Alertas de Stock</p>
            <p className={`text-lg font-black mt-1 ${storeStats.lowStock > 0 ? 'text-red-400' : 'text-zinc-400'}`}>
              {storeStats.lowStock} <span className="text-[10px] font-medium text-zinc-500">pocos stock</span>
            </p>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-3xl flex flex-col justify-between">
            <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Transacciones</p>
            <p className="text-lg font-mono font-black text-white mt-1">
              {storeStats.transactionsCount}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between border-b border-zinc-800 gap-4 pb-4">
        <div className="flex flex-col md:flex-row gap-2 p-1.5 bg-zinc-950/20 rounded-2xl w-full lg:w-auto">
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 justify-center md:justify-start w-full md:w-auto ${
              activeTab === 'pos' ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-current" />
            Nueva Venta (POS)
          </button>
          <button
            onClick={() => setActiveTab('tabs')}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 justify-center md:justify-start w-full md:w-auto relative ${
              activeTab === 'tabs' ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Users className="w-4 h-4 text-current" />
            Cuentas por Cobrar (Tabs)
            {getPendingTabsGrouped(false).length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold text-[9px] animate-bounce">
                {getPendingTabsGrouped(false).length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 justify-center md:justify-start w-full md:w-auto ${
              activeTab === 'inventory' ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Package className="w-4 h-4 text-current" />
            Inventario General
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 justify-center md:justify-start w-full md:w-auto ${
              activeTab === 'history' ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Receipt className="w-4 h-4 text-current" />
            Historial de Ventas
          </button>
          <button
            onClick={() => setActiveTab('cash_audit')}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 justify-center md:justify-start w-full md:w-auto ${
              activeTab === 'cash_audit' ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Clock className="w-4 h-4 text-current" />
            Arqueo de Caja
          </button>
        </div>

        {activeTab === 'inventory' && (
          <button
            onClick={handleOpenAddProduct}
            className="bg-lime-400 text-black text-xs font-black uppercase tracking-wider px-6 py-3.5 rounded-2xl hover:bg-lime-500 transition-all active:scale-95 flex items-center gap-2 shadow-xl shadow-lime-400/10 shrink-0 justify-center w-full lg:w-auto"
          >
            <PlusCircle className="w-4 h-4" />
            Añadir Producto
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 border-4 border-zinc-800 rounded-full" />
            <div className="absolute inset-0 border-4 border-lime-400 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* TAB 1: PUNTO DE VENTA (POS) */}
          {activeTab === 'pos' && (
            <motion.div
              key="pos"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 xl:grid-cols-3 gap-8"
            >
              {!registerSession.isOpen && (
                <div className="xl:col-span-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-tight">Turno / Caja Registradora Cerrada</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Se recomienda abrir la caja en el módulo de Arqueos antes de proceder, para llevar un control financiero diario riguroso.</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setActiveTab('cash_audit')}
                    className="px-4 py-2 bg-amber-400 hover:bg-amber-500 text-black font-black text-[10px] uppercase tracking-wider rounded-xl transition-all self-start sm:self-center shrink-0 shadow-lg shadow-amber-400/10"
                  >
                    Abrir Caja Ahora
                  </button>
                </div>
              )}

              {/* Productos Catalogo (Col 2/3) */}
              <div className="xl:col-span-2 space-y-6">
                {/* Search & Categories Bar */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Buscar producto..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white pl-12 pr-6 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder-zinc-600"
                    />
                  </div>

                  {/* Filter tabs */}
                  <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${
                          selectedCategory === cat
                            ? 'bg-zinc-800 text-lime-400 border border-lime-400/20'
                            : 'bg-zinc-950 text-zinc-500 hover:text-white border border-transparent'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grid of products */}
                {filteredProducts.length === 0 ? (
                  <div className="bg-zinc-900/20 border border-zinc-800/50 rounded-3xl p-16 text-center space-y-3">
                    <Coffee className="w-12 h-12 text-zinc-700 mx-auto" />
                    <p className="text-zinc-500 font-bold uppercase tracking-wider text-xs">No se encontraron productos en esta categoría</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
                    {filteredProducts.map((p) => {
                      const isLowStock = p.stock <= 5;
                      const isNoStock = p.stock <= 0;
                      return (
                        <motion.button
                          key={p.id}
                          layout
                          onClick={() => !isNoStock && addToCart(p)}
                          disabled={isNoStock}
                          className={`bg-zinc-900 hover:bg-zinc-850 border rounded-[2rem] p-6 text-left flex flex-col justify-between transition-all min-h-[200px] h-auto pb-5 active:scale-98 group cursor-pointer relative ${
                            isNoStock 
                              ? 'border-zinc-800 opacity-40 cursor-not-allowed' 
                              : isLowStock 
                                ? 'border-orange-500/20 hover:border-orange-500/50' 
                                : 'border-zinc-850 hover:border-lime-400/30'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black uppercase tracking-wider bg-zinc-950 text-zinc-500 group-hover:text-lime-400 px-2.5 py-1 rounded-full transition-colors">
                                {p.category}
                              </span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                isNoStock 
                                  ? 'bg-red-500/10 text-red-400' 
                                  : isLowStock 
                                    ? 'bg-orange-500/10 text-orange-400' 
                                    : 'bg-zinc-950 text-zinc-400'
                              }`}>
                                {isNoStock ? 'Agotado' : `${p.unit_name || 'Stock'}: ${p.stock}`}
                              </span>
                            </div>

                            <p className="text-base font-bold text-white group-hover:text-lime-400 transition-colors mt-3 line-clamp-2 leading-tight">
                              {p.name}
                            </p>
                            <p className="text-zinc-500 text-xs italic line-clamp-2 mt-1 pr-6 leading-tight">
                              {p.description || 'Sin descripción disponible'}
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-zinc-800/50 pt-3">
                            <span className="text-base font-mono font-black text-lime-400">
                              ${p.price.toLocaleString('es-CO')}
                            </span>
                            <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:bg-lime-400 group-hover:text-black transition-all">
                              <Plus className="w-4 h-4" />
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Shopping Cart Bar Column */}
              <div className="xl:col-span-1">
                <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] flex flex-col justify-between shadow-2xl h-auto xl:h-[calc(100vh-110px)] xl:min-h-[560px] xl:sticky xl:top-20 overflow-hidden scrollbar-thin scrollbar-thumb-zinc-800">
                {/* Cart Header */}
                <div className="p-5 sm:p-6 border-b border-zinc-800 bg-zinc-950/40 shrink-0">
                  <h3 className="text-lg font-black italic uppercase tracking-tighter text-white flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-lime-400" />
                    Carrito de Pedido
                  </h3>
                  <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mt-0.5">Atención en mesón de recepción</p>
                </div>

                {/* Cart Body (Scrollable items) */}
                <div className="flex-1 min-h-[140px] xl:min-h-[190px] overflow-y-auto p-4 sm:p-5 space-y-2.5 scrollbar-thin scrollbar-thumb-zinc-800">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-6 xl:py-12 space-y-2">
                      <div className="w-12 h-12 rounded-full bg-zinc-950 flex items-center justify-center border border-zinc-800 text-zinc-700">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-zinc-400">Carrito vacío</p>
                        <p className="text-[10px] text-zinc-600 max-w-xs px-4">Haz clic en cualquier bebida o porción de suplemento para agregar al pedido.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {cart.map((item) => (
                        <div key={item.id} className="bg-zinc-950/50 border border-zinc-850 p-2 sm:p-2.5 rounded-xl flex items-center justify-between gap-2.5 group">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-white truncate leading-tight pr-2" title={item.name}>{item.name}</h4>
                            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">${(item.price * item.quantity).toLocaleString()}</p>
                          </div>

                          {/* Control Quantities */}
                          <div className="flex items-center bg-zinc-900 rounded-lg border border-zinc-800 p-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-5 h-5 rounded-md flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="w-10 text-center text-[9px] font-mono font-black text-white px-1">
                              {item.quantity} <span className="text-[7px] text-zinc-500 block leading-none uppercase">{item.unit_name || 'Ud'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-5 h-5 rounded-md flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          {/* Delete Item */}
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="p-1 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cart Footer */}
                <form onSubmit={handleRegisterSale} className="p-4 sm:p-5 border-t border-zinc-800 bg-zinc-950/40 space-y-3 shrink-0">
                  <div className="space-y-2.5">
                    {/* Select Athlete Client dropdown */}
                    <div className="space-y-1">
                      <label className="text-[8.5px] font-black uppercase tracking-wider text-zinc-500 block">
                        Asociar a un Cliente / Atleta (Opcional)
                      </label>
                      {selectedClient ? (
                        <div className="bg-zinc-900 border border-zinc-805 rounded-xl px-3 py-2 flex items-center justify-between gap-3 text-white">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
                              {selectedClient.avatar_url ? (
                                <img src={selectedClient.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Users className="w-3 h-3 text-zinc-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{selectedClient.full_name || 'Atleta Monster'}</p>
                              <p className="text-[9px] font-medium text-zinc-550 truncate">{selectedClient.email || 'Sin Correo'}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedClient(null);
                              setCartClientSearch('');
                            }}
                            className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                          <input
                            type="text"
                            placeholder="Buscar cliente por nombre o email..."
                            value={cartClientSearch}
                            onFocus={() => setIsCartClientDropdownOpen(true)}
                            onChange={(e) => {
                              setCartClientSearch(e.target.value);
                              setIsCartClientDropdownOpen(true);
                            }}
                            className="w-full bg-zinc-905 border border-zinc-800 text-white pl-9 pr-4 py-2 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs placeholder:text-zinc-650"
                          />
                          
                          {isCartClientDropdownOpen && (
                            <>
                              <div 
                                className="fixed inset-0 z-10" 
                                onClick={() => setIsCartClientDropdownOpen(false)}
                              />
                              <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl z-20 divide-y divide-zinc-900 scrollbar-thin scrollbar-thumb-zinc-800">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClient(null);
                                    setIsCartClientDropdownOpen(false);
                                    setCartClientSearch('');
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-900 text-[11px] font-bold text-zinc-400 hover:text-white transition-all block"
                                >
                                  Consumidor Ocasional / Anónimo
                                </button>
                                {clients.filter(c => {
                                  const query = cartClientSearch.toLowerCase();
                                  return (c.full_name || '').toLowerCase().includes(query) || 
                                         (c.email || '').toLowerCase().includes(query);
                                }).length === 0 ? (
                                  <div className="px-3 py-2.5 text-center text-[10px] text-zinc-500 italic">
                                    No se encontraron clientes
                                  </div>
                                ) : (
                                  clients.filter(c => {
                                    const query = cartClientSearch.toLowerCase();
                                    return (c.full_name || '').toLowerCase().includes(query) || 
                                           (c.email || '').toLowerCase().includes(query);
                                  }).map(c => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedClient(c);
                                        setIsCartClientDropdownOpen(false);
                                        setCartClientSearch('');
                                      }}
                                      className="w-full text-left px-3 py-2 hover:bg-zinc-900 transition-all flex items-center gap-2"
                                    >
                                      <div className="w-5 h-5 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
                                        {c.avatar_url ? (
                                          <img src={c.avatar_url} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                          <Users className="w-2.5 h-2.5 text-zinc-500" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-white leading-tight truncate">{c.full_name || 'Sin Nombre'}</p>
                                        <p className="text-[9px] font-medium text-zinc-500 leading-none truncate">{c.email || 'Sin Correo'}</p>
                                      </div>
                                    </button>
                                  ))
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Choose Payment Status flow */}
                    <div className="space-y-1">
                      <label className="text-[8.5px] font-black uppercase tracking-wider text-zinc-500 block">
                        Modalidad de Pago
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentOption('paid');
                            setPaymentMethod('cash');
                          }}
                          className={`py-2 px-3 rounded-xl border transition-all text-xs font-bold text-center ${
                            paymentOption === 'paid'
                              ? 'border-lime-400 bg-lime-400/10 text-lime-400 shadow-md shadow-lime-400/5'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-700'
                          }`}
                        >
                          Pago Inmediato
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!selectedClient) {
                              toast('Debes seleccionar un Atleta/Cliente de la lista para activar cobro diferido', 'warning');
                              return;
                            }
                            setPaymentOption('pending');
                            setPaymentMethod('tab');
                          }}
                          className={`py-2 px-3 rounded-xl border transition-all text-xs font-bold text-center relative ${
                            paymentOption === 'pending'
                              ? 'border-orange-500 bg-orange-500/10 text-orange-400 shadow-md shadow-orange-500/5'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-700'
                          }`}
                        >
                          Cargar a Cuenta
                          <p className="text-[7px] font-black uppercase text-zinc-500 tracking-tighter">Al salir</p>
                        </button>
                      </div>
                    </div>

                    {/* Immediate Pay Method Selector (Cash or Bank Transfer) */}
                    {paymentOption === 'paid' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cash')}
                          className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border transition-all text-[9px] font-black uppercase ${
                            paymentMethod === 'cash' ? 'bg-zinc-800 border-zinc-750 text-white' : 'border-zinc-850 text-zinc-500'
                          }`}
                        >
                          <DollarSign className="w-3 h-3 text-lime-400" />
                          Efectivo
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('transfer')}
                          className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border transition-all text-[9px] font-black uppercase ${
                            paymentMethod === 'transfer' ? 'bg-zinc-800 border-zinc-750 text-white' : 'border-zinc-850 text-zinc-500'
                          }`}
                        >
                          <CreditCard className="w-3 h-3 text-blue-400" />
                          Transferencia
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Summary Totals */}
                  <div className="bg-zinc-950 border border-zinc-850 p-2.5 rounded-2xl space-y-1">
                    <div className="flex justify-between items-center text-[11px] text-zinc-500 font-medium">
                      <span>Artículos ({cart.reduce((s, i) => s + i.quantity, 0)}):</span>
                      <span className="font-mono">${cartTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-bold text-white border-t border-zinc-800/60 pt-1">
                      <span>Total Neto:</span>
                      <span className="font-mono text-lime-400 text-sm font-black">${cartTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={cart.length === 0 || !registerSession.isOpen}
                    className="w-full bg-lime-400 hover:bg-lime-500 text-black font-black uppercase text-xs tracking-widest py-3 rounded-xl active:scale-95 shadow-xl shadow-lime-400/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span key="register-sale-btn-txt" translate="no" className="notranslate">Registrar e Imprimir</span>
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
          )}

          {/* TAB 2: CUENTAS POR COBRAR (TABS) */}
          {activeTab === 'tabs' && (
            <motion.div
              key="tabs"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-6">
                  <div>
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">Deudas y Cuentas de Consumos</h3>
                    <p className="text-zinc-500 text-xs mt-1">Cuentas acumuladas de suplementación por porciones y bebidas tomadas por atletas antes de retirarse de las instalaciones.</p>
                  </div>
                  <div className="relative w-full md:max-w-xs shrink-0">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre..."
                      value={tabSearch}
                      onChange={(e) => setTabSearch(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white pl-10 pr-4 py-2.5 rounded-2xl outline-none focus:border-lime-400 text-sm font-bold"
                    />
                  </div>
                </div>

                {getPendingTabsGrouped(false).length === 0 ? (
                  <div className="border border-dashed border-zinc-800 rounded-[2rem] p-16 text-center space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-lime-400 mx-auto" />
                    <p className="text-zinc-400 font-bold uppercase tracking-wider text-xs">¡Todas las cuentas están totalmente al día!</p>
                    <p className="text-zinc-650 text-xs italic">No hay consumos diferidos pendientes de pago en recepción.</p>
                  </div>
                ) : getPendingTabsGrouped(true).length === 0 ? (
                  <div className="border border-dashed border-zinc-800 rounded-[2rem] p-16 text-center space-y-3">
                    <AlertCircle className="w-12 h-12 text-orange-400 mx-auto" />
                    <p className="text-zinc-400 font-bold uppercase tracking-wider text-xs">No se encontraron resultados</p>
                    <p className="text-zinc-650 text-xs italic">Ningún atleta con cuenta pendiente coincide con "{tabSearch}".</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {getPendingTabsGrouped(true).map((item) => (
                      <div key={item.client.id} className="bg-zinc-950 border border-zinc-800 hover:border-zinc-750 p-6 rounded-[2rem] transition-all flex flex-col justify-between min-h-[255px] h-auto relative overflow-hidden group">
                        {/* Background light gradient */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />
                        
                        <div>
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full border-2 border-orange-500/20 bg-zinc-900 flex items-center justify-center overflow-hidden shrink-0">
                              {item.client.avatar_url ? (
                                <img src={item.client.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Users className="w-5 h-5 text-zinc-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-white text-base truncate group-hover:text-amber-400 transition-colors leading-tight">
                                {item.client.full_name || 'Atleta de Planta'}
                              </h4>
                              <p className="text-xs text-zinc-550 truncate">{item.client.email}</p>
                            </div>
                          </div>

                          {/* Itemized summary */}
                          <div className="mt-4 space-y-1.5 max-h-[100px] overflow-y-auto pr-2">
                            <p className="text-[9px] font-black uppercase text-zinc-600 tracking-wider">Productos consumidos:</p>
                            {item.sales.map((sale) => (
                              <div key={sale.id} className="flex justify-between text-[11px] text-zinc-400 font-mono">
                                <span className="truncate pr-4">
                                  {sale.items?.map((it: any) => `${it.quantity}x ${it.product_name || 'Producto'}`).join(', ') || 'Varios consumos'}
                                </span>
                                <span className="text-zinc-500 shrink-0">${Number(sale.total_amount).toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Totals & checkout */}
                        <div className="border-t border-zinc-905 pt-4 flex items-center justify-between mt-4">
                          <div>
                            <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Monto Total Pendiente</p>
                            <p className="text-xl font-mono font-black text-orange-400">
                              ${item.total.toLocaleString()}
                            </p>
                          </div>

                          <button
                            onClick={() => handlePayTabClient(item.client.id)}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-black uppercase text-[10px] tracking-widest px-5 py-3 rounded-xl transition-all shadow-xl shadow-orange-500/10 cursor-pointer flex items-center gap-1.5"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            Cobrar Total
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 3: INVENTARIO DE PRODUCTOS */}
          {activeTab === 'inventory' && (
            <motion.div
              key="inventory"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Filter and search inventory */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:max-w-xs">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Filtrar por nombre..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 text-white pl-10 pr-4 py-3 rounded-2xl outline-none focus:border-lime-400 text-sm font-bold"
                  />
                </div>
                <div className="text-xs text-zinc-500 font-medium">
                  Terapeutas, administradores y recepcionistas disponen de permisos de cambios de stock.
                </div>
              </div>

              {/* Table of products */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-850 bg-zinc-950/45">
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Producto</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Categoría</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Precio Unitario</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Stock Disponible</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850">
                      {paginatedInventory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-8 py-10 text-center">
                            <p className="text-zinc-500 font-medium italic">Inventario de productos vacío</p>
                          </td>
                        </tr>
                      ) : (
                        paginatedInventory.map((p) => {
                          const isLow = p.stock <= 5;
                          const isNone = p.stock <= 0;
                          return (
                            <tr key={p.id} className="hover:bg-zinc-950/20 transition-colors group">
                              <td className="px-8 py-5.5">
                                <p className="text-sm font-bold text-white group-hover:text-lime-400 transition-colors">{p.name}</p>
                                <p className="text-zinc-500 text-xs italic line-clamp-1">{p.description || 'Sin descripción'}</p>
                              </td>
                              <td className="px-8 py-5.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-black uppercase bg-zinc-950 border border-zinc-800 text-zinc-400 rounded-lg">
                                  {p.category}
                                </span>
                              </td>
                              <td className="px-8 py-5.5">
                                <span className="text-sm font-mono font-bold text-white">
                                  ${Number(p.price).toLocaleString('es-CO')}
                                </span>
                              </td>
                              <td className="px-8 py-5.5">
                                <div className="flex items-center gap-2">
                                  <span className={`w-2.5 h-2.5 rounded-full ${isNone ? 'bg-red-500' : isLow ? 'bg-orange-500' : 'bg-emerald-500'}`} />
                                  <span className={`text-sm font-mono font-bold ${isNone ? 'text-red-400' : isLow ? 'text-orange-400' : 'text-zinc-300'}`}>
                                    {p.stock} {p.unit_name ? `(${p.unit_name})` : 'unidades'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-8 py-5.5 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleOpenEditProduct(p)}
                                    className="p-2 bg-zinc-855 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  {profile?.role === 'admin' && (
                                    <button
                                      onClick={() => handleDeleteProduct(p)}
                                      className="p-2 bg-red-500/5 hover:bg-red-500/15 text-red-500 hover:text-red-400 rounded-xl transition-all cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4 text-red-400" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {totalInventoryPages > 1 && (
                  <div className="border-t border-zinc-850 bg-zinc-950/20 px-8 py-4 flex items-center justify-between gap-4">
                    <div className="text-xs text-zinc-550 font-medium">
                      Mostrando <span className="text-white font-bold">{Math.min(filteredInventory.length, (inventoryPage - 1) * INVENTORY_PAGE_SIZE + 1)}-{Math.min(filteredInventory.length, inventoryPage * INVENTORY_PAGE_SIZE)}</span> de <span className="text-white font-bold">{filteredInventory.length}</span> productos
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={inventoryPage === 1}
                        onClick={() => setInventoryPage(prev => Math.max(1, prev - 1))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                          inventoryPage === 1
                            ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                            : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                        }`}
                      >
                        Anterior
                      </button>
                      
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalInventoryPages }, (_, i) => i + 1).map((pIndex) => (
                          <button
                            key={pIndex}
                            type="button"
                            onClick={() => setInventoryPage(pIndex)}
                            className={`w-8 h-8 rounded-xl text-xs font-mono font-bold transition-all ${
                              inventoryPage === pIndex
                                ? 'bg-lime-400 text-black font-black'
                                : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                            }`}
                          >
                            {pIndex}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={inventoryPage === totalInventoryPages}
                        onClick={() => setInventoryPage(prev => Math.min(totalInventoryPages, prev + 1))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                          inventoryPage === totalInventoryPages
                            ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                            : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                        }`}
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 5: ARQUEO DE CAJA */}
          {activeTab === 'cash_audit' && (
            <motion.div
              key="cash_audit"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              {/* Header inside Tab */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-[2rem] p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-black text-white italic uppercase tracking-wider flex items-center gap-2">
                      <Clock className="w-5 h-5 text-lime-400" />
                      Arqueo y Cierre de Caja Registradora
                    </h3>
                    <p className="text-zinc-500 text-xs italic mt-0.5">
                      Monitoreo en tiempo real de flujos en efectivo, diferencias de caja, aperturas y cierres por turno.
                    </p>
                  </div>
                  
                  {registerSession.isOpen ? (
                    <div className="flex items-center gap-2 bg-lime-400/10 text-lime-400 border border-lime-400/20 px-4 py-2 rounded-2xl">
                      <div className="w-2.5 h-2.5 rounded-full bg-lime-400 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Caja Abierta (Operando)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-red-400/10 text-red-400 border border-red-400/20 px-4 py-2 rounded-2xl">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Caja Cerrada (Fuera de Servicio)</span>
                    </div>
                  )}
                </div>

                {/* Submited calculations or shift views */}
                {!registerSession.isOpen ? (
                  // ABIERTO ABIERTO FORM (ABRIR CAJA)
                  <div className="mt-6 border-t border-zinc-800 pt-6 space-y-4 max-w-md">
                    <p className="text-xs text-zinc-400 font-medium">
                      Para iniciar a registrar ventas en efectivo de la tienda y la cafetería, primero debes ingresar el valor del fondo de caja actual (sencillo/base para dar cambio).
                    </p>
                    
                    <div>
                      <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-wider mb-2">Monto del Fondo Inicial (Apertura)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">$</span>
                        <input 
                          type="number"
                          placeholder="0"
                          value={openingBalanceInput}
                          onChange={(e) => setOpeningBalanceInput(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 text-white pl-8 pr-4 py-3 rounded-2xl outline-none focus:border-lime-400 text-sm font-bold transition-all"
                        />
                      </div>
                      
                      {/* Presets */}
                      <div className="flex flex-wrap gap-2 mt-3">
                        {['0', '20000', '50000', '100000'].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setOpeningBalanceInput(val)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${
                              openingBalanceInput === val 
                                ? 'bg-lime-400 text-black border-lime-400' 
                                : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-white hover:bg-zinc-900'
                            }`}
                          >
                            ${Number(val).toLocaleString()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button 
                      type="button"
                      onClick={() => handleOpenRegister(Number(openingBalanceInput) || 0)}
                      className="w-full bg-lime-400 hover:bg-lime-500 text-black font-black text-xs uppercase tracking-wider py-4 rounded-2xl transition-all shadow-lg hover:shadow-lime-400/20 active:scale-95 flex items-center justify-center gap-2 font-black"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Iniciar Turno / Abrir Caja
                    </button>
                  </div>
                ) : (
                  // DETALLES DETALLES (CAJA ABIERTA - ARQUEO)
                  <div className="mt-6 border-t border-zinc-800 pt-6 space-y-6">
                    {/* Stats de Turno */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="bg-zinc-955/30 bg-zinc-950 border border-zinc-800/80 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Saldo Inicial (Base)</p>
                        <p className="text-base font-mono font-black text-white mt-1">
                          {`$${(Number(registerSession.openingBalance) || 0).toLocaleString('es-CO')}`}
                        </p>
                      </div>
                      <div className="bg-zinc-955/30 bg-zinc-950 border border-zinc-800/80 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-lime-500">Ventas Efectivo (+)</p>
                        <p className="text-base font-mono font-black text-lime-400 mt-1">
                          {`$${(Number(getSessionInflows().cash) || 0).toLocaleString('es-CO')}`}
                        </p>
                      </div>
                      <div className="bg-zinc-955/30 bg-zinc-950 border border-zinc-800/80 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-cyan-500">Ventas Transferencia</p>
                        <p className="text-base font-mono font-black text-cyan-400 mt-1">
                          {`$${(Number(getSessionInflows().transfer) || 0).toLocaleString('es-CO')}`}
                        </p>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl flex flex-col justify-between shadow-lg shadow-black/40">
                        <p className="text-[9px] font-black uppercase tracking-wider text-zinc-400">Total Efectivo Esperado (=)</p>
                        <p className="text-base font-mono font-black text-white mt-1">
                          {`$${((Number(registerSession.openingBalance) || 0) + (Number(getSessionInflows().cash) || 0).valueOf()).toLocaleString('es-CO')}`}
                        </p>
                      </div>
                    </div>

                    {/* Inputs de Arqueo */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-800">
                      <div className="space-y-4">
                        <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 text-zinc-300">
                          <CheckCircle className="w-4 h-4 text-lime-400" />
                          Conteo de Efectivo Físico
                        </h4>
                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          Cuenta el dinero real disponible físicamente en la caja registradora e ingresa el monto total para auditar posibles sobrantes o faltantes en el arqueo.
                        </p>
                        
                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between items-center mb-1.5 gap-2">
                              <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-wider">Efectivo Cuenta Física ($)</label>
                              {profile?.role === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const inflowsCash = Number(getSessionInflows()?.cash) || 0;
                                    const expected = (Number(registerSession?.openingBalance) || 0) + inflowsCash;
                                    setActualCashInput(expected.toString());
                                    toast('Monto autocompletado con el saldo esperado del sistema', 'success');
                                  }}
                                  className="text-[10px] font-black text-lime-400 hover:text-lime-300 uppercase tracking-wider flex items-center gap-1 transition-colors bg-lime-400/10 px-2 py-0.5 rounded-md hover:bg-lime-400/20"
                                >
                                  <Sparkles className="w-3 h-3 text-current" />
                                  Usar Saldo de Sistema
                                </button>
                              )}
                            </div>
                            <div className="relative">
                              <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-bold ${actualCashInput === '' ? 'text-lime-400' : 'text-zinc-400'}`}>$</span>
                              <input 
                                type="number"
                                placeholder="Ingresa el efectivo contado..."
                                value={actualCashInput}
                                onChange={(e) => setActualCashInput(e.target.value)}
                                className={`w-full bg-zinc-950 border text-white pl-8 pr-4 py-3 rounded-2xl outline-none text-sm font-bold transition-all ${
                                  actualCashInput === '' 
                                    ? 'border-lime-400 ring-2 ring-lime-400/20 bg-lime-400/5 shadow-[0_0_15px_rgba(163,230,53,0.15)] placeholder-lime-400/50' 
                                    : 'border-zinc-800 focus:border-lime-400'
                                }`}
                              />
                            </div>
                            {actualCashInput === '' && (
                              <p className="text-[10px] text-lime-400 font-bold mt-2 flex items-center gap-1.5 animate-pulse">
                                <AlertCircle className="w-3 h-3" />
                                Requerido para cerrar la caja
                              </p>
                            )}
                          </div>
                          
                          <div>
                            <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-wider mb-1.5">Notas / Comentarios / Observaciones</label>
                            <textarea
                              rows={2}
                              value={registerNotesInput}
                              onChange={(e) => setRegisterNotesInput(e.target.value)}
                              placeholder="Ej. Se usaron $15,000 para comprar agua de garrafón, el resto cuadra perfectamente."
                              className="w-full bg-zinc-950 border border-zinc-800 text-white p-4 rounded-xl outline-none focus:border-lime-400 text-xs font-bold transition-all resize-none font-sans placeholder:text-zinc-650 placeholder:not-italic"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Diferencia & Conclusión */}
                      <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between">
                        <div className="space-y-3">
                          <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">Resultado del Arqueo</span>
                          
                          {(() => {
                            if (actualCashInput === '') {
                              return (
                                <div className="space-y-2 py-4">
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-zinc-800 text-zinc-400 border border-zinc-700">
                                    <Clock className="w-3.5 h-3.5" />
                                    ESPERANDO CONTEO
                                  </div>
                                  <p className="text-xl font-mono font-black text-zinc-600 mt-2">
                                    Monto Físico Pendiente
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    Por favor ingrese el total del efectivo contado físicamente en caja para calcular la diferencia y habilitar el cierre.
                                  </p>
                                </div>
                              );
                            }

                            const inflowsCash = Number(getSessionInflows()?.cash) || 0;
                            const expected = (Number(registerSession?.openingBalance) || 0) + inflowsCash;
                            const counted = Number(actualCashInput) || 0;
                            const diff = counted - expected;
                            
                            if (diff < 0) {
                              return (
                                <div className="space-y-2">
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-red-400/10 text-red-400 border border-red-400/20">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    FALTANTE DE CAJA
                                  </div>
                                  <p className="text-3xl font-mono font-black text-red-400 notranslate" translate="no">
                                    {`-$${Math.abs(diff).toLocaleString('es-CO')}`}
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    El dinero contado es menor que el esperado. Por favor revise si hubo egresos o retiros no registrados durante el turno.
                                  </p>
                                </div>
                              );
                            } else if (diff > 0) {
                              return (
                                <div className="space-y-2">
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-400/10 text-amber-400 border border-amber-400/20">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    SOBRANTE DE CAJA
                                  </div>
                                  <p className="text-3xl font-mono font-black text-amber-400 notranslate" translate="no">
                                    {`+$${diff.toLocaleString('es-CO')}`}
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    El dinero contado excede el esperado en el sistema. Revise si hay pagos no declarados o cambio sobrante olvidado.
                                  </p>
                                </div>
                              );
                            } else {
                              return (
                                <div className="space-y-2">
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-lime-400/10 text-lime-400 border border-lime-400/20">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    CAJA CUADRADA PERFECTA
                                  </div>
                                  <p className="text-3xl font-mono font-black text-lime-400 notranslate" translate="no">
                                    {`$0`}
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    ¡Excelente! El efectivo reportado coincide exactamente con las sumas iniciales y las ventas del gimnasio.
                                  </p>
                                </div>
                              );
                            }
                          })()}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (actualCashInput === '') {
                              toast('Por favor, ingresa el efectivo físico contado antes de cerrar la caja.', 'error');
                              return;
                            }
                            setConfirmModal({
                              isOpen: true,
                              title: 'Confirmar Cierre',
                              message: '¿Está seguro de realizar el cuadre y CERRAR la caja registradora? Esta operación guardará la sesión en el historial.',
                              onConfirm: () => {
                                handleCloseRegister(Number(actualCashInput) || 0, registerNotesInput);
                                setConfirmModal(prev => ({ ...prev, isOpen: false }));
                              }
                            });
                          }}
                          disabled={actualCashInput === ''}
                          className={`w-full font-black text-xs uppercase tracking-wider py-4 rounded-2xl mt-4 transition-all flex items-center justify-center gap-2 ${
                            actualCashInput === ''
                              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
                              : 'bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-red-500/10 active:scale-95'
                          }`}
                        >
                          {actualCashInput === '' ? <Clock className="w-4 h-4" /> : <X className="w-4 h-4" />}
                          {actualCashInput === '' ? 'Esperando Conteo...' : 'Ejecutar Cierre y Guardar Arqueo'}
                        </button>

                        {profile?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => {
                              const inflowsCash = Number(getSessionInflows()?.cash) || 0;
                              const expected = (Number(registerSession?.openingBalance) || 0) + inflowsCash;
                              setConfirmModal({
                                isOpen: true,
                                title: 'Cierre Rápido con Saldo del Sistema',
                                message: `El sistema cerrará la caja automáticamente usando el saldo calculado de $${expected.toLocaleString('es-CO')} COP (Diferencia: $0). ¿Desea proceder?`,
                                onConfirm: () => {
                                  handleCloseRegister(expected, registerNotesInput || 'Cierre rápido calculado por el sistema (Cero Diferencias).');
                                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                                }
                              });
                            }}
                            className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-350 hover:text-white font-black text-xs uppercase tracking-wider py-3.5 rounded-2xl mt-2 transition-all flex items-center justify-center gap-2 active:scale-95"
                          >
                            <Sparkles className="w-4 h-4 text-lime-400" />
                            Cierre Rápido con Saldo de Sistema
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Ventas Registradas en el Turno Actual */}
                    <div className="pt-6 border-t border-zinc-800 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                          <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 text-zinc-300">
                            <ShoppingBag className="w-4 h-4 text-lime-400" />
                            Ventas en la Sesión de Caja Activa
                          </h4>
                          <p className="text-[11px] text-zinc-500 italic mt-0.5">
                            Todas las transacciones registradas desde la apertura de esta caja ({formatDateTime(registerSession.openedAt)})
                          </p>
                        </div>
                        <span className="text-[10px] font-mono font-black text-lime-400 bg-lime-400/10 border border-lime-500/20 px-2.5 py-1 rounded-full uppercase tracking-widest">
                          {(() => {
                            const openingTime = new Date(registerSession.openedAt).getTime();
                            const sList = sales.filter(s => new Date(s.created_at).getTime() >= openingTime);
                            return `${sList.length} Transacciones`;
                          })()}
                        </span>
                      </div>

                      {(() => {
                        const openingTime = new Date(registerSession.openedAt).getTime();
                        const sList = sales.filter(s => new Date(s.created_at).getTime() >= openingTime);

                        if (sList.length === 0) {
                          return (
                            <div className="bg-zinc-950 rounded-2xl border border-zinc-850 p-8 text-center text-xs text-zinc-550 font-bold italic uppercase tracking-wider">
                              No se han registrado ventas en este turno de caja.
                            </div>
                          );
                        }

                        return (
                          <div className="bg-zinc-950 rounded-2xl border border-zinc-850 overflow-hidden">
                            <div className="overflow-x-auto max-h-[250px] scrollbar-thin">
                              <table className="w-full text-left">
                                <thead>
                                  <tr className="border-b border-zinc-800 bg-zinc-900/40 text-[9px] uppercase font-black tracking-wider text-zinc-500">
                                    <th className="px-5 py-3">Cliente</th>
                                    <th className="px-5 py-3">Productos / Items</th>
                                    <th className="px-5 py-3">Método</th>
                                    <th className="px-5 py-3">Estado</th>
                                    <th className="px-5 py-3 text-right">Total</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-850 text-xs">
                                  {sList.map((sale: any) => {
                                    const clientName = clients.find(c => c.id === sale.user_id)?.full_name || sale.client?.full_name || 'Consumo Ocasional';
                                    
                                    const productNames = (sale.items || [])
                                      .map((item: any) => `${item.quantity}x ${item.product_name || 'Artículo'}`)
                                      .join(', ');

                                    return (
                                      <tr key={sale.id} className="hover:bg-zinc-900/30 text-zinc-300 font-medium">
                                        <td className="px-5 py-3 font-bold text-white truncate max-w-[150px]">{clientName}</td>
                                        <td className="px-5 py-3 text-zinc-400 truncate max-w-[250px]" title={productNames}>
                                          {productNames || <span className="italic text-zinc-650">Sin artículos</span>}
                                        </td>
                                        <td className="px-5 py-3">
                                          {sale.payment_method === 'cash' ? (
                                            <span className="text-[9px] font-black uppercase bg-lime-400/10 text-lime-400 px-2 py-0.5 rounded border border-lime-400/20">Efectivo</span>
                                          ) : sale.payment_method === 'transfer' ? (
                                            <span className="text-[9px] font-black uppercase bg-cyan-400/10 text-cyan-400 px-2 py-0.5 rounded border border-cyan-400/20">Transferencia</span>
                                          ) : (
                                            <span className="text-[9px] font-black uppercase bg-purple-400/10 text-purple-400 px-2 py-0.5 rounded border border-purple-400/20">Cuenta / Tab</span>
                                          )}
                                        </td>
                                        <td className="px-5 py-3">
                                          {sale.payment_status === 'paid' ? (
                                            <span className="text-[8px] font-bold uppercase bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">Pagado</span>
                                          ) : (
                                            <span className="text-[8px] font-bold uppercase bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded">Pendiente</span>
                                          )}
                                        </td>
                                        <td className="px-5 py-3 text-right font-black text-white font-mono">
                                          ${Number(sale.total_amount).toLocaleString('es-CO')}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: PAST ARQUEOS LOG */}
              {profile?.role !== 'recepcionista' && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-[2rem] p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-black text-white italic uppercase tracking-wider">Historial de Cierres de Caja (Auditoría)</h4>
                    <p className="text-zinc-500 text-xs italic">Bitácora histórica de arqueos de caja anteriores</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Desde:</label>
                      <input 
                        type="date"
                        value={registerHistoryDateFrom}
                        onChange={(e) => setRegisterHistoryDateFrom(e.target.value)}
                        className="bg-zinc-950 border border-zinc-800 text-white px-3 py-1.5 rounded-xl text-xs outline-none focus:border-lime-400"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Hasta:</label>
                      <input 
                        type="date"
                        value={registerHistoryDateTo}
                        onChange={(e) => setRegisterHistoryDateTo(e.target.value)}
                        className="bg-zinc-950 border border-zinc-800 text-white px-3 py-1.5 rounded-xl text-xs outline-none focus:border-lime-400"
                      />
                    </div>
                    {(registerHistoryDateFrom || registerHistoryDateTo) && (
                      <button
                        onClick={() => { setRegisterHistoryDateFrom(''); setRegisterHistoryDateTo(''); }}
                        className="p-1.5 bg-zinc-800 rounded-lg hover:bg-zinc-700 text-zinc-400 transition-all"
                        title="Limpiar filtros"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                
                {filteredRegisterHistory.length === 0 ? (
                  <div className="py-12 text-center bg-zinc-950/30 border border-dashed border-zinc-800 rounded-2xl">
                    <AlertCircle className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-xs text-zinc-500 font-medium italic mt-2">No se encuentran cierres de caja registrados para los filtros seleccionados</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-lime-500">Total Ingresos (+)</p>
                        <p className="text-sm font-mono font-black text-lime-400 mt-1">
                          ${filteredRegisterTotals.cashInflows.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-zinc-400">Total Esperado (=)</p>
                        <p className="text-sm font-mono font-black text-white mt-1">
                          ${filteredRegisterTotals.expectedBalance.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-zinc-400">Total Contado Real</p>
                        <p className="text-sm font-mono font-black text-white mt-1">
                          ${filteredRegisterTotals.actualBalanceEntered.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-2xl flex flex-col justify-between">
                        <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Diferencia Neta</p>
                        <p className={`text-sm font-mono font-black mt-1 ${filteredRegisterTotals.difference < 0 ? 'text-red-400' : filteredRegisterTotals.difference > 0 ? 'text-amber-400' : 'text-lime-400'}`}>
                          {filteredRegisterTotals.difference < 0 ? '-' : '+'}${Math.abs(filteredRegisterTotals.difference).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="overflow-x-auto border border-zinc-800 rounded-2xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-zinc-950/50 border-b border-zinc-800">
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Apertura</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Cierre</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Saldo Inicial</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Ingresos Efectivo</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Esperado</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Contado Real</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Diferencia</th>
                            <th className="px-4 py-3 font-black text-zinc-500 uppercase text-[9px] tracking-wider">Comentarios</th>
                            <th className="px-4 py-3 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800 bg-zinc-950/20">
                          {paginatedRegisterHistory.map((item, idx) => (
                          <tr key={idx} className="hover:bg-zinc-900/30 transition-all">
                            <td className="px-4 py-3 text-zinc-400 select-all font-mono font-medium whitespace-nowrap">
                              {item.openedAt ? formatDateTime(item.openedAt) : 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-zinc-400 select-all font-mono font-medium whitespace-nowrap">
                              {item.closedAt ? formatDateTime(item.closedAt) : 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-white font-mono font-bold">
                              ${item.openingBalance?.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-lime-400 font-mono font-bold">
                              ${item.cashInflows?.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-zinc-400 font-mono font-bold">
                              ${item.expectedBalance?.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-white font-mono font-black">
                              ${item.actualBalanceEntered?.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {item.difference < 0 ? (
                                <span className="bg-red-400/10 text-red-500 px-2 py-1 rounded font-mono font-black border border-red-500/20 text-[10px]">
                                  -${Math.abs(item.difference).toLocaleString()} Faltante
                                </span>
                              ) : item.difference > 0 ? (
                                <span className="bg-amber-400/10 text-amber-500 px-2 py-1 rounded font-mono font-black border border-amber-500/20 text-[10px]">
                                  +${item.difference.toLocaleString()} Sobrante
                                </span>
                              ) : (
                                <span className="bg-lime-400/10 text-lime-400 px-2 py-1 rounded font-mono font-bold border border-lime-400/20 text-[10px]">
                                  $0 OK
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-zinc-500 max-w-xs truncate font-medium" title={item.notes}>
                              {item.notes || <span className="italic">Sin notas</span>}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  const openingTime = new Date(item.openedAt).getTime();
                                  const closingTime = item.closedAt ? new Date(item.closedAt).getTime() : new Date().getTime();
                                  const sessionSales = sales.filter(s => {
                                    const saleTime = new Date(s.created_at).getTime();
                                    return saleTime >= openingTime && saleTime <= closingTime;
                                  });
                                  setSelectedSession({ ...item, sales: sessionSales });
                                  setIsDetailsModalOpen(true);
                                }}
                                className="px-3 py-1.5 bg-zinc-800 text-zinc-300 hover:bg-lime-400 hover:text-black rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer select-none"
                              >
                                Ver Detalles
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    
                    {totalRegisterPages > 1 && (
                      <div className="border-t border-zinc-850 bg-zinc-950/20 px-8 py-4 flex items-center justify-between gap-4">
                        <div className="text-xs text-zinc-550 font-medium">
                          Mostrando <span className="text-white font-bold">{Math.min(filteredRegisterHistory.length, (registerHistoryPage - 1) * REGISTER_HISTORY_PAGE_SIZE + 1)}-{Math.min(filteredRegisterHistory.length, registerHistoryPage * REGISTER_HISTORY_PAGE_SIZE)}</span> de <span className="text-white font-bold">{filteredRegisterHistory.length}</span> arqueos
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={registerHistoryPage === 1}
                            onClick={() => setRegisterHistoryPage(prev => Math.max(1, prev - 1))}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                              registerHistoryPage === 1
                                ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                                : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                            }`}
                          >
                            Anterior
                          </button>
                          
                          <div className="flex items-center gap-1 hidden sm:flex">
                            {Array.from({ length: totalRegisterPages }).map((_, i) => {
                              const pIndex = i + 1;
                              if (pIndex === 1 || pIndex === totalRegisterPages || Math.abs(pIndex - registerHistoryPage) <= 1) {
                                return (
                                  <button
                                    key={pIndex}
                                    type="button"
                                    onClick={() => setRegisterHistoryPage(pIndex)}
                                    className={`w-8 h-8 rounded-xl text-xs font-mono font-bold transition-all ${
                                      registerHistoryPage === pIndex
                                        ? 'bg-lime-400 text-black font-black'
                                        : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                                    }`}
                                  >
                                    {pIndex}
                                  </button>
                                );
                              } else if (pIndex === registerHistoryPage - 2 || pIndex === registerHistoryPage + 2) {
                                return <span key={pIndex} className="text-zinc-600 px-1">...</span>;
                              }
                              return null;
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={registerHistoryPage === totalRegisterPages}
                            onClick={() => setRegisterHistoryPage(prev => Math.min(totalRegisterPages, prev + 1))}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                              registerHistoryPage === totalRegisterPages
                                ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                                : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                            }`}
                          >
                            Siguiente
                          </button>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
                )}
              </div>
              )}
            </motion.div>
          )}

          {/* TAB 4: HISTORIAL DE VENTAS */}
          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Search Bar for History */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:max-w-md">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Buscar venta por cliente, email, id o método..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white pl-11 pr-4 py-3 rounded-2xl outline-none focus:border-lime-400 text-xs font-bold transition-all placeholder:text-zinc-650"
                  />
                </div>
                <div className="text-zinc-500 text-[11px] font-bold uppercase tracking-wider bg-zinc-950 px-4 py-2 border border-zinc-850 rounded-xl shrink-0">
                  Ventas encontradas: <span className="text-lime-400 font-black">{filteredSales.length}</span> / {sales.length}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-850 bg-zinc-950/45">
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">ID Venta</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Cliente / Atleta</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Total Neto</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Estado Pago</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Método</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Fecha y Hora</th>
                        <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Detalles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850">
                      {paginatedSales.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-8 py-16 text-center">
                            <div className="max-w-md mx-auto space-y-2">
                              <Receipt className="w-10 h-10 text-zinc-700 mx-auto" />
                              <p className="text-zinc-500 font-bold uppercase text-xs tracking-wide">No se encontraron ventas</p>
                              <p className="text-zinc-650 text-xs italic">Ningún registro coincide con "{historySearch}". Colección vacía u oculta.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedSales.map((sale) => {
                          const clientNode = clients.find(c => c.id === sale.user_id) || sale.profiles;
                          const isPaid = sale.payment_status === 'paid';
                          const isTab = sale.payment_method === 'tab';
                          
                          return (
                            <tr key={sale.id} className="hover:bg-zinc-950/20 transition-colors group">
                              <td className="px-8 py-5.5 font-mono text-[10px] text-zinc-500 select-all">
                                #{sale.id?.substring(0, 8).toUpperCase() || 'LOCAL'}
                              </td>
                              <td className="px-8 py-5.5">
                                {clientNode ? (
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full border border-zinc-800 bg-zinc-950 flex items-center justify-center overflow-hidden shrink-0">
                                      {clientNode.avatar_url ? (
                                        <img src={clientNode.avatar_url} alt="" className="w-full h-full object-cover" />
                                      ) : (
                                        <Users className="w-3.5 h-3.5 text-zinc-650" />
                                      )}
                                    </div>
                                    <span className="text-sm font-bold text-white truncate max-w-[150px]">
                                      {clientNode.full_name || clientNode.email}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-zinc-500 font-medium font-mono">Consumo Ocasional</span>
                                )}
                              </td>
                              <td className="px-8 py-5.5 font-mono text-sm font-bold text-lime-400">
                                ${Number(sale.total_amount).toLocaleString()}
                              </td>
                              <td className="px-8 py-5.5">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[9px] font-black uppercase rounded-lg ${
                                  isPaid 
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                    : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                                }`}>
                                  {isPaid ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                  {isPaid ? 'Pagado' : 'Pendiente (Tab)'}
                                </span>
                              </td>
                              <td className="px-8 py-5.5">
                                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wide">
                                  {sale.payment_method === 'cash' ? 'Efectivo' : sale.payment_method === 'transfer' ? 'Transferencia' : 'Tab/Por Pagar'}
                                </span>
                              </td>
                              <td className="px-8 py-5.5 text-xs text-zinc-500 font-mono">
                                {formatDateTime(sale.created_at)}
                              </td>
                              <td className="px-8 py-5.5 text-right">
                                <button
                                  onClick={() => {
                                    setSelectedHistorySale(sale);
                                    setViewTicketModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-750 transition-all cursor-pointer"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                  Ticket
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls for Sales */}
                {totalSalesPages > 1 && (
                  <div className="border-t border-zinc-850 bg-zinc-950/20 px-8 py-4 flex items-center justify-between gap-4">
                    <div className="text-xs text-zinc-550 font-medium">
                      Mostrando <span className="text-white font-bold">{Math.min(filteredSales.length, (historyPage - 1) * SALES_PAGE_SIZE + 1)}-{Math.min(filteredSales.length, historyPage * SALES_PAGE_SIZE)}</span> de <span className="text-white font-bold">{filteredSales.length}</span> ventas
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={historyPage === 1}
                        onClick={() => setHistoryPage(prev => Math.max(1, prev - 1))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                          historyPage === 1
                            ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                            : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                        }`}
                      >
                        Anterior
                      </button>

                      <div className="hidden sm:flex items-center gap-1.5">
                        {Array.from({ length: totalSalesPages }).map((_, idx) => {
                          const pIndex = idx + 1;
                          return (
                            <button
                              key={pIndex}
                              type="button"
                              onClick={() => setHistoryPage(pIndex)}
                              className={`w-8 h-8 rounded-xl text-xs font-mono font-bold transition-all ${
                                historyPage === pIndex
                                  ? 'bg-lime-400 text-black font-black'
                                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                              }`}
                            >
                              {pIndex}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={historyPage === totalSalesPages}
                        onClick={() => setHistoryPage(prev => Math.min(totalSalesPages, prev + 1))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                          historyPage === totalSalesPages
                            ? 'bg-zinc-955 border-zinc-900 text-zinc-650 cursor-not-allowed'
                            : 'bg-zinc-850/50 border-zinc-705 text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer'
                        }`}
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* MODAL 1: AÑADIR / EDITAR PRODUCTO */}
      <AnimatePresence>
        {isProductModalOpen && (
          <motion.div
            key="add-edit-product-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-zinc-850 flex justify-between items-center bg-zinc-950/40 shrink-0">
                <div>
                  <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">
                    {isEditingProduct ? 'Editar Producto' : 'Añadir Producto'}
                  </h3>
                  <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mt-0.5">Gestión de inventario de cafetería</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="p-2 hover:bg-zinc-800 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 pt-6 scrollbar-thin scrollbar-thumb-zinc-800">
                <form id="productForm" onSubmit={handleProductSubmit} className="space-y-6">
                  <div className="space-y-4">
                  {/* Category Selection */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Categoría de Almacén</label>
                    <select
                      value={productForm.category}
                      onChange={(e) => {
                        const cat = e.target.value;
                        setProductForm({ 
                          ...productForm, 
                          category: cat,
                          unit_name: cat === 'Suplementos' ? 'Scoop/Cuchara' : 'Unidad'
                        });
                      }}
                      className="w-full bg-zinc-950 border border-zinc-850 text-white px-5 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                    >
                      <option value="Bebidas">Bebidas (Agua, hidratantes)</option>
                      <option value="Suplementos">Suplementos (Proteína, Creatina, etc)</option>
                      <option value="Snacks">Snacks (Barras energéticas, comida)</option>
                    </select>
                  </div>

                  {productForm.category === 'Suplementos' && (
                    <div className="bg-lime-400/5 border border-lime-400/20 p-5 rounded-3xl space-y-6">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-lime-400">Asistente de Porciones</p>
                        <p className="text-[9px] text-zinc-500 font-medium leading-relaxed italic">
                          El **Scoop** es la cuchara medidora que viene dentro del tarro. Ingresa la presentación del suplemento para calcular cuántas prepararás por cada compra.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">Tipo de Suplemento</label>
                          <select
                            value={productForm.supplement_type}
                            onChange={(e) => {
                              const type = e.target.value;
                              // Recalculate if a preset is selected
                              let nextStock = productForm.stock;
                              if (productForm.presentation_preset) {
                                nextStock = calculatePortions(productForm.presentation_preset, type);
                              }
                              setProductForm({ ...productForm, supplement_type: type, stock: nextStock });
                            }}
                            className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                          >
                            <option value="proteina">Proteína / Ganador (Scoop ~30g)</option>
                            <option value="creatina_pre">Creatina / Pre-entreno (Scoop ~5-10g)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">Presentación (Tarro)</label>
                          <select
                            value={productForm.presentation_preset}
                            onChange={(e) => {
                              const preset = e.target.value;
                              const calcStock = calculatePortions(preset, productForm.supplement_type);
                              setProductForm({ 
                                ...productForm, 
                                presentation_preset: preset,
                                stock: calcStock,
                                weight_lb: preset.includes('lb') ? preset.replace('lb', '') : (preset === 'custom' ? productForm.weight_lb : '')
                              });
                            }}
                            className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                          >
                            <option value="">Seleccionar preset...</option>
                            <option value="300g">300G (10.50 OZ)</option>
                            <option value="310g">310G (10.90 OZ)</option>
                            <option value="360g">360G (12.69 OZ)</option>
                            <option value="1lb">1.0 LB</option>
                            <option value="2lb">2.0 LB</option>
                            <option value="3.9lb">3.9 LB</option>
                            <option value="4.5lb">4.5 LB</option>
                            <option value="5lb">5.0 LB (Estándar)</option>
                            <option value="10lb">10.0 LB (Saco)</option>
                            <option value="custom">Manual / Otros</option>
                          </select>
                        </div>
                      </div>

                      {productForm.presentation_preset === 'custom' && (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">
                              Unidad de Medida
                            </label>
                            <select
                              value={productForm.custom_unit || 'LB'}
                              onChange={(e) => {
                                const unit = e.target.value;
                                const calcStock = calculatePortions('custom', productForm.supplement_type, productForm.weight_lb, unit);
                                setProductForm({
                                  ...productForm,
                                  custom_unit: unit,
                                  stock: calcStock
                                });
                              }}
                              className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                            >
                              <option value="LB">Libras (LB)</option>
                              <option value="G">Gramos (G)</option>
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">
                              Peso / Cantidad Personalizada *
                            </label>
                            <div className="relative">
                              <input
                                required
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder={productForm.custom_unit === 'G' ? 'Ej: 300' : 'Ej: 3.8'}
                                value={productForm.weight_lb}
                                onChange={(e) => {
                                  const customW = e.target.value;
                                  const calcStock = calculatePortions('custom', productForm.supplement_type, customW, productForm.custom_unit || 'LB');
                                  setProductForm({
                                    ...productForm,
                                    weight_lb: customW,
                                    stock: calcStock
                                  });
                                }}
                                className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs pr-12"
                              />
                              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                                {productForm.custom_unit || 'LB'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {productForm.presentation_preset && (productForm.presentation_preset !== 'custom' || parseFloat(productForm.weight_lb) > 0) && (
                        <div className="bg-zinc-950/80 p-3.5 rounded-2xl border border-lime-400/10 flex items-center justify-center gap-4">
                          <div className="text-center">
                            <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Stock Sugerido</p>
                            <p className="text-lg font-black text-lime-400">{productForm.stock} Scoops</p>
                          </div>
                          <div className="w-px h-8 bg-zinc-800" />
                          <p className="text-[9px] text-zinc-500 font-medium italic max-w-[150px]">
                            Calculado automáticamente según peso y tipo.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Nombre del Producto *</label>
                    <input
                      required
                      type="text"
                      placeholder="Ej: Whey Protein Gold o Creatina Monohidratada"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-850 text-white px-5 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Precio por {productForm.category === 'Suplementos' ? 'Scoop' : 'Unidad'} *</label>
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        placeholder="3000"
                        value={productForm.price}
                        onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                        className="w-full bg-zinc-950 border border-zinc-850 text-white px-5 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-mono font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                        {productForm.category === 'Suplementos' ? 'Stock (Scoops Total)' : 'Stock Inicial'} *
                      </label>
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        placeholder="50"
                        value={productForm.stock}
                        onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                        className="w-full bg-zinc-950 border border-zinc-850 text-white px-5 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-mono font-bold text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Unidad/Cuchara/Porción *</label>
                    <input
                      required
                      type="text"
                      placeholder="Ej: Unidad, Cuchara, Scoop, Oz..."
                      value={productForm.unit_name}
                      onChange={(e) => setProductForm({ ...productForm, unit_name: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-850 text-white px-5 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Descripción Breve</label>
                    <textarea
                      placeholder="Ej: Helada para post-entrenamiento"
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-855 text-white p-4 h-20 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs resize-none"
                    />
                  </div>
                </div>
              </form>
            </div>

              <div className="p-8 border-t border-zinc-850 bg-zinc-950/40 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-6 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  form="productForm"
                  type="submit"
                  className="bg-lime-400 text-black px-8 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-lime-400/10 hover:bg-lime-500 transition-all active:scale-95 cursor-pointer"
                >
                  {isEditingProduct ? 'Guardar Cambios' : 'Registrar Producto'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOM CONFIRM MODAL */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <motion.div
            key="confirm-action-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-[2.5rem] shadow-2xl p-8 text-center space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-500">
                <AlertCircle className="w-8 h-8" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">
                  {confirmModal.title}
                </h3>
                <p className="text-zinc-500 text-sm font-medium leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="flex-1 py-4 rounded-2xl text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-all bg-zinc-800/50 hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmModal.onConfirm}
                  className="flex-1 bg-red-500 text-white py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 2: COBRAR CUENTA / TAB DE ATLETA EN RECEPCION */}
      <AnimatePresence>
        {checkoutTabModalOpen && selectedTabClient && (
          <motion.div
            key="checkout-tab-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20 text-orange-400">
                    <Receipt className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">Cobrar Cuenta Acumulada</h2>
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Liquidación antes de que el atleta se retire</p>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-900">
                    <span className="text-zinc-550 text-xs">Atleta titular:</span>
                    <span className="text-white font-bold text-sm">{selectedTabClient.client.full_name}</span>
                  </div>

                  <div className="max-h-[120px] overflow-y-auto space-y-2 pr-2">
                    {selectedTabClient.sales.map((sale: any, idx: number) => (
                      <div key={sale.id} className="flex justify-between items-center text-xs">
                        <span className="text-zinc-500">Consumo #{idx + 1} ({formatDateTime(sale.created_at)}):</span>
                        <span className="text-zinc-300 font-mono font-bold">${Number(sale.total_amount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center border-t border-zinc-900 pt-3 text-sm">
                    <span className="text-zinc-400">Total acumulado:</span>
                    <span className="text-xl font-mono font-black text-lime-400">${selectedTabClient.total.toLocaleString()}</span>
                  </div>
                </div>

                {/* Checkout selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1 block">Seleccionar Método de Pago Recibido</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCheckoutTabMethod('cash')}
                      className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 ${
                        checkoutTabMethod === 'cash'
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                      }`}
                    >
                      <DollarSign className="w-5 h-5 text-lime-400" />
                      <span className="text-sm font-bold text-white">Efectivo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutTabMethod('transfer')}
                      className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 ${
                        checkoutTabMethod === 'transfer'
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                      }`}
                    >
                      <CreditCard className="w-5 h-5 text-blue-400" />
                      <span className="text-sm font-bold text-white">Transferencia</span>
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutTabModalOpen(false);
                      setSelectedTabClient(null);
                    }}
                    className="flex-1 bg-zinc-850 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-800 border border-zinc-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={confirmPayTabClient}
                    className="flex-1 bg-lime-400 text-black py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-500 shadow-xl shadow-lime-400/15 cursor-pointer"
                  >
                    Cerrar Cuenta
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 3: VER DETALLE TICKET / FACTURA */}
      <AnimatePresence>
        {viewTicketModalOpen && selectedHistorySale && (
          <motion.div
            key="view-ticket-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-sm rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 flex flex-col items-center text-center space-y-4 relative">
                <button
                  type="button"
                  onClick={() => {
                    setViewTicketModalOpen(false);
                    setSelectedHistorySale(null);
                  }}
                  className="absolute top-6 right-6 p-2 hover:bg-zinc-800 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>

                {settings?.logo_url ? (
                  <img src={settings.logo_url} alt="Logo Empresa" className="w-16 h-16 object-contain rounded-xl mb-1" />
                ) : (
                  <div className="w-12 h-12 bg-lime-400/10 border border-lime-400/20 rounded-full flex items-center justify-center text-lime-400 mb-1">
                    <Receipt className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-black text-white italic uppercase tracking-tighter">Comprobante de Consumo</h3>
                  <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest font-mono mt-0.5">{settings?.gym_name || 'MONSTER PRO'} - RECEPCIÓN</p>
                  <div className="text-zinc-650 text-[10px] font-mono mt-1.5 space-y-0.5">
                    {settings?.tax_id && <p>NIT: {settings.tax_id}</p>}
                    {settings?.contact_phone && <p>Tel: {settings.contact_phone}</p>}
                    {settings?.address && <p>{settings.address}</p>}
                  </div>
                </div>

                {/* Simulated Thermal Ticket */}
                <div className="w-full bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left font-mono text-xs space-y-4 text-zinc-300">
                  <div className="border-b border-dashed border-zinc-800 pb-3 space-y-1">
                    <p className="text-[10px] text-zinc-500">Ref: {selectedHistorySale.id?.toUpperCase() || 'TX-LOCAL'}</p>
                    <p className="text-[10px] text-zinc-500">Fecha: {formatDateTime(selectedHistorySale.created_at)}</p>
                    <p className="text-[10px] text-zinc-500">Atleta: {
                      selectedHistorySale.user_id 
                        ? (clients.find(c => c.id === selectedHistorySale.user_id)?.full_name || 'Atleta Vinculado')
                        : 'Consumo Ocasional'
                    }</p>
                  </div>

                  {/* Items detail list */}
                  <div className="space-y-2 border-b border-dashed border-zinc-800 pb-3">
                    {selectedHistorySale.items?.map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between">
                        <span>{item.quantity}x {item.product_name || 'Bebida/Suplemento'}</span>
                        <span className="text-zinc-400">${(item.unit_price * item.quantity).toLocaleString()}</span>
                      </div>
                    )) || (
                      <div className="flex justify-between">
                        <span>Consumo de cafetería general</span>
                        <span>${Number(selectedHistorySale.total_amount).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-sm font-bold pt-1">
                    <span>TOTAL VENTAS:</span>
                    <span className="text-lime-400 font-mono">${Number(selectedHistorySale.total_amount).toLocaleString()} COP</span>
                  </div>

                  <div className="flex justify-between text-[10px] text-zinc-500 pt-1">
                    <span>Estado:</span>
                    <span className={selectedHistorySale.payment_status === 'paid' ? 'text-emerald-400' : 'text-orange-400 font-bold'}>
                      {selectedHistorySale.payment_status === 'paid' ? 'PAGADO COMPLETE' : 'PENDIENTE TAB'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-500">
                    <span>Método pago:</span>
                    <span className="uppercase">{selectedHistorySale.payment_method}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePrintTicket(selectedHistorySale)}
                  className="w-full bg-lime-400 hover:bg-lime-500 text-black py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest transition-all cursor-pointer shadow-xl shadow-lime-400/10 flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Comprobante
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDetailsModalOpen && selectedSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              {(() => {
                const sList = selectedSession.sales || [];
                let totalCash = 0;
                let totalTransfer = 0;
                let totalTab = 0;
                let totalGeneral = 0;

                sList.forEach((sale: any) => {
                  const method = sale.payment_method;
                  const amount = Number(sale.total_amount) || 0;
                  totalGeneral += amount;
                  
                  if (method === 'cash') totalCash += amount;
                  else if (method === 'transfer') totalTransfer += amount;
                  else totalTab += amount;
                });

                return (
                  <>
                    <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                      <div>
                        <h2 className="text-lg font-black text-white uppercase tracking-tighter">Detalles del Cierre</h2>
                        <div className="flex flex-col gap-1 mt-1">
                          <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">📅 {formatDateTime(selectedSession.openedAt)}</span>
                          {selectedSession.openedBy && (
                            <span className="text-[10px] text-zinc-500 flex items-center gap-1 font-medium bg-zinc-800/50 w-fit px-2 py-0.5 rounded-md">
                              👤 Registrado por: <span className="text-white font-bold">{selectedSession.openedBy}</span>
                            </span>
                          )}
                        </div>
                      </div>
                      <button onClick={() => setIsDetailsModalOpen(false)} className="text-zinc-500 hover:text-white cursor-pointer transition-colors p-1.5 hover:bg-zinc-800 rounded-lg">
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                      {/* Summary Blocks */}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="bg-zinc-950 p-4 rounded-[1.5rem] border border-zinc-800">
                          <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Efectivo 💵</p>
                          <p className="text-xl font-extrabold text-lime-400">${totalCash.toLocaleString()}</p>
                        </div>
                        <div className="bg-zinc-950 p-4 rounded-[1.5rem] border border-zinc-800">
                          <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Transferencias 📱</p>
                          <p className="text-xl font-extrabold text-blue-400">${totalTransfer.toLocaleString()}</p>
                        </div>
                        <div className="bg-zinc-950 p-4 rounded-[1.5rem] border border-zinc-800">
                          <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Cuentas (Tab) 🔖</p>
                          <p className="text-xl font-extrabold text-orange-400">${totalTab.toLocaleString()}</p>
                        </div>
                        <div className="bg-zinc-950 p-4 rounded-[1.5rem] border border-zinc-800">
                          <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Total Ventas 💎</p>
                          <p className="text-xl font-extrabold text-white">${totalGeneral.toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Sales Table Breakdown */}
                      <div className="bg-zinc-950 rounded-[1.5rem] border border-zinc-800 overflow-hidden">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-zinc-800 bg-zinc-900/50">
                              <th className="px-5 py-3.5 text-[10px] uppercase font-black tracking-wider text-zinc-500">Producto</th>
                              <th className="px-5 py-3.5 text-[10px] uppercase font-black tracking-wider text-zinc-500">Medio de Pago</th>
                              <th className="px-5 py-3.5 text-[10px] uppercase font-black tracking-wider text-zinc-500 text-right">Cant.</th>
                              <th className="px-5 py-3.5 text-[10px] uppercase font-black tracking-wider text-zinc-500 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-850">
                            {sList.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="px-5 py-10 text-center text-xs text-zinc-500 italic">
                                  No se registraron ventas en esta sesión de caja.
                                </td>
                              </tr>
                            ) : (
                              sList.map((sale: any) => (
                                <React.Fragment key={sale.id}>
                                  {sale.items?.map((item: any, itemIdx: number) => {
                                    const rawMethod = sale.payment_method;
                                    let methodBadge = (
                                      <span className="inline-flex px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-zinc-800/80 text-zinc-400 border border-zinc-700">
                                        Tab o Cuenta
                                      </span>
                                    );

                                    if (rawMethod === 'cash') {
                                      methodBadge = (
                                        <span className="inline-flex px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-lime-400/10 text-lime-400 border border-lime-400/20">
                                          Efectivo
                                        </span>
                                      );
                                    } else if (rawMethod === 'transfer') {
                                      methodBadge = (
                                        <span className="inline-flex px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-blue-400/10 text-blue-400 border border-blue-400/20">
                                          Transferencia
                                        </span>
                                      );
                                    }

                                    return (
                                      <tr key={`${sale.id}-${item.product_id}-${itemIdx}`} className="text-xs text-zinc-300 hover:bg-zinc-900/50 transition-all">
                                        <td className="px-5 py-3.5 font-bold text-white">{item.product_name}</td>
                                        <td className="px-5 py-3.5">{methodBadge}</td>
                                        <td className="px-5 py-3.5 text-right font-semibold text-zinc-400">{item.quantity}</td>
                                        <td className="px-5 py-3.5 text-right font-black text-white">${item.subtotal.toLocaleString()}</td>
                                      </tr>
                                    );
                                  })}
                                </React.Fragment>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="p-6 border-t border-zinc-800 flex justify-end gap-3 bg-zinc-950/20">
                      <button 
                        onClick={() => setIsDetailsModalOpen(false)}
                        className="px-5 py-2.5 rounded-xl bg-zinc-800 text-white font-bold text-xs uppercase hover:bg-zinc-750 transition-all select-none cursor-pointer"
                      >
                        Cerrar
                      </button>
                      <button 
                        onClick={() => {
                          const printWindow = window.open('', '_blank');
                          if (printWindow) {
                            const salesContent = sList.map((sale: any) => {
                              const rawMethod = sale.payment_method;
                              const methodLabel = rawMethod === 'cash' ? 'Efectivo' : rawMethod === 'transfer' ? 'Transferencia' : 'Tab/Cuenta';

                              return sale.items?.map((item: any) => `
                                <tr>
                                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${item.product_name}</td>
                                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: bold; text-transform: uppercase;">${methodLabel}</td>
                                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right;">${item.quantity}</td>
                                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right; font-weight: bold;">$${item.subtotal.toLocaleString()}</td>
                                </tr>
                              `).join('');
                            }).join('');

                            const printDate = new Date().toLocaleString();
                            const logoHtml = settings?.logo_url 
                              ? `<img src="${settings.logo_url}" alt="Logo" style="max-width: 100px; max-height: 100px; display: block; filter: grayscale(100%);" />` 
                              : '';
                            const gymName = settings?.gym_name || 'MONSTER CLUB';
                            const taxId = settings?.tax_id ? `NIT: ${settings.tax_id}` : '';
                            const phone = settings?.contact_phone ? `Tel: ${settings.contact_phone}` : '';
                            const address = settings?.address ? settings.address : '';

                            printWindow.document.write(`
                              <html>
                                <head>
                                  <title>Arqueo de Caja - Reporte de Ventas</title>
                                  <style>
                                    @page {
                                      size: letter;
                                      margin: 15mm;
                                    }
                                    body {
                                      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                                      color: #1e293b;
                                      line-height: 1.5;
                                      margin: 0;
                                      padding: 0;
                                      display: flex;
                                      flex-direction: column;
                                      align-items: center;
                                    }
                                    .report-container {
                                      width: 100%;
                                      max-width: 190mm;
                                    }
                                    .company-header {
                                      display: flex;
                                      justify-content: space-between;
                                      align-items: center;
                                      margin-bottom: 20px;
                                      padding-bottom: 15px;
                                      border-bottom: 1px solid #e2e8f0;
                                      width: 100%;
                                    }
                                    .company-info h2 {
                                      margin: 0;
                                      font-size: 20px;
                                      font-weight: 900;
                                      text-transform: uppercase;
                                      color: #0f172a;
                                    }
                                    .company-info p {
                                      margin: 2px 0;
                                      font-size: 11px;
                                      color: #64748b;
                                      font-weight: 500;
                                    }
                                    .header {
                                      border-bottom: 3px solid #0f172a;
                                      padding-bottom: 10px;
                                      margin-bottom: 25px;
                                      display: flex;
                                      justify-content: space-between;
                                      align-items: flex-end;
                                    }
                                    .header h1 {
                                      font-size: 24px;
                                      font-weight: 800;
                                      margin: 0;
                                      text-transform: uppercase;
                                      letter-spacing: -0.5px;
                                    }
                                    .header-meta {
                                      font-size: 11px;
                                      color: #64748b;
                                      font-weight: 500;
                                      text-align: right;
                                    }
                                    .summary-grid {
                                      display: grid;
                                      grid-template-columns: repeat(4, 1fr);
                                      gap: 15px;
                                      margin-bottom: 25px;
                                    }
                                    .card {
                                      background: #f8fafc;
                                      border: 1px solid #e2e8f0;
                                      padding: 15px;
                                      border-radius: 8px;
                                    }
                                    .card p {
                                      margin: 0 0 5px 0;
                                      font-size: 10px;
                                      font-weight: 800;
                                      text-transform: uppercase;
                                      color: #64748b;
                                      letter-spacing: 0.5px;
                                    }
                                    .card h2 {
                                      margin: 0;
                                      font-size: 18px;
                                      font-weight: 800;
                                      color: #0f172a;
                                    }
                                    table {
                                      width: 100%;
                                      border-collapse: collapse;
                                      margin-bottom: 30px;
                                    }
                                    th {
                                      background-color: #f1f5f9;
                                      color: #475569;
                                      font-size: 10px;
                                      font-weight: 800;
                                      text-transform: uppercase;
                                      letter-spacing: 0.5px;
                                      padding: 10px;
                                      border: 1px solid #e2e8f0;
                                      text-align: left;
                                    }
                                    th.text-right {
                                      text-align: right;
                                    }
                                    td {
                                      border: 1px solid #e2e8f0;
                                    }
                                    .footer {
                                      margin-top: 50px;
                                      border-top: 1px solid #e2e8f0;
                                      padding-top: 15px;
                                      font-size: 11px;
                                      color: #94a3b8;
                                      display: flex;
                                      justify-content: space-between;
                                    }
                                    @media print {
                                      body { margin: 0; }
                                      .no-print { display: none; }
                                    }
                                  </style>
                                </head>
                                <body>
                                  <div class="report-container">
                                    <div class="company-header">
                                      <div class="company-info">
                                        <h2>${gymName}</h2>
                                        <p>${taxId}</p>
                                        <p>${address}</p>
                                        <p>${phone}</p>
                                      </div>
                                      <div class="logo">
                                        ${logoHtml}
                                      </div>
                                    </div>

                                    <div class="header">
                                      <h1>Arqueo de Caja</h1>
                                      <div class="header-meta">
                                        <span><strong>Apertura:</strong> ${formatDateTime(selectedSession.openedAt)}</span>
                                        <br/>
                                        <span><strong>Cierre:</strong> ${selectedSession.closedAt ? formatDateTime(selectedSession.closedAt) : 'N/A'}</span>
                                        <br/>
                                        <span><strong>Impreso:</strong> ${printDate}</span>
                                      </div>
                                    </div>

                                  <div class="summary-grid">
                                    <div class="card">
                                      <p>Ventas Efectivo</p>
                                      <h2>$${totalCash.toLocaleString()}</h2>
                                    </div>
                                    <div class="card">
                                      <p>Ventas Transferencia</p>
                                      <h2>$${totalTransfer.toLocaleString()}</h2>
                                    </div>
                                    <div class="card">
                                      <p>Ventas Tab (Cuentas)</p>
                                      <h2>$${totalTab.toLocaleString()}</h2>
                                    </div>
                                    <div class="card" style="border-color: #cbd5e1; background: #f1f5f9;">
                                      <p style="color: #0f172a;">Total General</p>
                                      <h2 style="color: #0f172a;">$${totalGeneral.toLocaleString()}</h2>
                                    </div>
                                  </div>

                                  <h3 style="font-size: 16px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">Detalle de Transacciones Vendidas</h3>
                                  <table>
                                    <thead>
                                      <tr>
                                        <th>Producto</th>
                                        <th>Medio de Pago</th>
                                        <th class="text-right" style="width: 80px;">Cant.</th>
                                        <th class="text-right" style="width: 120px;">Total</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      ${salesContent || '<tr><td colspan="4" style="padding: 15px; text-align: center; color: #64748b; font-style: italic;">No se registraron ventas en esta sesión.</td></tr>'}
                                    </tbody>
                                  </table>

                                  <div class="footer">
                                    <span>Control Operativo - ${gymName}</span>
                                    <span>Firma Responsable: ___________________________</span>
                                  </div>
                                  </div>
                                </body>
                                </html>
                              `);
                            printWindow.document.close();
                            printWindow.focus();
                            // Short timeout handles loading styles or layouts properly before triggering interface dialog
                            setTimeout(() => {
                              printWindow.print();
                            }, 500);
                          }
                        }}
                        className="px-5 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-xs uppercase flex items-center gap-2 hover:bg-lime-500 transition-all select-none cursor-pointer"
                      >
                        <Printer className="w-4 h-4" /> Imprimir Carta
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
