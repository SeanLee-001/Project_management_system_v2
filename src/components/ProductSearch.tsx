"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Product } from "@/storage/database";

interface ProductSearchProps {
  value: string;
  onChange: (value: string) => void;
  onProductSelect: (product: Product) => void;
  disabled?: boolean;
}

export default function ProductSearch({
  value,
  onChange,
  onProductSelect,
  disabled = false,
}: ProductSearchProps) {
  const t = useTranslations("productSearch");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  // 搜索产品
  const searchProducts = async (keyword: string) => {
    if (!keyword.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/products/search?code=${encodeURIComponent(keyword)}&mode=fuzzy`);
      const json = await res.json();
      if (json.success) {
        const products = Array.isArray(json.data) ? json.data : [json.data];
        setSearchResults(products);
      }
    } catch (error) {
      console.error("Error searching products:", error);
    } finally {
      setLoading(false);
    }
  };

  // 防抖搜索
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        searchProducts(value);
      }, 300);
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [value]);

  // 处理产品选择
  const handleSelectProduct = (product: Product) => {
    onChange(product.materialCode);
    setShowDropdown(false);
    onProductSelect(product);
  };

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          if (value.trim() && searchResults.length > 0) {
            setShowDropdown(true);
          }
        }}
        disabled={disabled}
        className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
        placeholder={t("placeholder")}
      />
      {loading && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
        </div>
      )}
      {showDropdown && searchResults.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-96 w-full overflow-auto rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("materialCode")}</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("projectName")}</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("specification")}</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {searchResults.map((product) => (
                <tr
                  key={product.id}
                  onClick={() => handleSelectProduct(product)}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 border-b dark:border-gray-700 last:border-0"
                >
                  <td className="px-3 py-2 font-mono text-blue-600 dark:text-blue-400">{product.materialCode}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{product.projectName}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{product.specification || '-'}</td>
                  <td className="px-3 py-2">
                    {product.status === 'active' ? (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">{t("enabled")}</span>
                    ) : (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">{t("disabled")}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showDropdown && !loading && searchResults.length === 0 && value.trim() && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-500 shadow-lg dark:border-gray-600 dark:bg-gray-700 dark:text-gray-400">
          {t("noResults")}
        </div>
      )}
    </div>
  );
}
