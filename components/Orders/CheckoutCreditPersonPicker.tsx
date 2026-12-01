import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, User, X } from "lucide-react";
import { CreditPersona } from "../../services/Credit/fetchCreditPersonas";
import { useLanguage } from "../../context/LanguageContext";

export interface CheckoutCreditPersonSummary {
  _id: string;
  name: string;
  phone: string;
  address?: string;
}

export interface CheckoutCreditPersonPickerProps {
  creditPersonas: CreditPersona[];
  selectedId: string;
  onSelect: (creditPersonId: string) => void;
  selectedPersonDisplay?: CheckoutCreditPersonSummary | null;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyListMessage?: string;
  noMatchesMessage?: string;
  clearLabel?: string;
  ariaLabel?: string;
  forceClose?: boolean;
  className?: string;
}

const MYANMAR_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

const normalizeMyanmarDigits = (value: string): string =>
  value.replace(/[၀-၉]/g, (ch) => {
    const index = MYANMAR_DIGITS.indexOf(ch);
    return index >= 0 ? String(index) : ch;
  });

const normalizePhoneForMatch = (value: string): string =>
  normalizeMyanmarDigits(value).replace(/[\s\-().+/_]/g, "");

const isPhoneLikeQuery = (rawQuery: string): boolean => {
  const normalized = normalizeMyanmarDigits(rawQuery.trim());
  if (!normalized) return false;
  return /\d/.test(normalized) && /^[\d\s\-().+/_]+$/.test(normalized);
};

export const CheckoutCreditPersonPicker: React.FC<
  CheckoutCreditPersonPickerProps
> = ({
  creditPersonas,
  selectedId,
  onSelect,
  selectedPersonDisplay = null,
  placeholder,
  searchPlaceholder,
  emptyListMessage,
  noMatchesMessage,
  clearLabel,
  ariaLabel,
  forceClose = false,
  className = "",
}) => {
  const { t } = useLanguage();
  const listboxId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isComposingRef = useRef(false);

  const resolvedAriaLabel =
    ariaLabel || t("pos.selectCreditPerson") || "Credit Person";
  const resolvedPlaceholder =
    placeholder ||
    t("pos.selectCreditPersonOptional") ||
    "Select Credit Person (Optional)";
  const resolvedSearchPlaceholder =
    searchPlaceholder ||
    t("pos.searchCreditPersonPlaceholder") ||
    "Search by name or phone...";
  const resolvedEmptyListMessage =
    emptyListMessage ||
    t("pos.noCreditPersons") ||
    "No Credit Persons Available";
  const resolvedNoMatchesMessage =
    noMatchesMessage ||
    t("pos.noMatchingCreditPersons") ||
    "No matching credit persons found";
  const resolvedClearLabel =
    clearLabel || t("pos.clearCreditPerson") || "Clear selection";

  // Defensively ensure only non-blacklisted records are eligible in search results
  const activePersonas = useMemo(
    () => creditPersonas.filter((persona) => !persona.blacklist),
    [creditPersonas]
  );

  // Resolve display summary for the currently committed selection
  const selectedPerson: CheckoutCreditPersonSummary | null = useMemo(() => {
    if (!selectedId) return null;
    const fromActive = activePersonas.find((cp) => cp._id === selectedId);
    if (fromActive) {
      return {
        _id: fromActive._id,
        name: fromActive.name,
        phone: fromActive.phone,
        address: fromActive.address,
      };
    }
    if (selectedPersonDisplay && selectedPersonDisplay._id === selectedId) {
      return selectedPersonDisplay;
    }
    return null;
  }, [selectedId, activePersonas, selectedPersonDisplay]);

  // Filter active personas locally by partial name or normalized partial phone
  const filteredPersonas = useMemo(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return activePersonas;

    const lowerQuery = trimmedQuery.toLowerCase();
    const canMatchPhone = isPhoneLikeQuery(trimmedQuery);
    const normalizedPhoneQuery = canMatchPhone
      ? normalizePhoneForMatch(trimmedQuery)
      : "";

    return activePersonas.filter((persona) => {
      const nameMatches = (persona.name || "")
        .toLowerCase()
        .includes(lowerQuery);
      if (nameMatches) return true;

      if (canMatchPhone && normalizedPhoneQuery.length > 0) {
        const normalizedPhone = normalizePhoneForMatch(persona.phone || "");
        return normalizedPhone.includes(normalizedPhoneQuery);
      }

      return false;
    });
  }, [activePersonas, query]);

  // Close picker and clear temporary search query when forced closed (e.g. Add New modal opens)
  useEffect(() => {
    if (forceClose && isOpen) {
      setIsOpen(false);
      setQuery("");
      setActiveIndex(-1);
    }
  }, [forceClose, isOpen]);

  // Focus search input when opening
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  // Keep activeIndex in bounds whenever filtered results change
  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(-1);
      return;
    }
    if (filteredPersonas.length === 0) {
      setActiveIndex(-1);
      return;
    }
    setActiveIndex((prev) => {
      if (prev >= 0 && prev < filteredPersonas.length) return prev;
      return 0;
    });
  }, [filteredPersonas, isOpen]);

  // Keep keyboard-highlighted option visible inside bounded scroll area
  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, isOpen]);

  // Dismiss on outside pointerdown without disturbing committed selection
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery("");
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
    };
  }, [isOpen]);

  const handleOpenSearch = () => {
    setIsOpen(true);
    setQuery("");
    setActiveIndex(filteredPersonas.length > 0 ? 0 : -1);
  };

  const handleCloseSearch = (restoreTriggerFocus = false) => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(-1);
    if (restoreTriggerFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  };

  const handleSelectPerson = (
    personId: string,
    restoreTriggerFocus = false
  ) => {
    onSelect(personId);
    handleCloseSearch(restoreTriggerFocus);
  };

  const handleClearSelection = () => {
    onSelect("");
    setQuery("");
    setIsOpen(true);
    setActiveIndex(activePersonas.length > 0 ? 0 : -1);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleContainerBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (
      isOpen &&
      nextFocused &&
      containerRef.current &&
      !containerRef.current.contains(nextFocused)
    ) {
      handleCloseSearch(false);
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Avoid selecting or closing during IME composition
    if (
      isComposingRef.current ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredPersonas.length === 0) return;
      setActiveIndex((prev) =>
        prev < filteredPersonas.length - 1 ? prev + 1 : 0
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredPersonas.length === 0) return;
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredPersonas.length - 1
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      if (activeIndex >= 0 && filteredPersonas[activeIndex]) {
        handleSelectPerson(filteredPersonas[activeIndex]._id, true);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      handleCloseSearch(true);
    }
  };

  const activeDescendantId =
    isOpen && activeIndex >= 0 && filteredPersonas[activeIndex]
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      className={`flex-1 min-w-0 ${className}`}
    >
      <div className="flex items-center gap-1.5">
        {isOpen ? (
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={resolvedAriaLabel}
              aria-expanded={isOpen}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={activeDescendantId}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false;
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={resolvedSearchPlaceholder}
              className="w-full pl-9 pr-3 py-2.5 border border-ocean-300 rounded-xl text-sm bg-white text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-ocean-600 focus:border-transparent outline-none transition-all"
            />
          </div>
        ) : (
          <button
            ref={triggerRef}
            type="button"
            onClick={handleOpenSearch}
            aria-label={resolvedAriaLabel}
            aria-haspopup="listbox"
            aria-expanded={false}
            className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3 py-2.5 border border-ocean-200 rounded-xl text-sm bg-ocean-50/20 hover:border-ocean-300 focus:ring-2 focus:ring-ocean-600 focus:border-transparent outline-none transition-all text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <User className="h-4 w-4 text-slate-400 shrink-0" />
              {selectedPerson ? (
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold text-slate-800">
                    {selectedPerson.name}
                  </span>
                  {selectedPerson.phone && (
                    <span className="text-slate-500 ml-1.5 text-xs">
                      {selectedPerson.phone}
                    </span>
                  )}
                </span>
              ) : selectedId ? (
                <span className="min-w-0 flex-1 truncate font-medium text-slate-700">
                  {selectedId}
                </span>
              ) : (
                <span className="min-w-0 flex-1 truncate text-slate-500">
                  {activePersonas.length === 0
                    ? resolvedEmptyListMessage
                    : resolvedPlaceholder}
                </span>
              )}
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
        )}

        {selectedId && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClearSelection}
            aria-label={resolvedClearLabel}
            title={resolvedClearLabel}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Bounded in-flow results list so desktop dialogs and mobile checkout sheets scroll cleanly */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={resolvedAriaLabel}
          className="mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto overscroll-contain p-1 space-y-0.5"
        >
          {activePersonas.length === 0 ? (
            <div className="px-3 py-3 text-xs text-slate-500 text-center">
              {resolvedEmptyListMessage}
            </div>
          ) : filteredPersonas.length === 0 ? (
            <div className="px-3 py-3 text-xs text-slate-500 text-center">
              {resolvedNoMatchesMessage}
            </div>
          ) : (
            filteredPersonas.map((persona, index) => {
              const isSelected = persona._id === selectedId;
              const isActive = index === activeIndex;

              return (
                <button
                  key={persona._id}
                  id={`${listboxId}-option-${index}`}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => handleSelectPerson(persona._id)}
                  className={`w-full px-3 py-2 rounded-lg text-left transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                    isActive
                      ? "bg-ocean-50 text-ocean-800"
                      : isSelected
                        ? "bg-slate-50 text-slate-900"
                        : "hover:bg-slate-50 text-slate-800"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {persona.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      <span>{persona.phone}</span>
                      {persona.address && (
                        <span className="text-slate-400">
                          {" "}
                          • {persona.address}
                        </span>
                      )}
                    </p>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 text-ocean-600 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
