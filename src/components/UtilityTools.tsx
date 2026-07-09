"use client";

import { useState, useEffect } from "react";
import { evaluate } from "mathjs";
import { useTranslations } from "next-intl";
import {
  isHoliday,
  isWorkDay,
  isHolidayDay,
  getHolidaySchedule,
  type Holiday,
  type HolidaySchedule
} from "@/data/chinese-holidays";

type ToolType = "calculator" | "calendar" | "tax" | "loan" | "notepad" | "excel";

interface UtilityToolsProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UtilityTools({ isOpen, onClose }: UtilityToolsProps) {
  const t = useTranslations("utilityTools");
  const [selectedTool, setSelectedTool] = useState<ToolType | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-4">
      <div className="w-full max-w-6xl max-h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t("title")}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-64 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 p-4 overflow-y-auto">
            <div className="space-y-2">
              <ToolButton
                icon="🧮"
                label={t("tool.calculator")}
                selected={selectedTool === "calculator"}
                onClick={() => setSelectedTool("calculator")}
              />
              <ToolButton
                icon="📅"
                label={t("tool.calendar")}
                selected={selectedTool === "calendar"}
                onClick={() => setSelectedTool("calendar")}
              />
              <ToolButton
                icon="💰"
                label={t("tool.tax")}
                selected={selectedTool === "tax"}
                onClick={() => setSelectedTool("tax")}
              />
              <ToolButton
                icon="🏦"
                label={t("tool.loan")}
                selected={selectedTool === "loan"}
                onClick={() => setSelectedTool("loan")}
              />
              <ToolButton
                icon="📊"
                label={t("tool.excel")}
                selected={selectedTool === "excel"}
                onClick={() => setSelectedTool("excel")}
              />
              <ToolButton
                icon="📝"
                label={t("tool.notepad")}
                selected={selectedTool === "notepad"}
                onClick={() => setSelectedTool("notepad")}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {selectedTool === "calculator" && <Calculator />}
            {selectedTool === "calendar" && <Calendar />}
            {selectedTool === "tax" && <TaxCalculator />}
            {selectedTool === "loan" && <LoanCalculator />}
            {selectedTool === "excel" && <ExcelFunctions />}
            {selectedTool === "notepad" && <Notepad />}
            {!selectedTool && (
              <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                <p>{t("selectTool")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolButton({
  icon,
  label,
  selected,
  onClick,
}: {
  icon: string;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
        selected
          ? "bg-blue-500 text-white"
          : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
      }`}
    >
      <span className="text-2xl">{icon}</span>
      <span className="font-medium">{label}</span>
    </button>
  );
}

function Calculator() {
  const t = useTranslations("utilityTools.calculator");
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [angleMode, setAngleMode] = useState<"DEG" | "RAD">("DEG");
  const [isSecond, setIsSecond] = useState(false);

  const toRadians = (deg: number) => (deg * Math.PI) / 180;
  const toDegrees = (rad: number) => (rad * 180) / Math.PI;

  const factorial = (n: number): number => {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  };

  const evaluateScientific = (expr: string): number => {
    let processed = expr
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/\^/g, "**")
      .replace(/√/g, "Math.sqrt")
      .replace(/π/g, "Math.PI")
      .replace(/e/g, "Math.E")
      .replace(/sin\(/g, (isSecond ? "Math.asin(" : "Math.sin("))
      .replace(/cos\(/g, (isSecond ? "Math.acos(" : "Math.cos("))
      .replace(/tan\(/g, (isSecond ? "Math.atan(" : "Math.tan("))
      .replace(/log\(/g, "Math.log10(")
      .replace(/ln\(/g, "Math.log(")
      .replace(/!\)/g, ")");

    if (angleMode === "DEG" && !isSecond) {
      const originalSin = Math.sin;
      const originalCos = Math.cos;
      const originalTan = Math.tan;

      Math.sin = (x) => originalSin(toRadians(x));
      Math.cos = (x) => originalCos(toRadians(x));
      Math.tan = (x) => originalTan(toRadians(x));

      const result = evaluate(processed);

      Math.sin = originalSin;
      Math.cos = originalCos;
      Math.tan = originalTan;

      return result;
    }

    return evaluate(processed);
  };

  const handleClick = (value: string) => {
    if (value === "C") {
      setDisplay("0");
      setExpression("");
    } else if (value === "AC") {
      setDisplay("0");
      setExpression("");
      setHistory([]);
    } else if (value === "DEL") {
      setDisplay(display.length === 1 ? "0" : display.slice(0, -1));
    } else if (value === "2nd") {
      setIsSecond(!isSecond);
    } else if (value === "DEG/RAD") {
      setAngleMode(angleMode === "DEG" ? "RAD" : "DEG");
    } else if (value === "=") {
      try {
        const result = evaluateScientific(display);
        const formattedResult = Number.isFinite(result) ? result.toString() : t("error");
        setHistory([...history, `${display} = ${formattedResult}`]);
        setDisplay(formattedResult);
        setExpression("");
      } catch (error) {
        setDisplay(t("error"));
      }
    } else {
      setDisplay(display === "0" ? value : display + value);
    }
  };

  const sciButtons1 = isSecond 
    ? ["sin⁻¹", "cos⁻¹", "tan⁻¹", "log", "ln"]
    : ["sin", "cos", "tan", "log", "ln"];
  
  const sciButtons2 = isSecond
    ? ["x²", "1/x", "n!", "π", "e"]
    : ["x²", "√", "^", "(", ")"];

  const basicButtons = [
    ["7", "8", "9", "DEL", "AC"],
    ["4", "5", "6", "×", "÷"],
    ["1", "2", "3", "+", "-"],
    ["0", ".", "π", "e", "="],
  ];

  const getButtonClass = (btn: string) => {
    if (btn === "=") return "bg-blue-500 hover:bg-blue-600 text-white col-span-1";
    if (["C", "AC", "DEL"].includes(btn)) return "bg-red-500 hover:bg-red-600 text-white";
    if (["×", "÷", "+", "-"].includes(btn)) return "bg-orange-500 hover:bg-orange-600 text-white";
    if (["sin", "cos", "tan", "sin⁻¹", "cos⁻¹", "tan⁻¹", "log", "ln"].includes(btn)) return "bg-purple-500 hover:bg-purple-600 text-white text-sm";
    if (["x²", "√", "^", "(", ")", "1/x", "n!"].includes(btn)) return "bg-indigo-500 hover:bg-indigo-600 text-white text-sm";
    if (["π", "e"].includes(btn)) return "bg-cyan-500 hover:bg-cyan-600 text-white";
    if (btn === "2nd") return "bg-gray-700 hover:bg-gray-600 text-white text-xs";
    if (btn === "DEG/RAD") return "bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold";
    return "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t("title")}</h3>
        <div className="flex gap-2">
          <button
            onClick={() => handleClick("2nd")}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              isSecond ? "bg-purple-500 text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            2nd
          </button>
          <button
            onClick={() => handleClick("DEG/RAD")}
            className="px-3 py-1 rounded text-xs font-bold transition-colors bg-teal-500 hover:bg-teal-600 text-white"
          >
            {angleMode}
          </button>
        </div>
      </div>

      <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
        <div className="text-right text-4xl font-bold text-gray-900 dark:text-white mb-2 overflow-x-auto">
          {display}
        </div>
        {expression && (
          <div className="text-right text-sm text-gray-500 dark:text-gray-400">
            {expression}
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2">
        {sciButtons1.map((btn) => (
          <button
            key={btn}
            onClick={() => handleClick(btn + "(")}
            className={`h-10 rounded-lg font-medium transition-colors ${getButtonClass(btn)}`}
          >
            {btn}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-2">
        {sciButtons2.map((btn) => {
          let clickValue = btn;
          if (btn === "x²") clickValue = "^2";
          if (btn === "1/x") clickValue = "^(-1)";
          if (btn === "n!") clickValue = "!";
          return (
            <button
              key={btn}
              onClick={() => handleClick(clickValue)}
              className={`h-10 rounded-lg font-medium transition-colors ${getButtonClass(btn)}`}
            >
              {btn}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-5 gap-2">
        {basicButtons.flat().map((btn) => (
          <button
            key={btn}
            onClick={() => handleClick(btn)}
            className={`h-14 rounded-lg font-medium transition-colors ${getButtonClass(btn)}`}
          >
            {btn}
          </button>
        ))}
      </div>

      {history.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t("history")}</h4>
            <button
              onClick={() => setHistory([])}
              className="text-xs text-red-500 hover:text-red-600"
            >
              {t("clear")}
            </button>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 max-h-40 overflow-y-auto">
            {history.slice().reverse().slice(0, 10).map((item, index) => (
              <div
                key={index}
                onClick={() => {
                  const result = item.split(" = ")[1];
                  if (result && result !== t("error")) {
                    setDisplay(result);
                  }
                }}
                className="text-sm text-gray-600 dark:text-gray-400 py-1 hover:bg-gray-200 dark:hover:bg-gray-700 px-2 rounded cursor-pointer"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Calendar() {
  const t = useTranslations("utilityTools.calendar");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showHolidayInfo, setShowHolidayInfo] = useState(false);
  const [holidaySchedule, setHolidaySchedule] = useState<HolidaySchedule[]>([]);

  useEffect(() => {
    const year = currentDate.getFullYear();
    setHolidaySchedule(getHolidaySchedule(year));
  }, [currentDate]);

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const getLunarDate = (year: number, month: number, day: number) => {
    const lunarMap = t.raw("lunarMonths") as string[];
    const lunarDayMap = t.raw("lunarDays") as string[];
    const lunarMonth = (month + 9) % 12;
    const lunarDay = day;
    return `${lunarMap[lunarMonth]}${lunarDayMap[lunarDay - 1] || t("lunarDay30")}`;
  };

  const getGanZhiYear = (year: number) => {
    const gan = t.raw("gan") as string[];
    const zhi = t.raw("zhi") as string[];
    const ganIndex = (year - 4) % 10;
    const zhiIndex = (year - 4) % 12;
    return `${gan[ganIndex]}${zhi[zhiIndex]}${t("yearSuffix")}`;
  };

  const getZodiac = (year: number) => {
    const zodiacs = t.raw("zodiacs") as string[];
    return zodiacs[(year - 4) % 12];
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(year, month, day);
    setSelectedDate(clickedDate);
    setShowHolidayInfo(true);
  };

  const monthNames = t.raw("monthNames") as string[];
  const weekDays = t.raw("weekDays") as string[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white"
        >
          {t("prevMonth")}
        </button>
        <div className="text-center">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {year}{t("yearSuffix")} {monthNames[month]}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {getGanZhiYear(year)} · {getZodiac(year)}{t("yearSuffix")}
          </p>
        </div>
        <button
          onClick={nextMonth}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white"
        >
          {t("nextMonth")}
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((day) => (
          <div key={day} className="text-center py-2 font-medium text-gray-700 dark:text-gray-300">
            {day}
          </div>
        ))}
        {Array.from({ length: firstDay }).map((_, index) => (
          <div key={`empty-${index}`} className="p-2"></div>
        ))}
        {Array.from({ length: daysInMonth }).map((_, index) => {
          const day = index + 1;
          const date = new Date(year, month, day);
          const isToday = new Date().toDateString() === date.toDateString();
          const holiday = isHoliday(date);
          const isHolidayDayFlag = isHolidayDay(date);
          const isWorkDayFlag = isWorkDay(date);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;

          let bgColor = "bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white";
          if (isToday) {
            bgColor = "bg-blue-500 text-white";
          } else if (holiday && holiday.isHoliday) {
            bgColor = "bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/40 text-gray-900 dark:text-white";
          } else if (isWorkDayFlag) {
            bgColor = "bg-yellow-100 dark:bg-yellow-900/30 hover:bg-yellow-200 dark:hover:bg-yellow-900/40 text-gray-900 dark:text-white";
          } else if (isHolidayDayFlag) {
            bgColor = "bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/40 text-gray-900 dark:text-white";
          } else if (isWeekend) {
            bgColor = "bg-gray-100 dark:bg-gray-700/50 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-white";
          }

          return (
            <div
              key={day}
              onClick={() => handleDateClick(day)}
              className={`p-2 rounded-lg text-center cursor-pointer transition-colors relative ${bgColor}`}
            >
              <div className="font-medium">{day}</div>
              <div className="text-xs mt-1 text-gray-500 dark:text-gray-400">
                {getLunarDate(year, month, day)}
              </div>
              {(holiday && holiday.isHoliday) && (
                <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></div>
              )}
              {isWorkDayFlag && (
                <div className="absolute top-0 right-0 w-2 h-2 bg-yellow-500 rounded-full"></div>
              )}
              {holiday && !holiday.isHoliday && (
                <div className="absolute bottom-0 right-0 w-2 h-2 bg-blue-500 rounded-full"></div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
          <span>{t("legend.holiday")}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <span>{t("legend.makeup")}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
          <span>{t("legend.special")}</span>
        </div>
      </div>

      {holidaySchedule.length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <h4 className="font-medium text-gray-900 dark:text-white mb-3">{t("schedule.title")}</h4>
          <div className="space-y-3">
            {holidaySchedule.map((schedule, index) => (
              <div key={index} className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-medium text-gray-900 dark:text-white">{schedule.name}</h5>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {schedule.startDate} {t("to")} {schedule.endDate}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {schedule.description}
                </p>
                {schedule.holidays.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {schedule.holidays.map((holiday, hIndex) => (
                      <span
                        key={hIndex}
                        className="px-2 py-1 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded"
                      >
                        {holiday}
                      </span>
                    ))}
                  </div>
                )}
                {schedule.workDays.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400">{t("makeupWork")}</span>
                    {schedule.workDays.map((workDay, wIndex) => (
                      <span
                        key={wIndex}
                        className="px-2 py-1 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded"
                      >
                        {workDay}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {showHolidayInfo && selectedDate && (
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-900 dark:text-white">
              {selectedDate.getFullYear()}{t("yearSuffix")}{selectedDate.getMonth() + 1}{t("monthSuffix")}{selectedDate.getDate()}{t("daySuffix")}
            </h4>
            <button
              onClick={() => setShowHolidayInfo(false)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>
          <div className="space-y-2 text-sm">
            <div className="text-gray-700 dark:text-gray-300">
              {t("lunar")}: {getLunarDate(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())}
            </div>
            {(() => {
              const holiday = isHoliday(selectedDate);
              if (holiday) {
                return (
                  <div className={`p-2 rounded ${holiday.isHoliday ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'}`}>
                    <div className="font-medium">{holiday.name}</div>
                    <div className="text-xs mt-1">{holiday.description}</div>
                  </div>
                );
              }
              return null;
            })()}
            {isWorkDay(selectedDate) && (
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded">
                <div className="font-medium">{t("makeupDay.title")}</div>
                <div className="text-xs mt-1">{t("makeupDay.desc")}</div>
              </div>
            )}
            {isHolidayDay(selectedDate) && !isHoliday(selectedDate) && (
              <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded">
                <div className="font-medium">{t("restDay.title")}</div>
                <div className="text-xs mt-1">{t("restDay.desc")}</div>
              </div>
            )}
            {!isHoliday(selectedDate) && !isHolidayDay(selectedDate) && !isWorkDay(selectedDate) && (
              <div className="text-gray-500 dark:text-gray-400">
                {t("noSpecial")}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <h4 className="font-medium text-gray-900 dark:text-white mb-2">{t("lunarDesc.title")}</h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {t("lunarDesc.text")}
        </p>
      </div>
    </div>
  );
}

function TaxCalculator() {
  const t = useTranslations("utilityTools.tax");
  const [income, setIncome] = useState("");
  const [deduction, setDeduction] = useState("5000");
  const [insurance, setInsurance] = useState("0");
  const [specialDeductions, setSpecialDeductions] = useState("0");
  const [result, setResult] = useState<{
    taxIncome: number;
    taxAmount: number;
    afterTaxIncome: number;
  } | null>(null);

  const taxBrackets = [
    { threshold: 36000, rate: 0.03, deduction: 0 },
    { threshold: 144000, rate: 0.1, deduction: 210 },
    { threshold: 300000, rate: 0.2, deduction: 1410 },
    { threshold: 420000, rate: 0.25, deduction: 2660 },
    { threshold: 660000, rate: 0.3, deduction: 4410 },
    { threshold: 960000, rate: 0.35, deduction: 7160 },
    { threshold: Infinity, rate: 0.45, deduction: 15160 },
  ];

  const calculateTax = () => {
    const preTaxIncome = parseFloat(income) || 0;
    const deductionAmount = parseFloat(deduction) || 0;
    const insuranceAmount = parseFloat(insurance) || 0;
    const specialDeductionAmount = parseFloat(specialDeductions) || 0;

    const taxIncome = preTaxIncome - deductionAmount - insuranceAmount - specialDeductionAmount;
    const positiveTaxIncome = Math.max(0, taxIncome);

    let taxAmount = 0;
    for (const bracket of taxBrackets) {
      if (positiveTaxIncome <= bracket.threshold) {
        taxAmount = positiveTaxIncome * bracket.rate - bracket.deduction;
        break;
      }
    }

    setResult({
      taxIncome: positiveTaxIncome,
      taxAmount,
      afterTaxIncome: preTaxIncome - insuranceAmount - taxAmount,
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t("title")}</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("income.label")}
          </label>
          <input
            type="number"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            placeholder={t("income.placeholder")}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("threshold.label")}
          </label>
          <input
            type="number"
            value={deduction}
            onChange={(e) => setDeduction(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("insurance.label")}
          </label>
          <input
            type="number"
            value={insurance}
            onChange={(e) => setInsurance(e.target.value)}
            placeholder={t("insurance.placeholder")}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("specialDeductions.label")}
          </label>
          <input
            type="number"
            value={specialDeductions}
            onChange={(e) => setSpecialDeductions(e.target.value)}
            placeholder={t("specialDeductions.placeholder")}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <button
          onClick={calculateTax}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors"
        >
          {t("calculate")}
        </button>
      </div>

      {result && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg space-y-3">
          <h4 className="font-medium text-gray-900 dark:text-white">{t("result.title")}</h4>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.taxableIncome")}</span>
            <span className="font-medium text-gray-900 dark:text-white">¥{result.taxIncome.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.incomeTax")}</span>
            <span className="font-medium text-red-600 dark:text-red-400">¥{result.taxAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.afterTaxIncome")}</span>
            <span className="font-medium text-green-600 dark:text-green-400">¥{result.afterTaxIncome.toFixed(2)}</span>
          </div>
        </div>
      )}

      <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <h4 className="font-medium text-gray-900 dark:text-white mb-2">{t("rateTable.title")}</h4>
        <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
          <div>{t("rateTable.bracket0")}</div>
          <div>{t("rateTable.bracket1")}</div>
          <div>{t("rateTable.bracket2")}</div>
          <div>{t("rateTable.bracket3")}</div>
          <div>{t("rateTable.bracket4")}</div>
          <div>{t("rateTable.bracket5")}</div>
          <div>{t("rateTable.bracket6")}</div>
        </div>
      </div>
    </div>
  );
}

function LoanCalculator() {
  const t = useTranslations("utilityTools.loan");
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("4.65");
  const [months, setMonths] = useState("360");
  const [calcType, setCalcType] = useState<"equalPayment" | "equalPrincipal">("equalPayment");
  const [result, setResult] = useState<{
    monthlyPayment: number;
    totalInterest: number;
    totalAmount: number;
    firstMonthPayment?: number;
    lastMonthPayment?: number;
  } | null>(null);

  const calculateLoan = () => {
    const p = parseFloat(principal) || 0;
    const r = (parseFloat(rate) || 0) / 100 / 12;
    const n = parseInt(months) || 0;

    if (p <= 0 || r <= 0 || n <= 0) return;

    if (calcType === "equalPayment") {
      const monthlyPayment = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalAmount = monthlyPayment * n;
      const totalInterest = totalAmount - p;

      setResult({
        monthlyPayment,
        totalInterest,
        totalAmount,
      });
    } else {
      const monthlyPrincipal = p / n;
      const firstMonthPayment = monthlyPrincipal + p * r;
      const lastMonthPayment = monthlyPrincipal + (monthlyPrincipal * r);
      const totalInterest = ((n + 1) * p * r) / 2;
      const totalAmount = p + totalInterest;

      setResult({
        monthlyPayment: (totalAmount / n),
        totalInterest,
        totalAmount,
        firstMonthPayment,
        lastMonthPayment,
      });
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t("title")}</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("principal.label")}
          </label>
          <input
            type="number"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            placeholder={t("principal.placeholder")}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("rate.label")}
          </label>
          <input
            type="number"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            step="0.01"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("term.label")}
          </label>
          <select
            value={months}
            onChange={(e) => setMonths(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="60">{t("term.option5")}</option>
            <option value="120">{t("term.option10")}</option>
            <option value="180">{t("term.option15")}</option>
            <option value="240">{t("term.option20")}</option>
            <option value="300">{t("term.option25")}</option>
            <option value="360">{t("term.option30")}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("repaymentMethod.label")}
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="equalPayment"
                checked={calcType === "equalPayment"}
                onChange={(e) => setCalcType(e.target.value as any)}
                className="text-blue-600"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">{t("repaymentMethod.equalPayment")}</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="equalPrincipal"
                checked={calcType === "equalPrincipal"}
                onChange={(e) => setCalcType(e.target.value as any)}
                className="text-blue-600"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">{t("repaymentMethod.equalPrincipal")}</span>
            </label>
          </div>
        </div>

        <button
          onClick={calculateLoan}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors"
        >
          {t("calculate")}
        </button>
      </div>

      {result && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg space-y-3">
          <h4 className="font-medium text-gray-900 dark:text-white">{t("result.title")}</h4>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.totalLoan")}</span>
            <span className="font-medium text-gray-900 dark:text-white">¥{(parseFloat(principal) || 0 * 10000).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.totalRepayment")}</span>
            <span className="font-medium text-gray-900 dark:text-white">¥{result.totalAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">{t("result.totalInterest")}</span>
            <span className="font-medium text-red-600 dark:text-red-400">¥{result.totalInterest.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">
              {calcType === "equalPayment" ? t("result.monthlyPayment") : t("result.avgMonthlyPayment")}
            </span>
            <span className="font-medium text-blue-600 dark:text-blue-400">
              ¥{result.monthlyPayment.toFixed(2)}
            </span>
          </div>
          {result.firstMonthPayment && result.lastMonthPayment && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">{t("result.firstMonth")}</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  ¥{result.firstMonthPayment.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">{t("result.lastMonth")}</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  ¥{result.lastMonthPayment.toFixed(2)}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Notepad() {
  const t = useTranslations("utilityTools.notepad");
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    const savedContent = localStorage.getItem("notepad-content");
    if (savedContent) {
      setContent(savedContent);
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem("notepad-content", content);
    setSaved(true);
    alert(t("saveSuccess"));
  };

  const handleClear = () => {
    if (confirm(t("confirmClear"))) {
      setContent("");
      localStorage.removeItem("notepad-content");
      setSaved(true);
    }
  };

  const handleChange = (value: string) => {
    setContent(value);
    setSaved(false);
  };

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t("title")}</h3>
        <div className="flex gap-2">
          <button
            onClick={handleClear}
            className="px-3 py-1.5 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
          >
            {t("clear")}
          </button>
          <button
            onClick={handleSave}
            disabled={saved}
            className="px-3 py-1.5 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            {saved ? t("saved") : t("save")}
          </button>
        </div>
      </div>

      <textarea
        value={content}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={t("placeholder")}
        className="flex-1 w-full p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none min-h-[400px] font-mono text-sm"
      />

      <div className="text-xs text-gray-500 dark:text-gray-400">
        {saved ? t("savedStatus") : t("unsavedStatus")}
      </div>
    </div>
  );
}

function ExcelFunctions() {
  const t = useTranslations("utilityTools.excel");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedFunction, setSelectedFunction] = useState<string | null>(null);

  const categories = [
    { id: "all", name: t("category.all"), icon: "📋" },
    { id: "math", name: t("category.math"), icon: "🔢" },
    { id: "text", name: t("category.text"), icon: "📝" },
    { id: "date", name: t("category.date"), icon: "📅" },
    { id: "lookup", name: t("category.lookup"), icon: "🔍" },
    { id: "logical", name: t("category.logical"), icon: "🧠" },
    { id: "statistical", name: t("category.statistical"), icon: "📊" },
  ];

  const excelFunctions: Record<string, any[]> = {
    math: [
      {
        name: "SUM",
        category: t("category.math"),
        description: t("functions.sum.description"),
        syntax: "SUM(number1, [number2], ...)",
        example: "=SUM(A1:A10)",
        explanation: t("functions.sum.explanation"),
      },
      {
        name: "AVERAGE",
        category: t("category.math"),
        description: t("functions.average.description"),
        syntax: "AVERAGE(number1, [number2], ...)",
        example: "=AVERAGE(B2:B20)",
        explanation: t("functions.average.explanation"),
      },
      {
        name: "ROUND",
        category: t("category.math"),
        description: t("functions.round.description"),
        syntax: "ROUND(number, num_digits)",
        example: t("functions.round.example"),
        explanation: t("functions.round.explanation"),
      },
      {
        name: "MOD",
        category: t("category.math"),
        description: t("functions.mod.description"),
        syntax: "MOD(number, divisor)",
        example: t("functions.mod.example"),
        explanation: t("functions.mod.explanation"),
      },
    ],
    text: [
      {
        name: "CONCATENATE / CONCAT",
        category: t("category.text"),
        description: t("functions.concat.description"),
        syntax: "CONCATENATE(text1, [text2], ...)",
        example: t("functions.concat.example"),
        explanation: t("functions.concat.explanation"),
      },
      {
        name: "LEFT",
        category: t("category.text"),
        description: t("functions.left.description"),
        syntax: "LEFT(text, [num_chars])",
        example: t("functions.left.example"),
        explanation: t("functions.left.explanation"),
      },
      {
        name: "RIGHT",
        category: t("category.text"),
        description: t("functions.right.description"),
        syntax: "RIGHT(text, [num_chars])",
        example: t("functions.right.example"),
        explanation: t("functions.right.explanation"),
      },
      {
        name: "LEN",
        category: t("category.text"),
        description: t("functions.len.description"),
        syntax: "LEN(text)",
        example: t("functions.len.example"),
        explanation: t("functions.len.explanation"),
      },
      {
        name: "FIND",
        category: t("category.text"),
        description: t("functions.find.description"),
        syntax: "FIND(find_text, within_text, [start_num])",
        example: t("functions.find.example"),
        explanation: t("functions.find.explanation"),
      },
    ],
    date: [
      {
        name: "TODAY",
        category: t("category.date"),
        description: t("functions.today.description"),
        syntax: "TODAY()",
        example: t("functions.today.example"),
        explanation: t("functions.today.explanation"),
      },
      {
        name: "NOW",
        category: t("category.date"),
        description: t("functions.now.description"),
        syntax: "NOW()",
        example: t("functions.now.example"),
        explanation: t("functions.now.explanation"),
      },
      {
        name: "DATEDIF",
        category: t("category.date"),
        description: t("functions.datedif.description"),
        syntax: "DATEDIF(start_date, end_date, unit)",
        example: t("functions.datedif.example"),
        explanation: t("functions.datedif.explanation"),
      },
      {
        name: "EOMONTH",
        category: t("category.date"),
        description: t("functions.eomonth.description"),
        syntax: "EOMONTH(start_date, months)",
        example: t("functions.eomonth.example"),
        explanation: t("functions.eomonth.explanation"),
      },
    ],
    lookup: [
      {
        name: "VLOOKUP",
        category: t("category.lookup"),
        description: t("functions.vlookup.description"),
        syntax: "VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])",
        example: "=VLOOKUP(A2, $D$2:$F$100, 3, FALSE)",
        explanation: t("functions.vlookup.explanation"),
      },
      {
        name: "HLOOKUP",
        category: t("category.lookup"),
        description: t("functions.hlookup.description"),
        syntax: "HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])",
        explanation: t("functions.hlookup.explanation"),
      },
      {
        name: "INDEX",
        category: t("category.lookup"),
        description: t("functions.index.description"),
        syntax: "INDEX(array, row_num, [column_num])",
        example: t("functions.index.example"),
        explanation: t("functions.index.explanation"),
      },
      {
        name: "MATCH",
        category: t("category.lookup"),
        description: t("functions.match.description"),
        syntax: "MATCH(lookup_value, lookup_array, [match_type])",
        example: t("functions.match.example"),
        explanation: t("functions.match.explanation"),
      },
    ],
    logical: [
      {
        name: "IF",
        category: t("category.logical"),
        description: t("functions.if.description"),
        syntax: "IF(logical_test, value_if_true, [value_if_false])",
        example: t("functions.if.example"),
        explanation: t("functions.if.explanation"),
      },
      {
        name: "AND",
        category: t("category.logical"),
        description: t("functions.and.description"),
        syntax: "AND(logical1, [logical2], ...)",
        example: t("functions.and.example"),
        explanation: t("functions.and.explanation"),
      },
      {
        name: "OR",
        category: t("category.logical"),
        description: t("functions.or.description"),
        syntax: "OR(logical1, [logical2], ...)",
        example: t("functions.or.example"),
        explanation: t("functions.or.explanation"),
      },
      {
        name: "IFERROR",
        category: t("category.logical"),
        description: t("functions.iferror.description"),
        syntax: "IFERROR(value, value_if_error)",
        example: t("functions.iferror.example"),
        explanation: t("functions.iferror.explanation"),
      },
    ],
    statistical: [
      {
        name: "COUNT",
        category: t("category.statistical"),
        description: t("functions.count.description"),
        syntax: "COUNT(value1, [value2], ...)",
        example: t("functions.count.example"),
        explanation: t("functions.count.explanation"),
      },
      {
        name: "COUNTA",
        category: t("category.statistical"),
        description: t("functions.counta.description"),
        syntax: "COUNTA(value1, [value2], ...)",
        explanation: t("functions.counta.explanation"),
      },
      {
        name: "COUNTIF",
        category: t("category.statistical"),
        description: t("functions.countif.description"),
        syntax: "COUNTIF(range, criteria)",
        example: t("functions.countif.example"),
        explanation: t("functions.countif.explanation"),
      },
      {
        name: "SUMIF",
        category: t("category.statistical"),
        description: t("functions.sumif.description"),
        syntax: "SUMIF(range, criteria, [sum_range])",
        example: t("functions.sumif.example"),
        explanation: t("functions.sumif.explanation"),
      },
      {
        name: "MAX",
        category: t("category.statistical"),
        description: t("functions.max.description"),
        syntax: "MAX(number1, [number2], ...)",
        example: t("functions.max.example"),
        explanation: t("functions.max.explanation"),
      },
      {
        name: "MIN",
        category: t("category.statistical"),
        description: t("functions.min.description"),
        syntax: "MIN(number1, [number2], ...)",
        example: t("functions.min.example"),
        explanation: t("functions.min.explanation"),
      },
    ],
  };

  const allFunctions = Object.values(excelFunctions).flat();

  const filteredFunctions = allFunctions.filter((func) => {
    const matchesCategory = selectedCategory === "all" || func.category.includes(categories.find(c => c.id === selectedCategory)?.name || "");
    const matchesSearch = func.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         func.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t("title")}</h3>

      <div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              selectedCategory === cat.id
                ? "bg-blue-500 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {!selectedFunction ? (
        <div className="space-y-3">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t("foundCount", { count: filteredFunctions.length })}
          </p>
          <div className="grid gap-3">
            {filteredFunctions.map((func, index) => (
              <div
                key={index}
                onClick={() => setSelectedFunction(func.name)}
                className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-gray-900 dark:text-white">{func.name}</h4>
                      <span className="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded">
                        {func.category}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{func.description}</p>
                  </div>
                  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedFunction(null)}
            className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>{t("backToList")}</span>
          </button>

          {allFunctions
            .filter((f) => f.name === selectedFunction)
            .map((func, index) => (
              <div key={index} className="space-y-4">
                <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-2xl font-bold text-gray-900 dark:text-white">{func.name}</h4>
                    <span className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded">
                      {func.category}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400">{func.description}</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 dark:text-white mb-2">{t("syntax")}</h5>
                  <code className="text-sm text-blue-600 dark:text-blue-400 font-mono">
                    {func.syntax}
                  </code>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 dark:text-white mb-2">{t("example")}</h5>
                  <code className="text-sm text-green-700 dark:text-green-400 font-mono">
                    {func.example}
                  </code>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 dark:text-white mb-2">{t("detail")}</h5>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {func.explanation}
                  </p>
                </div>

                <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <svg className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    {t("tip")}
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
