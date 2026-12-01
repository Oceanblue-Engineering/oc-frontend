import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { ChevronDown, Plus } from "lucide-react";
import { createExpense } from "../../services/Expense/createExpense";
import {
  updateExpense,
  UpdateExpensePayload,
} from "../../services/Expense/updateExpense";
import {
  fetchLocationProfiles,
  LocationProfile,
} from "../../services/Location/fetchLocationProfiles";
import { ProjectExpense } from "../../services/ProjectAnalytics/projectAnalytics.service";
import { useLanguage } from "../../context/LanguageContext";
import { Modal, Button, Input } from "../ui";

export interface ProjectExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName?: string;
  expense?: ProjectExpense | null;
  existingCategories?: string[];
  onExpenseCreated: () => void;
}

interface ExpenseFormState {
  category: string;
  amount: string;
  date: string;
  notes: string;
  locationId: string;
}

const getTodayDateInput = (): string => new Date().toISOString().split("T")[0];

const isValidDateInput = (value: string): boolean => {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
};

const formatDateForInput = (rawDate?: string): string => {
  if (!rawDate || !rawDate.trim()) return "";
  const trimmed = rawDate.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return isValidDateInput(trimmed) ? trimmed : "";
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().split("T")[0];
};

const buildInitialFormState = (
  expense?: ProjectExpense | null,
  defaultLocationId = ""
): ExpenseFormState => {
  if (expense) {
    return {
      category: expense.category || expense.expenseType || "other",
      amount:
        typeof expense.amount === "number" && Number.isFinite(expense.amount)
          ? String(expense.amount)
          : "",
      date: formatDateForInput(
        expense.date || expense.expenseDate || expense.createdAt
      ),
      notes: expense.notes ?? expense.description ?? "",
      locationId: "",
    };
  }

  return {
    category: "Materials",
    amount: "",
    date: getTodayDateInput(),
    notes: "",
    locationId: defaultLocationId,
  };
};

const CATEGORY_PRESETS = [
  { value: "Materials", labelEn: "Materials", labelMy: "ပစ္စည်းဝယ်ယူစရိတ်" },
  { value: "Labor / Wages", labelEn: "Labor / Wages", labelMy: "လုပ်အားခ / နေ့စားခ" },
  {
    value: "Transportation",
    labelEn: "Transportation",
    labelMy: "သယ်ယူပို့ဆောင်ခ",
  },
  {
    value: "Equipment & Tools",
    labelEn: "Equipment & Tools",
    labelMy: "စက်ကိရိယာ / တန်ဆာပလာ",
  },
  {
    value: "Subcontractor",
    labelEn: "Subcontractor",
    labelMy: "ကန်ထရိုက်တာခွဲ",
  },
  {
    value: "Site Preparation",
    labelEn: "Site Preparation",
    labelMy: "လုပ်ငန်းခွင် ပြင်ဆင်စရိတ်",
  },
  { value: "Electricity", labelEn: "Electricity", labelMy: "မီးဖိုး" },
  { value: "Water", labelEn: "Water", labelMy: "ရေဖိုး" },
  {
    value: "Utilities",
    labelEn: "Utilities",
    labelMy: "အထွေထွေ အသုံးစရိတ်",
  },
  { value: "Salary", labelEn: "Salary", labelMy: "လစာ" },
  {
    value: "Maintenance",
    labelEn: "Maintenance",
    labelMy: "ပြုပြင်ထိန်းသိမ်းစရိတ်",
  },
  { value: "Rent", labelEn: "Rent", labelMy: "အငှားခ" },
  { value: "Chemicals", labelEn: "Chemicals", labelMy: "ဓာတုဆေးဝါးစရိတ်" },
  { value: "Other", labelEn: "Other", labelMy: "အခြား" },
];

const STORAGE_KEY = "custom_expense_categories";

const getStoredCustomCategories = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveCustomCategoryToStorage = (categoryName: string) => {
  const trimmed = categoryName.trim();
  if (!trimmed) return;
  try {
    const current = getStoredCustomCategories();
    if (!current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      const updated = [trimmed, ...current];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.error("Failed to save custom category", err);
  }
};

export const ProjectExpenseModal: React.FC<ProjectExpenseModalProps> = ({
  isOpen,
  onClose,
  projectId,
  projectName,
  expense = null,
  existingCategories = [],
  onExpenseCreated,
}) => {
  const { t, language } = useLanguage();
  const isEditMode = Boolean(expense);

  const [locations, setLocations] = useState<LocationProfile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Combobox category states
  const [categoryInput, setCategoryInput] = useState("");
  const [categoryShowDropdown, setCategoryShowDropdown] = useState(false);
  const [customCategories, setCustomCategories] = useState<string[]>([]);

  const [formData, setFormData] = useState<ExpenseFormState>(() =>
    buildInitialFormState(expense)
  );
  const [initialEditValues, setInitialEditValues] = useState<{
    date: string;
    notes: string;
  }>(() => {
    const initial = buildInitialFormState(expense);
    return { date: initial.date, notes: initial.notes };
  });

  useEffect(() => {
    if (isOpen) {
      const initial = buildInitialFormState(
        expense,
        expense ? "" : locations[0]?._id || ""
      );
      setFormData(initial);
      setInitialEditValues({ date: initial.date, notes: initial.notes });
      setCustomCategories(getStoredCustomCategories());
      setCategoryInput("");
      setCategoryShowDropdown(false);

      if (!expense) {
        loadLocations();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, expense]);

  const loadLocations = async () => {
    try {
      const response = await fetchLocationProfiles();
      if (response.success && response.data) {
        setLocations(response.data);
        if (response.data.length > 0) {
          setFormData((prev) =>
            prev.locationId
              ? prev
              : {
                  ...prev,
                  locationId: response.data[0]._id,
                }
          );
        }
      }
    } catch (error) {
      console.error("Error loading locations:", error);
    }
  };

  // Build unique category list from presets, existing project categories, and stored custom categories
  const allCategories = useMemo(() => {
    const map = new Map<
      string,
      { value: string; labelMy?: string; isCustom?: boolean }
    >();

    // 1. Presets
    CATEGORY_PRESETS.forEach((preset) => {
      map.set(preset.value.toLowerCase(), {
        value: preset.value,
        labelMy: preset.labelMy,
        isCustom: false,
      });
    });

    // 2. Existing categories from this project
    if (existingCategories) {
      existingCategories.forEach((cat) => {
        const trimmed = cat.trim();
        if (trimmed && !map.has(trimmed.toLowerCase())) {
          map.set(trimmed.toLowerCase(), {
            value: trimmed,
            isCustom: true,
          });
        }
      });
    }

    // 3. Selected expense's category (if custom and not yet in the list)
    const expenseCategory = (
      expense?.category ||
      expense?.expenseType ||
      ""
    ).trim();
    if (expenseCategory && !map.has(expenseCategory.toLowerCase())) {
      map.set(expenseCategory.toLowerCase(), {
        value: expenseCategory,
        isCustom: true,
      });
    }

    // 4. User's saved custom categories from localStorage
    customCategories.forEach((cat) => {
      const trimmed = cat.trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), {
          value: trimmed,
          isCustom: true,
        });
      }
    });

    return Array.from(map.values());
  }, [existingCategories, expense, customCategories]);

  // Filtered categories based on user input
  const filteredCategories = useMemo(() => {
    const q = (categoryInput || formData.category || "").toLowerCase().trim();
    if (!q) return allCategories;
    return allCategories.filter(
      (c) =>
        c.value.toLowerCase().includes(q) ||
        (c.labelMy && c.labelMy.toLowerCase().includes(q))
    );
  }, [allCategories, categoryInput, formData.category]);

  // Check if current input matches any existing category exactly
  const isExactCategoryMatch = useMemo(() => {
    const q = (categoryInput || formData.category || "").toLowerCase().trim();
    if (!q) return true;
    return allCategories.some((c) => c.value.toLowerCase() === q);
  }, [allCategories, categoryInput, formData.category]);

  const handleSelectCategory = (val: string) => {
    setFormData((prev) => ({ ...prev, category: val }));
    setCategoryInput("");
    setCategoryShowDropdown(false);
  };

  const handleAddCustomCategory = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    saveCustomCategoryToStorage(trimmed);
    setCustomCategories(getStoredCustomCategories());
    setFormData((prev) => ({ ...prev, category: trimmed }));
    setCategoryInput("");
    setCategoryShowDropdown(false);
  };

  const resetForm = () => {
    setFormData(buildInitialFormState(null, locations[0]?._id || ""));
    setCategoryInput("");
    setCategoryShowDropdown(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const selectedCategory = formData.category.trim();
    const parsedAmount = Number(formData.amount);
    const isAmountValid =
      formData.amount.trim() !== "" &&
      Number.isFinite(parsedAmount) &&
      parsedAmount > 0;
    const isDateValid = isValidDateInput(formData.date);

    if (!selectedCategory || !isAmountValid || !isDateValid) {
      toast.error(
        t("expenses.fillRequiredFields") ||
          "Please fill in all required fields"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // Save custom category to localStorage for future suggestions
      saveCustomCategoryToStorage(selectedCategory);

      if (isEditMode && expense) {
        const trimmedNotes = formData.notes.trim();
        const payload: UpdateExpensePayload = {
          category: selectedCategory,
          amount: parsedAmount,
          projectId,
        };

        if (formData.date !== initialEditValues.date) {
          payload.date = formData.date;
        }

        if (trimmedNotes !== initialEditValues.notes.trim()) {
          payload.notes = trimmedNotes;
        }

        const res = await updateExpense(expense._id, payload);

        if (res.success) {
          toast.success(
            t("expenses.expenseUpdated") || "Expense updated successfully!"
          );
          handleClose();
          onExpenseCreated();
        } else {
          toast.error(
            res.message ||
              t("expenses.failedToUpdate") ||
              "Failed to update expense"
          );
        }
      } else {
        const resolvedLocationId = formData.locationId || locations[0]?._id;
        const payload = {
          category: selectedCategory,
          amount: parsedAmount,
          date: formData.date,
          projectId,
          notes: formData.notes ? formData.notes.trim() : undefined,
          ...(resolvedLocationId ? { locationId: resolvedLocationId } : {}),
        };

        const res = await createExpense(payload);

        if (res.success) {
          toast.success(
            t("projects.expenseAddedSuccess") ||
              "Project expense recorded successfully"
          );
          handleClose();
          onExpenseCreated();
        } else {
          toast.error(
            res.message ||
              t("expenses.failedToCreate") ||
              "Failed to record expense"
          );
        }
      }
    } catch (error: unknown) {
      console.error(
        isEditMode
          ? "Error updating project expense:"
          : "Error creating project expense:",
        error
      );
      const errorMessage = error instanceof Error ? error.message : "";
      const fallbackMessage = isEditMode
        ? t("expenses.failedToUpdate") || "Failed to update expense"
        : t("expenses.failedToCreate") || "Failed to record expense";
      toast.error(errorMessage || fallbackMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) handleClose();
      }}
      title={
        isEditMode
          ? t("expenses.editExpense") || "Edit Expense"
          : t("projects.addExpense") || "Add Project Expense"
      }
      description={
        projectName
          ? isEditMode
            ? `Editing expense for: ${projectName}`
            : `Recording expense for: ${projectName}`
          : undefined
      }
      size="default"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category Combobox */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">
              {t("expenses.category") || "Category"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400 font-normal">
              {language === "my"
                ? "စိတ်ကြိုက် ရိုက်ထည့်နိုင်ပါသည်"
                : "Type custom or select"}
            </span>
          </div>

          <div className="relative">
            <div className="relative flex items-center">
              <input
                type="text"
                required
                className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-200 rounded-xl hover:border-slate-300 focus:border-ocean-500 focus:ring-4 focus:ring-ocean-500/10 transition-all outline-none"
                placeholder={
                  language === "my"
                    ? "အမျိုးအစား ရွေးချယ်ပါ သို့မဟုတ် ရိုက်ထည့်ပါ..."
                    : "Type or select a category..."
                }
                value={categoryInput !== "" ? categoryInput : formData.category}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategoryInput(val);
                  setFormData((prev) => ({ ...prev, category: val }));
                  setCategoryShowDropdown(true);
                }}
                onFocus={() => setCategoryShowDropdown(true)}
                onBlur={() => {
                  setTimeout(() => setCategoryShowDropdown(false), 220);
                }}
              />
              <button
                type="button"
                tabIndex={-1}
                className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 transition-colors"
                onClick={() => setCategoryShowDropdown((prev) => !prev)}
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    categoryShowDropdown ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {categoryShowDropdown && (
              <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto p-1.5 space-y-1">
                {/* Create custom category option */}
                {(categoryInput || formData.category).trim() &&
                  !isExactCategoryMatch && (
                    <div
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleAddCustomCategory(
                          categoryInput || formData.category
                        );
                      }}
                      className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-emerald-800 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {language === "my"
                            ? "အမျိုးအစားအသစ် ထည့်မည်:"
                            : "Add custom category:"}{" "}
                          <strong className="underline">
                            "{(categoryInput || formData.category).trim()}"
                          </strong>
                        </span>
                      </span>
                      <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded font-bold uppercase shrink-0">
                        + Add
                      </span>
                    </div>
                  )}

                {/* Suggestions list */}
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((cat) => {
                    const currentVal =
                      categoryInput !== ""
                        ? categoryInput
                        : formData.category;
                    const isSelected =
                      currentVal.toLowerCase().trim() ===
                      cat.value.toLowerCase().trim();

                    return (
                      <div
                        key={cat.value}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectCategory(cat.value);
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center justify-between ${
                          isSelected
                            ? "bg-ocean-50 text-ocean-700 font-bold"
                            : "hover:bg-slate-100 text-slate-700"
                        }`}
                      >
                        <span className="truncate">
                          {cat.value}
                          {cat.labelMy && language === "my" && (
                            <span className="text-slate-400 font-normal ml-1.5">
                              ({cat.labelMy})
                            </span>
                          )}
                        </span>
                        {cat.isCustom && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/60 font-medium">
                            Custom
                          </span>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="px-3 py-2 text-xs text-slate-400 text-center">
                    {language === "my"
                      ? "ကိုက်ညီသော အမျိုးအစား မရှိပါ"
                      : "No matching category"}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Amount */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">
            {t("expenses.amount") || "Amount"} (MMK){" "}
            <span className="text-red-500">*</span>
          </label>
          <Input
            type="number"
            required
            min="1"
            step="any"
            placeholder="0"
            rightIcon={
              <span className="text-xs font-bold text-slate-400">MMK</span>
            }
            value={formData.amount}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                amount: e.target.value,
              }))
            }
          />
        </div>

        {/* Date */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">
            {t("expenses.date") || "Date"}{" "}
            <span className="text-red-500">*</span>
          </label>
          <Input
            type="date"
            required
            value={formData.date}
            onChange={(e) =>
              setFormData({ ...formData, date: e.target.value })
            }
          />
        </div>

        {/* Notes */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">
            {t("expenses.notes") || "Notes"}{" "}
            <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            rows={3}
            maxLength={500}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl hover:border-slate-300 focus:border-ocean-500 focus:ring-4 focus:ring-ocean-500/10 transition-all outline-none"
            placeholder={
              t("expenses.notesPlaceholder") ||
              "e.g. 50 bags of cement, transportation invoice..."
            }
            value={formData.notes}
            onChange={(e) =>
              setFormData({ ...formData, notes: e.target.value })
            }
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {t("common.cancel") || "Cancel"}
          </Button>
          <Button
            type="submit"
            variant="default"
            size="default"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            {isEditMode
              ? t("common.save") || "Save"
              : t("projects.addExpense") || "Record Expense"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
