import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  Store,
  ChevronDown,
  Loader2,
  Scan,
  X,
  User,
  Calculator,
  Calendar,
  ShoppingCart,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { getSavedPrintPaperSize } from "../utils/printPaperSize";
import { detectDevice } from "../utils/deviceDetect";
import {
  fetchStorefrontStock,
  StorefrontStockItem,
} from "../services/Storefront/fetchStorefrontStock";
import {
  fetchStorefrontProfiles,
  StorefrontProfile,
} from "../services/Storefront/fetchStorefrontProfiles";
import { fetchCategories } from "../services/Inventory/fetchCategories";
import { createOrder } from "../services/Order/createOrder";
import {
  fetchCreditPersonas,
  CreditPersona,
} from "../services/Credit/fetchCreditPersonas";
import { createCreditPersona } from "../services/Credit/createCreditPersona";
import {
  fetchTownships,
  Township,
} from "../services/Township/fetchTownships";
import { deviceDetect } from "react-device-detect";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { CheckoutCreditPersonPicker } from "../components/Orders/CheckoutCreditPersonPicker";

// Payment methods
enum PaymentMethod {
  CASH = "Cash",
  KBZ_PAY = "KBZPay",
  WAVE_PAY = "WavePay",
  AYA_PAY = "AYA Pay",
  UAB_PAY = "UAB Pay",
  MMQR = "MMQR",
  BANK_TRANSFER = "Bank Transfer",
  NORMAL = "Normal",
  HOT = "Hot",
  FOC = "FOC",
}

const POS_STOREFRONT_STORAGE_KEY = "pos_selected_storefront_id";

interface CartItem {
  stockItem: StorefrontStockItem;
  qty: number;
}

export const POS: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Data State
  const [storefronts, setStorefronts] = useState<StorefrontProfile[]>([]);
  const [selectedStorefrontId, setSelectedStorefrontId] = useState<string>(() => {
    try {
      return localStorage.getItem(POS_STOREFRONT_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [allStockItems, setAllStockItems] = useState<StorefrontStockItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const lastFetchedQueryRef = useRef<string>("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(100); // Default to 100 for POS grid

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentType, setPaymentType] = useState<"paid" | "credit">("paid");
  const [creditPersonas, setCreditPersonas] = useState<CreditPersona[]>([]);
  const [selectedCreditPersonId, setSelectedCreditPersonId] =
    useState<string>("");
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAddCreditPersonModal, setShowAddCreditPersonModal] =
    useState(false);
  const [newCreditPersonName, setNewCreditPersonName] = useState("");
  const [newCreditPersonPhone, setNewCreditPersonPhone] = useState("");
  const [newCreditPersonAddress, setNewCreditPersonAddress] = useState("");
  const [isAddingCreditPerson, setIsAddingCreditPerson] = useState(false);
  const [successOrderNumber, setSuccessOrderNumber] = useState("");
  const [showMobileCart, setShowMobileCart] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [note, setNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showStorefrontMenu, setShowStorefrontMenu] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.CASH,
  );
  // ── Delivery State ────────────────────────────────
  const [isDelivery, setIsDelivery] = useState(false);
  const [townships, setTownships] = useState<Township[]>([]);
  const [selectedTownshipId, setSelectedTownshipId] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [showDiscountCalculator, setShowDiscountCalculator] = useState(false);
  const [activeWholesalePopoverId, setActiveWholesalePopoverId] = useState<
    string | null
  >(null);
  const [discountPercentInput, setDiscountPercentInput] = useState("");
  const [createdAt, setCreatedAt] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const devices = detectDevice();

  useBodyScrollLock(
    showCheckoutModal ||
    showDiscountCalculator ||
    showAddCreditPersonModal ||
    showSuccessModal ||
    showMobileCart ||
    isProcessing
  );

  // Load storefronts and stock on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      // Load storefronts
      const sfResponse = await fetchStorefrontProfiles();
      let defaultSfId = "";
      if (sfResponse.success && sfResponse.data) {
        const activeStorefronts = sfResponse.data.filter(
          (sf) => sf.status === "active",
        );
        setStorefronts(activeStorefronts);

        // Check if user has previously saved storefront in localStorage
        let savedSfId: string | null = null;
        try {
          savedSfId = localStorage.getItem(POS_STOREFRONT_STORAGE_KEY);
        } catch (e) {
          console.error("Failed to read storefront from localStorage:", e);
        }

        const savedSf = savedSfId
          ? activeStorefronts.find((sf) => sf._id === savedSfId)
          : undefined;

        if (savedSf) {
          defaultSfId = savedSf._id;
        } else if (activeStorefronts.length > 0) {
          defaultSfId = activeStorefronts[0]._id;
          try {
            localStorage.setItem(POS_STOREFRONT_STORAGE_KEY, defaultSfId);
          } catch (e) {
            console.error("Failed to save storefront to localStorage:", e);
          }
        } else {
          try {
            localStorage.removeItem(POS_STOREFRONT_STORAGE_KEY);
          } catch (e) {
            console.error("Failed to remove storefront from localStorage:", e);
          }
        }

        setSelectedStorefrontId(defaultSfId);
      }

      // Load categories
      const catResponse = await fetchCategories();
      if (catResponse.success && catResponse.data) {
        setCategories(catResponse.data);
      }

      // Load stock items with the initial selected storefront ID
      if (defaultSfId) {
        await loadStockItems(defaultSfId);
      }
    } catch (error) {
      // console.error("Error loading initial data:", error);
      toast.error(t("pos.failedToLoadData"));
    } finally {
      setIsProcessing(false);
      setLoading(false);
    }

    // Load credit personas separately
    loadCreditPersonas();

    // Load active townships for delivery
    loadTownships();
  };

  const loadTownships = async () => {
    try {
      const res = await fetchTownships(true);
      if (res.success) setTownships(res.data.townships);
    } catch (error) {
      console.error("Error loading townships:", error);
    }
  };

  const loadCreditPersonas = async (fallbackPersona?: CreditPersona) => {
    try {
      const cpResponse = await fetchCreditPersonas();
      if (cpResponse.success && cpResponse.data) {
        const activePersonas = cpResponse.data.filter((p) => !p.blacklist);
        if (
          fallbackPersona &&
          !fallbackPersona.blacklist &&
          !activePersonas.some((p) => p._id === fallbackPersona._id)
        ) {
          activePersonas.unshift(fallbackPersona);
        }
        setCreditPersonas(activePersonas);
      }
    } catch (error) {
      console.error("Error loading credit personas:", error);
    }
  };

  useEffect(() => {
    if (selectedStorefrontId) {
      loadStockItems(selectedStorefrontId);
    }
  }, [selectedStorefrontId, search, selectedCategory, currentPage]);

  useEffect(() => {
    const handleClickOutsideWholesalePopover = (event: MouseEvent) => {
      if (!activeWholesalePopoverId) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const container = target.closest(
        `[data-wholesale-container="${activeWholesalePopoverId}"]`,
      );

      if (!container) {
        setActiveWholesalePopoverId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveWholesalePopoverId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutsideWholesalePopover);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutsideWholesalePopover,
      );
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeWholesalePopoverId]);

  const loadStockItems = async (
    storefrontIdToUse?: string,
    force = false,
  ) => {
    const targetSfId = storefrontIdToUse || selectedStorefrontId;
    if (!targetSfId) {
      return;
    }

    const queryKey = `${targetSfId}_${currentPage}_${itemsPerPage}_${selectedCategory}_${search}`;
    if (!force && lastFetchedQueryRef.current === queryKey) {
      return;
    }
    lastFetchedQueryRef.current = queryKey;

    try {
      const response = await fetchStorefrontStock(
        targetSfId,
        currentPage,
        itemsPerPage,
        selectedCategory === "All" ? undefined : selectedCategory,
        search,
      );
      // console.log("response", response);
      if (response.success && response.data) {
        setAllStockItems(response.data);
        if (response.pagination) {
          setTotalPages(response.pagination.totalPages);
          setTotalItems(response.pagination.totalItems);
        }
      }
    } catch (error) {
      console.error("Error loading stock items:", error);
      toast.error(t("pos.failedToLoadProducts"));
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    await loadStockItems(selectedStorefrontId, true);
    setLoading(false);
    toast.success(t("pos.productsRefreshed"));
  };

  // Filter products by selected storefront (search and category handled by API)
  const filteredProducts = allStockItems.filter((item) => {
    const hideProduct = item.inventoryId?._id === "69a15d55218ec5ff9a3fe4a3";
    return !hideProduct;
  });

  // Get unique categories from current storefront products
  // (Categories are now fetched from API and stored in categories state)

  const addToCart = (stockItem: StorefrontStockItem) => {
    if (stockItem.availableQuantity <= 0) {
      toast.error(t("pos.outOfStock"));
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.stockItem._id === stockItem._id,
      );
      if (existing) {
        if (existing.qty + 1 > stockItem.availableQuantity) {
          toast.error(t("pos.cannotExceedStock"));
          return prev;
        }
        return prev.map((item) =>
          item.stockItem._id === stockItem._id
            ? { ...item, qty: item.qty + 1 }
            : item,
        );
      }
      return [...prev, { stockItem, qty: 1 }];
    });
  };

  const applyWholesaleTierQuantity = (
    stockItem: StorefrontStockItem,
    tierQuantity: number,
  ) => {
    const availableQty = Number(
      stockItem.availableQuantity ?? stockItem.quantity,
    );
    const parsedTierQty = Number(tierQuantity);

    if (!Number.isFinite(availableQty) || availableQty <= 0) {
      toast.error(t("pos.outOfStock"));
      return;
    }

    if (!Number.isFinite(parsedTierQty) || parsedTierQty <= 0) {
      toast.error("Invalid wholesale quantity");
      return;
    }

    const requestedQty = Math.max(1, Math.floor(parsedTierQty));
    const finalQty = Math.min(requestedQty, availableQty);

    if (requestedQty > availableQty) {
      toast.error(t("pos.cannotExceedStock"));
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.stockItem._id === stockItem._id,
      );

      if (existing) {
        return prev.map((item) =>
          item.stockItem._id === stockItem._id
            ? { ...item, qty: finalQty }
            : item,
        );
      }

      return [...prev, { stockItem, qty: finalQty }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.stockItem._id === id) {
          const newQty = item.qty + delta;
          if (newQty > item.stockItem.availableQuantity) {
            toast.error(t("pos.cannotExceedStock"));
            return item;
          }
          if (newQty < 1) return item;
          return { ...item, qty: newQty };
        }
        return item;
      }),
    );
  };

  const setQty = (id: string, newQty: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.stockItem._id === id) {
          // Validate quantity
          if (newQty < 1) {
            return { ...item, qty: 1 };
          }
          if (newQty > item.stockItem.availableQuantity) {
            toast.error(t("pos.cannotExceedStock"));
            return { ...item, qty: item.stockItem.availableQuantity };
          }
          return { ...item, qty: newQty };
        }
        return item;
      }),
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.stockItem._id !== id));
  };

  // Handle barcode scanning from search input
  const handleBarcodeScan = async (searchValue: string) => {
    if (!searchValue.trim()) return;

    try {
      // Use API to find the exact product by barcode/code
      const response = await fetchStorefrontStock(
        selectedStorefrontId,
        1,
        1, // We only need the first matching item
        undefined,
        searchValue.trim(),
      );

      if (response.success && response.data && response.data.length > 0) {
        const matchingProduct = response.data[0];

        // Check if product is in stock
        if (matchingProduct.availableQuantity <= 0) {
          toast.error(t("pos.outOfStock"));
          setSearch(""); // Clear search
          return;
        }

        // Add to cart (will increment if already exists)
        addToCart(matchingProduct);

        // Show success feedback
        toast.success(
          `${matchingProduct.inventoryId.productName} ${t("pos.addedToCart") || "added to cart"
          }`,
        );

        // Clear search input after successful scan
        setSearch("");
      } else {
        // If no exact match found via API, we just keep the search term as is
        // so the user can see if there are partial matches in the grid
        toast.error(t("pos.productNotFound") || "Product not found");
      }
    } catch (error) {
      console.error("Error during barcode scan:", error);
      toast.error(t("pos.failedToSearchProduct") || "Failed to search product");
    }
  };

  // Calculate unit price with wholesale tiers (if eligible)
  const getItemPrice = (item: StorefrontStockItem, qty: number = 1) => {
    const basePrice = item.inventoryId.sellingPrice || 0;
    const wholesaleTiers = item.inventoryId.wholesalePrices || [];

    if (wholesaleTiers.length === 0) return basePrice;

    const eligibleTier = wholesaleTiers
      .slice()
      .sort((a, b) => a.quantity - b.quantity)
      .filter((tier) => qty >= tier.quantity)
      .pop();

    return eligibleTier?.price ?? basePrice;
  };

  const getSortedWholesaleTiers = (item: StorefrontStockItem) =>
    (item.inventoryId.wholesalePrices || [])
      .slice()
      .sort((a, b) => a.quantity - b.quantity);

  const getSafeQty = (qty: number) =>
    Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;

  const subtotal = cart.reduce((sum, item) => {
    const qty = getSafeQty(item.qty);
    return sum + getItemPrice(item.stockItem, qty || 1) * qty;
  }, 0);

  const discountAmount = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);

  // Delivery fee is added on top of the discounted line total
  const total =
    totalAfterDiscount + (isDelivery ? Number(deliveryFee) || 0 : 0);
  const combinedDiscountAmount = discountAmount;
  const equivalentDiscountPercent =
    subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;

  // Auto-update paid amount when discount or subtotal changes in checkout modal
  useEffect(() => {
    if (
      showCheckoutModal &&
      paymentType === "paid" &&
      paymentMethod !== PaymentMethod.FOC
    ) {
      // Update paid amount to match new total when discount or subtotal changes
      // Use Math.ceil to ensure it's always an integer
      // Skip for FOC as paid amount should be 0
      setPaidAmount(Math.ceil(total));
    }
  }, [showCheckoutModal, total, paymentType, paymentMethod]);

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    // Only validate paid amount for "paid" payment type, not for "credit" or "FOC"
    if (
      paymentType === "paid" &&
      paymentMethod !== PaymentMethod.FOC &&
      paidAmount < total
    ) {
      toast.error(t("pos.paidAmountError"));
      return;
    }

    // For FOC, set paid amount to 0
    const finalPaidAmount =
      paymentMethod === PaymentMethod.FOC ? 0 : paidAmount;

    setIsProcessing(true);

    try {
      // Map payment method to API format
      const paymentMethodMap: Record<PaymentMethod, string> = {
        [PaymentMethod.CASH]: "cash",
        [PaymentMethod.KBZ_PAY]: "kpay",
        [PaymentMethod.WAVE_PAY]: "wavepay",
        [PaymentMethod.AYA_PAY]: "ayapay",
        [PaymentMethod.UAB_PAY]: "uabpay",
        [PaymentMethod.BANK_TRANSFER]: "bank_transfer",
        [PaymentMethod.NORMAL]: "normal",
        [PaymentMethod.HOT]: "hot",
        [PaymentMethod.FOC]: "foc",
        [PaymentMethod.MMQR]: "MMQR",
      };

      const discountAmount = Math.round(subtotal - totalAfterDiscount);

      const selectedTownship = townships.find(
        (t) => t._id === selectedTownshipId,
      );

      const orderPayload = {
        storefrontId: selectedStorefrontId,
        ordersProducts: cart.map((item) => ({
          inventoryId: item.stockItem.inventoryId._id,
          quantity: item.qty,
        })),
        subTotal: subtotal,
        discount: discountAmount,
        finalAmount: total,
        paidAmount: finalPaidAmount,
        paymentType: paymentType,
        note: note,
        paymentMethod: paymentMethodMap[paymentMethod],
        orderDate: new Date(createdAt).toISOString(),
        ...(selectedCreditPersonId
          ? { creditPersonId: selectedCreditPersonId }
          : {}),
        // Delivery details
        deliveryDetails: isDelivery
          ? {
            township: selectedTownshipId || null,
            townshipName: selectedTownship?.name || "",
            deliveryFee: Number(deliveryFee) || 0,
            recipientName: recipientName || "",
            recipientPhone: recipientPhone || "",
            deliveryAddress: deliveryAddress || "",
          }
          : undefined,
      };

      const result = await createOrder(orderPayload);

      if (result.success) {
        const selectedStorefront = storefronts.find(
          (sf) => sf._id === selectedStorefrontId,
        );

        const receiptDeliveryFee = isDelivery ? Number(deliveryFee) || 0 : 0;
        const receiptData = {
          date: new Date().toISOString(),
          invoiceNumber: result.data?.orderNumber || `INV-${Date.now()}`,
          storefrontName: selectedStorefront?.locationName || "HONGCHI Myanmar",
          items: cart.map((i) => ({
            name: i.stockItem.inventoryId.productName,
            code: i.stockItem.inventoryId.productCode,
            qty: i.qty,
            price: getItemPrice(i.stockItem, i.qty),
          })),
          subtotal,
          discountPercent: Math.round(equivalentDiscountPercent),
          deliveryFee: receiptDeliveryFee,
          total,
          paidAmount: finalPaidAmount,
          change: finalPaidAmount - total,
          paymentMethod,
          note,
          serviceCharge: 0,
          tax: 0,
          receiptSequenceNumber:
            parseInt(result.data?.orderNumber?.split("/").pop() || "0", 10) ||
            Date.now() % 10000,
          cashierName:
            JSON.parse(localStorage.getItem("adminData") || "{}").name ||
            "Cashier",
          customerName:
            creditPersonas.find((cp) => cp._id === selectedCreditPersonId)
              ?.name ||
            (isDelivery ? recipientName : "") ||
            "",
          customerPhone:
            creditPersonas.find((cp) => cp._id === selectedCreditPersonId)
              ?.phone ||
            (isDelivery ? recipientPhone : "") ||
            "",
          customerAddress:
            creditPersonas.find((cp) => cp._id === selectedCreditPersonId)
              ?.address ||
            (isDelivery ? deliveryAddress : "") ||
            "",
        };
        // Save receipt data and redirect to receipt page
        const receiptId = `receipt_${receiptData.invoiceNumber}`;
        localStorage.setItem(receiptId, JSON.stringify(receiptData));

        // Device detection for print method selection
        const device = detectDevice();

        // Auto-print receipt based on device
        if (device.isAndroid || device.isIOS) {
          // For mobile devices (Android/iOS), navigate to receipt page
          navigate(
            `/mobile-print/${receiptData.invoiceNumber}?size=${getSavedPrintPaperSize()}`,
          );
        } else {
          // For desktop/Windows, use thermal receipt function
          navigate(
            `/print-receipt/${receiptData.invoiceNumber}?size=${getSavedPrintPaperSize()}&autoprint=1`,
          );
        }
        // console.log("Device:", device);

        // Navigate to professional A4 receipt page

        setCart([]);
        setDiscount(0);
        setNote("");
        setPaidAmount(0);
        setPaymentMethod(PaymentMethod.CASH);
        setPaymentType("paid");
        setSelectedCreditPersonId("");
        setCreatedAt(new Date().toISOString().split("T")[0]);

        // Show success modal instead of toast
        setSuccessOrderNumber(result.data?.orderNumber || `INV-${Date.now()}`);
        setShowSuccessModal(true);

        // Refresh stock after sale
        await loadStockItems(selectedStorefrontId, true);
      } else {
        toast.error(result.message || t("pos.failedToProcessSale"));
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error(t("pos.failedToProcessSale"));
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle storefront change
  const handleStorefrontChange = (storefrontId: string) => {
    setSelectedStorefrontId(storefrontId);
    try {
      localStorage.setItem(POS_STOREFRONT_STORAGE_KEY, storefrontId);
    } catch (e) {
      console.error("Failed to save selected storefront to localStorage:", e);
    }
    setCart([]); // Clear cart when switching storefronts
    setSelectedCategory("All");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-dark-100">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-2" />
          <p className="text-dark-600">{t("pos.loading")}</p>
        </div>
      </div>
    );
  }

  if (storefronts.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-dark-100">
        <div className="text-center">
          <Store className="w-8 h-8 text-primary mx-auto mb-2" />
          <p className="text-dark-600">
            You are not assigned to any storefront. Please contact the
            administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-2rem)] overflow-hidden gap-4 bg-transparent">
      {/* Product Grid */}
      <div className="flex-1 bg-white border border-gray-200/50 rounded-3xl p-4 lg:p-6 shadow-sm flex flex-col overflow-hidden">
        {/* Title and Subtitle */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-[#18181b] tracking-tight">{t("pos.title")}</h1>
          <p className="text-xs text-gray-400 mt-1">{t("pos.subtitle")}</p>
        </div>

        {/* Search Bar with Storefront Badge */}
        <div className="mb-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            {/* Combined Search/Barcode Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-[13px] h-5 w-5 text-gray-400 pointer-events-none" />
              <Scan className="absolute right-3 top-[13px] h-5 w-5 text-gray-400 pointer-events-none opacity-50" />
              <input
                type="text"
                placeholder={"Search products"}
                className="search-input w-full pl-10 pr-10 py-2.5 border border-dark-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white shadow-sm"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                // onKeyDown={(e) => {
                //   // When Enter is pressed, try to scan barcode first
                //   if (e.key === "Enter" && search.trim()) {
                //     e.preventDefault();
                //     handleBarcodeScan(search);
                //     // If barcode was found and added, search is already cleared
                //     // If not found, continue with regular search (filtering happens automatically)
                //   }
                // }}
                // onBlur={() => {
                //   // Auto-process barcode when input loses focus (useful for barcode scanners that auto-tab)
                //   // Only if search value exists and looks like it could be a barcode (length >= 3)
                //   // This helps with barcode scanners that send data on blur
                //   if (search.trim() && search.trim().length >= 3) {
                //     handleBarcodeScan(search);
                //   }
                // }}
                autoFocus
              />
            </div>

            {/* Category Selector */}
            <select
              className="w-full sm:w-auto border border-dark-200 rounded-xl px-4 py-2.5 bg-white focus:ring-2 focus:ring-primary focus:border-primary outline-none shadow-sm"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="All">{t("pos.allCategories")}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Storefront Settings Button */}
            <div className="relative">
              <button
                onClick={() => setShowStorefrontMenu(!showStorefrontMenu)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-3 py-2.5 bg-dark text-white rounded-xl hover:bg-dark-800 transition-all shadow-sm"
              >
                <Store className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium max-w-[120px] truncate">
                  {storefronts.find((sf) => sf._id === selectedStorefrontId)
                    ?.locationName || "Store"}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-primary transition-transform duration-200 ${showStorefrontMenu ? "rotate-180" : ""
                    }`}
                />
              </button>

              {/* Dropdown Menu */}
              {showStorefrontMenu && (
                <>
                  {/* Backdrop */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowStorefrontMenu(false)}
                  />
                  {/* Menu */}
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-dark-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-3 bg-dark-50 border-b border-dark-200">
                      <p className="text-xs font-semibold text-dark-500 uppercase tracking-wider">
                        {t("pos.selectStorefront")}
                      </p>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {storefronts.map((sf) => (
                        <button
                          key={sf._id}
                          onClick={() => {
                            handleStorefrontChange(sf._id);
                            setShowStorefrontMenu(false);
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-primary/10 transition-colors ${sf._id === selectedStorefrontId
                              ? "bg-primary/20 border-l-4 border-primary"
                              : ""
                            }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${sf._id === selectedStorefrontId
                                ? "bg-primary text-white"
                                : "bg-dark-100 text-dark-500"
                              }`}
                          >
                            <Store className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-dark-800 truncate">
                              {sf.locationName}
                            </p>
                            <p className="text-xs text-dark-400">
                              {sf.locationCode}
                            </p>
                          </div>
                          {sf._id === selectedStorefrontId && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="p-2 border-t border-dark-200 bg-dark-50">
                      <button
                        onClick={() => {
                          handleRefresh();
                          setShowStorefrontMenu(false);
                        }}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-dark-600 hover:bg-dark-100 rounded-lg transition-colors"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                        />
                        {t("pos.refreshProducts")}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Product Count */}
        <div className="mb-2 text-sm text-gray-600">
          {t("pos.showingProducts").replace(
            "{count}",
            filteredProducts.length.toString(),
          )}
        </div>

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-2 sm:p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
            <div className="text-sm text-gray-600">
              {t("pos.showingProducts").replace(
                "{count}",
                ((currentPage - 1) * itemsPerPage + 1).toString(),
              )}{" "}
              to {Math.min(currentPage * itemsPerPage, totalItems)} of{" "}
              {totalItems}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="First Page"
              >
                <ChevronDown className="w-4 h-4 rotate-90" />
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                {t("common.previous") || "Prev"}
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2)
                    pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg border transition-colors text-sm ${currentPage === pageNum
                          ? "bg-primary text-white border-primary"
                          : "hover:bg-gray-50 border-gray-200"
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                {t("common.next") || "Next"}
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Last Page"
              >
                <ChevronDown className="w-4 h-4 -rotate-90" />
              </button>
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="flex overflow-y-auto grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4 pb-20">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              {selectedStorefrontId
                ? t("pos.noProductsInStorefront")
                : t("pos.pleaseSelectStorefront")}
            </div>
          ) : (
            filteredProducts.map((stockItem) => (
              <div
                key={stockItem._id}
                onClick={() => addToCart(stockItem)}
                className={`bg-white p-2 sm:p-4 rounded-xl shadow-sm border border-dark-200 cursor-pointer transition-all hover:shadow-lg hover:border-primary hover:scale-[1.02] flex flex-col ${stockItem.quantity === 0
                    ? "opacity-50 grayscale pointer-events-none"
                    : ""
                  }`}
              >
                <div className="">
                  <h3 className="font-medium text-gray-800 text-xs sm:text-sm line-clamp-2">
                    {stockItem.inventoryId.productName}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-gray-400 mt-1 font-mono">
                    {stockItem.inventoryId.productCode}
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-500 mt-1">
                    {stockItem.inventoryId.category}
                  </p>
                </div>
                <div className="mt-2 sm:mt-4 flex justify-between items-end">
                  <span className="font-bold text-primary-600 text-xs sm:text-sm">
                    {getItemPrice(stockItem).toLocaleString()} MMK
                  </span>
                  {stockItem.inventoryId.wholesalePrices &&
                    stockItem.inventoryId.wholesalePrices.length > 0 && (
                      <div
                        className="relative"
                        data-wholesale-container={stockItem._id}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveWholesalePopoverId((prev) =>
                              prev === stockItem._id ? null : stockItem._id,
                            );
                          }}
                          className="text-[10px] text-amber-700 font-semibold bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 hover:bg-amber-100 transition-colors"
                        >
                          Wholesale
                        </button>

                        {activeWholesalePopoverId === stockItem._id && (
                          <div
                            className="absolute right-0 top-7 z-20 w-52 bg-white border border-gray-200 rounded-lg shadow-xl p-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="text-[11px] font-semibold text-slate-600 mb-2">
                              Wholesale prices
                            </div>
                            <div className="grid grid-cols-2 text-[11px] font-semibold text-slate-500 pb-1">
                              <span>Quantity</span>
                              <span className="text-right">Price</span>
                            </div>
                            <div className="border-t border-slate-200">
                              {getSortedWholesaleTiers(stockItem).map(
                                (tier) => (
                                  <button
                                    type="button"
                                    key={
                                      tier._id ||
                                      `${tier.quantity}-${tier.price}`
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      applyWholesaleTierQuantity(
                                        stockItem,
                                        Number(tier.quantity),
                                      );
                                      setActiveWholesalePopoverId(null);
                                    }}
                                    className="w-full grid grid-cols-2 py-1.5 px-1 border-b border-slate-100 last:border-b-0 text-[11px] rounded hover:bg-amber-50 hover:text-amber-900 transition-colors cursor-pointer"
                                  >
                                    <span className="text-slate-700">
                                      {tier.quantity}+
                                    </span>
                                    <span className="text-right text-slate-800 font-medium">
                                      {tier.price.toLocaleString()}
                                    </span>
                                  </button>
                                ),
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cart Sidebar - Desktop only */}
      <div className="hidden lg:flex lg:w-96 bg-white flex-col border border-gray-200/50 rounded-3xl shadow-sm h-full overflow-hidden p-6 justify-between">
        <div className="mb-4">
          <h2 className="font-bold text-xl text-gray-800 tracking-tight">{t("pos.currentSale")}</h2>
          {selectedStorefrontId && (
            <span className="inline-block mt-2 bg-[#f4f4f5] text-[#3f3f46] border border-[#e4e4e7] px-2.5 py-0.5 rounded-full text-xs font-semibold">
              {
                storefronts.find((sf) => sf._id === selectedStorefrontId)
                  ?.locationName
              }
            </span>
          )}
        </div>

        <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${cart.length === 0 ? "flex flex-col justify-center" : ""}`}>
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center bg-ocean-50/60 border border-ocean-100/40 rounded-3xl p-8 my-auto text-center shadow-sm">
              <ShoppingCart className="w-10 h-10 text-[#27272a] mb-4 flex-shrink-0" />
              <p className="text-sm font-semibold text-[#27272a] whitespace-pre-line leading-relaxed">
                {t("pos.emptyCart")}
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.stockItem._id}
                className="flex justify-between items-start border-b border-gray-200 pb-4"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">
                    {item.stockItem.inventoryId.productName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {getItemPrice(
                      item.stockItem,
                      getSafeQty(item.qty) || 1,
                    ).toLocaleString()}{" "}
                    MMK x {getSafeQty(item.qty)} ={" "}
                    {(
                      getItemPrice(item.stockItem, getSafeQty(item.qty) || 1) *
                      getSafeQty(item.qty)
                    ).toLocaleString()}{" "}
                    MMK
                  </p>
                </div>
                <div className="cart-item-controls flex items-center gap-2 ml-2">
                  <button
                    onClick={() => updateQty(item.stockItem._id, -1)}
                    className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={item.stockItem.availableQuantity}
                    value={item.qty}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 1;
                      setQty(item.stockItem._id, value);
                    }}
                    onBlur={(e) => {
                      // Ensure quantity is at least 1 when input loses focus
                      const value = parseInt(e.target.value) || 1;
                      if (value < 1) {
                        setQty(item.stockItem._id, 1);
                      }
                    }}
                    className="text-sm font-medium w-12 text-center border border-gray-300 rounded px-1 py-1 focus:ring-2 focus:ring-primary focus:border-primary outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    onClick={() => updateQty(item.stockItem._id, 1)}
                    className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.stockItem._id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded ml-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Summary & Checkout Button */}
        <div className="mt-auto pt-4 border-t border-gray-100 bg-white space-y-4">
          <div className="border border-gray-200/80 rounded-2xl p-4 bg-white space-y-2.5">
            <div className="flex justify-between text-sm text-gray-500 font-medium">
              <span>{t("pos.items")}</span>
              <span>
                {cart.reduce((sum, item) => sum + getSafeQty(item.qty), 0)}{" "}
                {t("pos.itemsLower")}
              </span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-base font-bold text-gray-700">{t("common.total")}</span>
              <span className="text-lg font-black text-[#27272a]">{subtotal.toLocaleString()} MMK</span>
            </div>
          </div>

          <button
            onClick={() => {
              // Auto-fill paid amount with total when opening checkout modal
              // Set to 0 for FOC or Credit, otherwise use total
              const initialPaidAmount =
                paymentMethod === PaymentMethod.FOC || paymentType === "credit"
                  ? 0
                  : Math.ceil(total);
              setPaidAmount(initialPaidAmount);
              setShowCheckoutModal(true);
            }}
            disabled={cart.length === 0}
            className="w-full bg-[#27272a] hover:bg-ocean-900 text-white py-3.5 rounded-2xl font-bold transition-all shadow-md hover:shadow-lg hover:shadow-ocean-600/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>{t("pos.proceedToCheckout")}</span>
          </button>
        </div>
      </div>

      {/* Mobile Floating Cart Button */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 right-4 z-40">
          <button
            onClick={() => setShowMobileCart(true)}
            className="bg-primary text-white px-4 py-3 rounded-full shadow-xl flex items-center gap-2 font-bold text-sm"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>
              {cart.reduce((sum, item) => sum + getSafeQty(item.qty), 0)} |{" "}
              {subtotal.toLocaleString()} MMK
            </span>
          </button>
        </div>
      )}

      {/* Mobile Cart Panel */}
      {showMobileCart && (
        <div className="lg:hidden fixed inset-0 z-50 overscroll-contain">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowMobileCart(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[80vh] flex flex-col">
            {/* Mobile Cart Header */}
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="font-bold text-lg">{t("pos.currentSale")}</h2>
              <button
                onClick={() => setShowMobileCart(false)}
                className="p-1 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Mobile Cart Items */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center text-gray-400 mt-10">
                  {t("pos.emptyCart")}
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.stockItem._id}
                    className="flex justify-between items-start border-b border-gray-200 pb-4"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">
                        {item.stockItem.inventoryId.productName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {getItemPrice(
                          item.stockItem,
                          getSafeQty(item.qty) || 1,
                        ).toLocaleString()}{" "}
                        MMK x {getSafeQty(item.qty)} ={" "}
                        {(
                          getItemPrice(
                            item.stockItem,
                            getSafeQty(item.qty) || 1,
                          ) * getSafeQty(item.qty)
                        ).toLocaleString()}{" "}
                        MMK
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <button
                        onClick={() => updateQty(item.stockItem._id, -1)}
                        className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.stockItem.availableQuantity}
                        value={item.qty}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 1;
                          setQty(item.stockItem._id, value);
                        }}
                        className="text-sm font-medium w-12 text-center border border-gray-300 rounded px-1 py-1 focus:ring-2 focus:ring-primary focus:border-primary outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        onClick={() => updateQty(item.stockItem._id, 1)}
                        className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.stockItem._id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded ml-1 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mobile Cart Summary & Checkout */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{t("pos.items")}</span>
                  <span>
                    {cart.reduce((sum, item) => sum + getSafeQty(item.qty), 0)}{" "}
                    {t("pos.itemsLower")}
                  </span>
                </div>
                <div className="flex justify-between text-xl font-bold text-gray-900">
                  <span>{t("common.total")}</span>
                  <span>{subtotal.toLocaleString()} MMK</span>
                </div>
              </div>

              <button
                onClick={() => {
                  const initialPaidAmount =
                    paymentMethod === PaymentMethod.FOC ||
                      paymentType === "credit"
                      ? 0
                      : Math.ceil(total);
                  setPaidAmount(initialPaidAmount);
                  setShowMobileCart(false);
                  setShowCheckoutModal(true);
                }}
                disabled={cart.length === 0}
                className="w-full bg-primary hover:bg-primary/90 text-white py-3 rounded-lg font-bold transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {t("pos.proceedToCheckout")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm overscroll-contain">
          <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-16 h-16 animate-spin text-primary" />
            <div className="text-center">
              <p className="text-xl font-bold text-gray-800 mb-1">
                {t("pos.processing")}
              </p>
              <p className="text-sm text-gray-500">
                Please wait while we process your order...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overscroll-contain">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md sm:mx-4 max-h-[100vh] sm:max-h-[90vh] overflow-hidden flex flex-col border border-slate-100">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-[#27272a]/5">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-800">
                  {t("pos.checkout") || "Checkout"}
                </h3>
                <button
                  onClick={() => setShowCheckoutModal(false)}
                  className="p-1.5 hover:bg-slate-200/50 rounded-full transition-all cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <p className="text-sm font-semibold text-slate-400 mt-1">
                {cart.reduce((sum, item) => sum + getSafeQty(item.qty), 0)}{" "}
                {t("pos.itemsLower")} • {subtotal.toLocaleString()} MMK
              </p>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4 no-scrollbar">
              {/* Payment Type */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.paymentType")}
                </label>
                <select
                  className="payment-type-select w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={paymentType}
                  onChange={(e) => {
                    setPaymentType(e.target.value as "paid" | "credit");
                    if (e.target.value === "paid") {
                      setPaymentMethod(PaymentMethod.CASH);
                      // Reset to total when switching back to paid
                      setPaidAmount(Math.ceil(total));
                    } else if (e.target.value === "credit") {
                      setPaymentMethod(PaymentMethod.CASH);
                      // Set initial value to zero for credit
                      setPaidAmount(0);
                    }
                  }}
                >
                  <option value="paid">{t("pos.paid")}</option>
                  <option value="credit">{t("pos.credit")}</option>
                </select>
              </div>

              {/* Order Date */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.orderDate") || "Order Date"}
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                    value={createdAt}
                    onChange={(e) => setCreatedAt(e.target.value)}
                  />
                </div>
              </div>

              {/* Credit Person Selector */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.selectCreditPerson")}
                </label>
                <div className="flex items-start gap-2">
                  <CheckoutCreditPersonPicker
                    creditPersonas={creditPersonas}
                    selectedId={selectedCreditPersonId}
                    onSelect={setSelectedCreditPersonId}
                    placeholder={t("pos.selectCreditPersonOptional")}
                    searchPlaceholder={t("pos.searchCreditPersonPlaceholder")}
                    emptyListMessage={t("pos.noCreditPersons")}
                    noMatchesMessage={t("pos.noMatchingCreditPersons")}
                    clearLabel={t("pos.clearCreditPerson")}
                    ariaLabel={t("pos.selectCreditPerson")}
                    forceClose={showAddCreditPersonModal}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setNewCreditPersonName("");
                      setNewCreditPersonPhone("");
                      setNewCreditPersonAddress("");
                      setShowAddCreditPersonModal(true);
                    }}
                    className="px-4 py-2.5 bg-[#27272a] hover:bg-[#27272a]/90 text-white rounded-full transition-all shadow-md shadow-ocean-600/10 flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    {t("pos.addCreditPerson")}
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.paymentMethod")}
                </label>
                <select
                  className="payment-method-select w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                >
                  {paymentType === "credit" ? (
                    <>
                      <option value={PaymentMethod.CASH}>
                        {t("pos.cash")}
                      </option>
                      <option value={PaymentMethod.KBZ_PAY}>
                        {t("pos.kbzPay")}
                      </option>
                      <option value={PaymentMethod.WAVE_PAY}>
                        {t("pos.wavePay")}
                      </option>
                      <option value={PaymentMethod.AYA_PAY}>
                        {t("pos.ayaPay")}
                      </option>
                      <option value={PaymentMethod.UAB_PAY}>
                        {t("pos.uabPay")}
                      </option>
                      <option value={PaymentMethod.BANK_TRANSFER}>
                        {t("pos.bankTransfer")}
                      </option>
                      <option value={PaymentMethod.MMQR}>
                        <span>MMQR</span>
                      </option>
                      <option value={PaymentMethod.FOC}>
                        <span>FOC</span>
                      </option>
                    </>
                  ) : (
                    <>
                      <option value={PaymentMethod.CASH}>
                        {t("pos.cash")}
                      </option>
                      <option value={PaymentMethod.KBZ_PAY}>
                        {t("pos.kbzPay")}
                      </option>
                      <option value={PaymentMethod.WAVE_PAY}>
                        {t("pos.wavePay")}
                      </option>
                      <option value={PaymentMethod.AYA_PAY}>
                        {t("pos.ayaPay")}
                      </option>
                      <option value={PaymentMethod.UAB_PAY}>
                        {t("pos.uabPay")}
                      </option>
                      <option value={PaymentMethod.BANK_TRANSFER}>
                        {t("pos.bankTransfer")}
                      </option>
                      <option value={PaymentMethod.MMQR}>
                        <span>MMQR</span>
                      </option>
                      <option value={PaymentMethod.FOC}>
                        <span>FOC</span>
                      </option>
                    </>
                  )}
                </select>
              </div>

              {/* Delivery / Pickup */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.deliveryMethod")}
                </label>
                <div className="inline-flex bg-slate-100 rounded-xl p-1 w-full">
                  {[
                    { id: false, label: t("pos.pickup") },
                    { id: true, label: t("pos.delivery") },
                  ].map((opt) => (
                    <button
                      key={String(opt.id)}
                      type="button"
                      onClick={() => {
                        setIsDelivery(opt.id);
                        if (!opt.id) setDeliveryFee(0);
                      }}
                      className={`flex-1 px-4 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${isDelivery === opt.id
                          ? "bg-ocean-600 text-white shadow-sm"
                          : "text-slate-500 hover:bg-white"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {isDelivery && (
                <div className="space-y-3 p-4 border border-ocean-100 bg-ocean-50/40 rounded-xl">
                  {/* Township selector */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                      {t("pos.township")}
                    </label>
                    <select
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-ocean-600 focus:border-transparent outline-none transition-all"
                      value={selectedTownshipId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedTownshipId(id);
                        const tw = townships.find((t) => t._id === id);
                        setDeliveryFee(tw ? Number(tw.deliveryFee) || 0 : 0);
                      }}
                    >
                      <option value="">{t("pos.selectTownship")}</option>
                      {townships.map((tw) => (
                        <option key={tw._id} value={tw._id}>
                          {tw.name} — {tw.deliveryFee.toLocaleString()} MMK
                        </option>
                      ))}
                    </select>
                  </div>


                  {selectedTownshipId && (
                    <p className="text-xs font-semibold text-ocean-700">
                      {t("pos.deliveryFee")}:{" "}
                      {(Number(deliveryFee) || 0).toLocaleString()} MMK
                    </p>
                  )}
                </div>
              )}

              {/* Discount (Flat MMK) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-slate-500 flex items-center gap-1.5">
                    {t("pos.discount")} (MMK)
                    {discountAmount > 0 && (
                      <span className="text-xs font-bold text-ocean-700 bg-ocean-50 border border-ocean-200/60 px-2 py-0.5 rounded-full">
                        ≈ {equivalentDiscountPercent.toFixed(1)}%
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountPercentInput(
                        equivalentDiscountPercent > 0
                          ? String(Math.round(equivalentDiscountPercent * 10) / 10)
                          : ""
                      );
                      setShowDiscountCalculator(true);
                    }}
                    className="flex items-center gap-1 text-xs font-semibold text-ocean-700 hover:text-ocean-800 bg-ocean-50 hover:bg-ocean-100 border border-ocean-200/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    title="Calculate from percentage (%)"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>% Calculator</span>
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  placeholder="0"
                  className="discount-input w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={discount === 0 ? "" : discount}
                  onChange={(e) => {
                    const val = e.target.value === "" ? 0 : Number(e.target.value);
                    setDiscount(Math.min(Math.max(0, val), subtotal));
                  }}
                />
              </div>

              {/* Paid Amount */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {paymentMethod === PaymentMethod.FOC
                    ? `${t("pos.paidAmount")} (MMK) - ${t("pos.focMessage") || "Free of Charge"}`
                    : `${t("pos.paidAmount")} (MMK)`}
                  {paymentType === "paid" &&
                    paymentMethod !== PaymentMethod.FOC && (
                      <span className="text-red-500">*</span>
                    )}
                </label>
                <input
                  type="number"
                  min="0"
                  disabled={paymentMethod === PaymentMethod.FOC}
                  className={`w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all ${paymentMethod === PaymentMethod.FOC
                      ? "bg-slate-100 cursor-not-allowed"
                      : ""
                    }`}
                  value={paymentMethod === PaymentMethod.FOC ? 0 : paidAmount}
                  onChange={(e) => {
                    const value =
                      e.target.value === "" ? 0 : Number(e.target.value);
                    // Use Math.ceil to ensure paid amount is always an integer
                    setPaidAmount(Math.ceil(value));
                  }}
                  placeholder={
                    paymentMethod === PaymentMethod.FOC
                      ? "0"
                      : t("pos.enterPaidAmount")
                  }
                />
              </div>

              {/* Note */}
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("pos.note")} ({t("common.optional")})
                </label>
                <input
                  type="text"
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("pos.notePlaceholder")}
                />
              </div>

              {/* Order Summary */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div className="flex justify-between text-sm font-semibold text-slate-600">
                  <span>{t("common.subtotal")}</span>
                  <span>{subtotal.toLocaleString()} MMK</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600 font-semibold">
                    <span>
                      {t("common.discount")} ({equivalentDiscountPercent.toFixed(1)}%)
                    </span>
                    <span>-{discountAmount.toLocaleString()} MMK</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-slate-800 pt-2.5 border-t border-slate-150">
                  <span>{t("common.total")}</span>
                  <span>{total.toLocaleString()} MMK</span>
                </div>
                {paidAmount > 0 &&
                  paidAmount >= total &&
                  paymentType === "paid" && (
                    <div className="change-display-row flex justify-between text-sm text-green-600 font-bold">
                      <span>{t("common.change")}</span>
                      <span>{(paidAmount - total).toLocaleString()} MMK</span>
                    </div>
                  )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-slate-100 bg-slate-50/50 space-y-2.5">
              <button
                onClick={() => {
                  handleCheckout();
                  setShowCheckoutModal(false);
                }}
                disabled={
                  cart.length === 0 ||
                  isProcessing ||
                  (paymentType === "paid" && paidAmount < total) ||
                  (paymentType === "credit" && paidAmount > total)
                }
                className="complete-sale-btn w-full bg-[#27272a] hover:bg-[#27272a]/90 text-white py-3 rounded-full font-semibold transition-all shadow-md shadow-ocean-600/15 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />{" "}
                    {t("pos.processing")}
                  </>
                ) : (
                  <>
                    {t("pos.completeSale")} • {total.toLocaleString()} MMK
                  </>
                )}
              </button>
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="w-full py-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-all text-sm font-semibold cursor-pointer"
              >
                {t("common.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Percentage Discount Calculator Modal */}
      {showDiscountCalculator && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[9999] p-4 overscroll-contain">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="p-5 border-b border-slate-100 bg-[#27272a]/5 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-ocean-600" />
                Percentage Discount Calculator (%)
              </h2>
              <button
                onClick={() => {
                  setShowDiscountCalculator(false);
                  setDiscountPercentInput("");
                }}
                className="p-1.5 hover:bg-slate-200/50 rounded-full transition-all cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Current Subtotal */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
                <p className="text-xs font-semibold text-slate-500 mb-1">Current Subtotal</p>
                <p className="text-2xl font-black text-slate-800">
                  {subtotal.toLocaleString()} MMK
                </p>
              </div>

              {/* Percentage Input */}
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1.5">
                  Discount Percentage (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    className="w-full border border-slate-200 rounded-xl p-3 pr-10 text-base font-bold text-slate-800 focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                    placeholder="Enter percentage (e.g. 10)"
                    value={discountPercentInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "" || (Number(val) >= 0 && Number(val) <= 100)) {
                        setDiscountPercentInput(val);
                      }
                    }}
                  />
                  <span className="absolute right-3.5 top-3.5 font-bold text-slate-400 text-sm">
                    %
                  </span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 20, 25, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercentInput(String(pct))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      Number(discountPercentInput) === pct
                        ? "bg-[#27272a] text-white border-[#27272a]"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              {/* Calculated Summary Card */}
              {discountPercentInput && Number(discountPercentInput) > 0 && (
                <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs sm:text-sm font-semibold text-slate-700">
                    <span>Discount Percentage:</span>
                    <span className="font-bold text-emerald-700">
                      {Number(discountPercentInput)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs sm:text-sm font-semibold text-slate-700">
                    <span>Calculated Discount:</span>
                    <span className="font-bold text-emerald-700">
                      -
                      {Math.round(
                        (subtotal * Number(discountPercentInput)) / 100
                      ).toLocaleString()}{" "}
                      MMK
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm sm:text-base font-black text-slate-900 pt-2 border-t border-emerald-200">
                    <span>New Total:</span>
                    <span className="text-emerald-800">
                      {Math.max(
                        0,
                        Math.round(
                          subtotal -
                            (subtotal * Number(discountPercentInput)) / 100
                        )
                      ).toLocaleString()}{" "}
                      MMK
                    </span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowDiscountCalculator(false);
                    setDiscountPercentInput("");
                  }}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-medium text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const pct = Number(discountPercentInput) || 0;
                    if (pct > 0 && pct <= 100) {
                      const calculatedMMK = Math.round((subtotal * pct) / 100);
                      setDiscount(calculatedMMK);
                      setShowDiscountCalculator(false);
                      setDiscountPercentInput("");
                      toast.success(
                        `Applied ${pct}% discount (-${calculatedMMK.toLocaleString()} MMK)`
                      );
                    }
                  }}
                  disabled={
                    !discountPercentInput ||
                    Number(discountPercentInput) <= 0 ||
                    Number(discountPercentInput) > 100
                  }
                  className="px-5 py-2.5 bg-[#27272a] hover:bg-[#27272a]/90 text-white rounded-xl transition-all font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                >
                  Apply Discount
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Credit Person Modal */}
      {showAddCreditPersonModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm overscroll-contain">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden border border-slate-100">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 bg-[#27272a]/5">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-800">
                  {t("pos.addCreditPerson")}
                </h3>
                <button
                  onClick={() => setShowAddCreditPersonModal(false)}
                  className="p-1.5 hover:bg-slate-200/50 rounded-full transition-all cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>

            {/* Form */}
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("credits.name")} *
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={newCreditPersonName}
                  onChange={(e) => setNewCreditPersonName(e.target.value)}
                  placeholder={t("credits.namePlaceholder")}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("credits.phone")} *
                </label>
                <input
                  type="tel"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={newCreditPersonPhone}
                  onChange={(e) => setNewCreditPersonPhone(e.target.value)}
                  placeholder={t("credits.phonePlaceholder")}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-500 mb-1.5">
                  {t("credits.address")}
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#27272a] focus:border-transparent outline-none transition-all"
                  value={newCreditPersonAddress}
                  onChange={(e) => setNewCreditPersonAddress(e.target.value)}
                  placeholder={t("credits.addressPlaceholder")}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-100 flex gap-3 bg-slate-50/50">
              <button
                onClick={() => setShowAddCreditPersonModal(false)}
                className="flex-1 px-4 py-2.5 border border-ocean-200 rounded-full text-sm font-semibold text-[#27272a] bg-white hover:bg-ocean-50/50 transition-all cursor-pointer"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={async () => {
                  if (!newCreditPersonName.trim()) {
                    toast.error(t("credits.nameRequired"));
                    return;
                  }
                  if (!newCreditPersonPhone.trim()) {
                    toast.error(t("credits.phoneRequired"));
                    return;
                  }
                  setIsAddingCreditPerson(true);
                  try {
                    const result = await createCreditPersona({
                      name: newCreditPersonName.trim(),
                      phone: newCreditPersonPhone.trim(),
                      address: newCreditPersonAddress.trim() || undefined,
                    });
                    if (result.success && result.data) {
                      toast.success(t("credits.profileCreated"));
                      const createdPersona = result.data;
                      setCreditPersonas((prev) =>
                        prev.some((cp) => cp._id === createdPersona._id)
                          ? prev
                          : [createdPersona, ...prev]
                      );
                      setSelectedCreditPersonId(createdPersona._id);
                      setShowAddCreditPersonModal(false);
                      await loadCreditPersonas(createdPersona);
                    } else {
                      toast.error(
                        result.message || t("credits.failedToCreate"),
                      );
                    }
                  } catch {
                    toast.error(t("credits.failedToCreate"));
                  } finally {
                    setIsAddingCreditPerson(false);
                  }
                }}
                disabled={isAddingCreditPerson}
                className="flex-1 px-4 py-2.5 bg-[#27272a] hover:bg-[#27272a]/90 text-white rounded-full text-sm font-semibold transition-all shadow-md shadow-ocean-600/15 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isAddingCreditPerson ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t("credits.creating")}
                  </>
                ) : (
                  t("credits.createProfile")
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm overscroll-contain">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            {/* Success Icon and Header */}
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-8 text-center">
              <div className="w-20 h-20 bg-white rounded-full mx-auto flex items-center justify-center mb-4">
                <svg
                  className="w-12 h-12 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {t("pos.saleCompleted")}
              </h2>
              <p className="text-green-50 text-sm">
                Your order has been processed successfully
              </p>
            </div>

            {/* Action Button */}
            <div className="p-6 pt-6">
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setSuccessOrderNumber("");
                }}
                className="w-full bg-primary hover:bg-primary/90 text-white py-3 rounded-lg font-bold transition-colors shadow-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
