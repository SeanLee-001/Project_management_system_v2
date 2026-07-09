'use client';

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import ProductCodeGenerationV2 from './ProductCodeGenerationV2';

export default function ProductCodeManagement() {
  const t = useTranslations("productCodeManagement");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const materialOptions = useMemo(() => [
    t("stainlessSteelPipe"),
    t("aluminumAlloyPlate"),
    t("copperBusbar"),
    t("carbonSteelPlate"),
    t("galvanizedSteelPipe"),
    t("pvcWirePipe"),
    t("bridge"),
    t("cable"),
  ], []);

  const handleGenerate = () => {
    if (!selectedMaterial) return;
    setIsGenerating(true);
    setTimeout(() => {
      const code = `${selectedMaterial}-${Date.now().toString(36).toUpperCase()}`;
      setGeneratedCode(code);
      setIsGenerating(false);
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* 标题区域 */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t("title")}</h1>
        <p className="text-gray-600">{t("description")}</p>
      </div>

      <ProductCodeGenerationV2 />
    </div>
  );
}
