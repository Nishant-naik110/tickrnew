
"use client";

import * as React from "react";
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDateRange } from "./DateRangeContext";

const PRESETS: { id: string; label: string; dotColor: string }[] = [
  { id: "7", label: "Last 7 days", dotColor: "#4285F4" },
  { id: "l_week", label: "Last week", dotColor: "#8F64F5" },
  { id: "30", label: "Last 30 days", dotColor: "#B86CFF" },
  { id: "l_month", label: "Last month", dotColor: "#F860A3" },
  { id: "90", label: "Last 3 months", dotColor: "#E57373" },
];
 
interface MFDateRangePickerProps {
  className?: string;
  onDateChange?: (range: DateRange | undefined) => void;
  hideButton?: boolean; // If true, only show the calendar content without the button
  hideSelectedRangeText?: boolean; // If true, hide the "Selected Range" header text
}
 
export function MFDateRangePicker({
  className,
  onDateChange,
  hideButton = false,
  hideSelectedRangeText = false,
}: MFDateRangePickerProps) {
  const { setDateRange, minDate, maxDate, isDateDisabled } = useDateRange();
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: subDays(new Date(), 7),
    to: new Date(),
  });
  const [calendarSelection, setCalendarSelection] = React.useState<DateRange | undefined>(undefined);
  const [open, setOpen] = React.useState(false);
  const [calendarKey, setCalendarKey] = React.useState(0);
 
  const [selectedPresetId, setSelectedPresetId] = React.useState<string | null>(null);

  const handleDateSelect = (newDateRange: DateRange | undefined) => {
    if (!newDateRange) {
      setDate(undefined);
      setCalendarSelection(undefined);
      setSelectedPresetId(null);
      return;
    }
    if (date?.from && date?.to && newDateRange?.from && !newDateRange?.to) {
      setCalendarSelection({ from: newDateRange.from, to: undefined });
      setDate({ from: newDateRange.from, to: undefined });
      setSelectedPresetId(null);
      return;
    }
    if (newDateRange?.from && !newDateRange?.to) {
      setCalendarSelection({ from: newDateRange.from, to: undefined });
      setDate({ from: newDateRange.from, to: undefined });
      setSelectedPresetId(null);
    } else if (newDateRange?.from && newDateRange?.to) {
      setCalendarSelection(newDateRange);
      setDate(newDateRange);
      setSelectedPresetId(null);
      setOpen(false);
      setDateRange(
        format(newDateRange.from, "yyyy-MM-dd"),
        format(newDateRange.to, "yyyy-MM-dd")
      );
      onDateChange?.(newDateRange);
    }
  };

  const handlePresetSelect = (value: string) => {
    const now = new Date();
    let newDateRange: DateRange | undefined;

    switch (value) {
      case "today":
        newDateRange = { from: startOfDay(now), to: endOfDay(now) };
        break;
      case "yesterday": {
        const yesterday = subDays(now, 1);
        newDateRange = { from: startOfDay(yesterday), to: endOfDay(yesterday) };
        break;
      }
      case "l_month":
        newDateRange = {
          from: startOfMonth(subMonths(now, 1)),
          to: endOfMonth(subMonths(now, 1)),
        };
        break;
      case "l_week":
        newDateRange = {
          from: startOfWeek(subWeeks(now, 1)),
          to: endOfWeek(subWeeks(now, 1)),
        };
        break;
      case "90":
        newDateRange = {
          from: startOfMonth(subMonths(now, 3)),
          to: endOfMonth(subMonths(now, 1)),
        };
        break;
      case "mtd":
        newDateRange = { from: startOfMonth(now), to: endOfDay(now) };
        break;
      case "ytd":
        newDateRange = { from: startOfYear(now), to: endOfDay(now) };
        break;
      default:
        newDateRange = {
          from: subDays(now, parseInt(value, 10)),
          to: now,
        };
        break;
    }

    setDate(newDateRange);
    setCalendarSelection(newDateRange);
    setSelectedPresetId(value);
    setOpen(false);

    if (newDateRange?.from && newDateRange?.to) {
      setDateRange(
        format(newDateRange.from, "yyyy-MM-dd"),
        format(newDateRange.to, "yyyy-MM-dd")
      );
      onDateChange?.(newDateRange);
    }
  };

  // Split panel: left Presets list, right two-month calendar (compact)
  const calendarContent = (
    <div className="flex border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-lg">
      {/* Left: Presets panel — colored dots, selected = light gray */}
      <div className="w-[160px] min-h-[220px] rounded-lg shrink-0 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 py-4 pl-3 pr-2">
        <p className="text-[10px] font-normal text-gray-500 dark:text-gray-400 mb-3">
          Presets
        </p>
        <ul className="space-y-1">
          {PRESETS.map((preset) => (
            <li key={preset.id}>
              <button
                type="button"
                onClick={() => handlePresetSelect(preset.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 text-left py-2.5 px-2.5 rounded-lg text-xs font-normal text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors",
                  selectedPresetId === preset.id &&
                    "bg-gray-200/90 dark:bg-gray-700/60"
                )}
              >
                <span
                  className="shrink-0 w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: preset.dotColor }}
                  aria-hidden
                />
                {preset.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Right: Two-month calendar — compact padding, selected dates rounded-lg */}
      <div className="flex-1 p-3 overflow-x-auto scrollbar-hide min-w-0">
        <Calendar
          key={calendarKey}
          initialFocus
          mode="range"
          defaultMonth={date?.from}
          selected={calendarSelection ?? date}
          onSelect={handleDateSelect}
          numberOfMonths={2}
          disabled={(d) => isDateDisabled(d)}
          className="rounded-md p-0"
          classNames={{
            months: "flex flex-col sm:flex-row gap-4 sm:gap-6",
            month: "space-y-3",
            caption: "flex justify-center pt-0 relative items-center mb-2",
            caption_label: "text-xs font-semibold text-gray-900 dark:text-gray-100",
            nav: "flex items-center gap-1",
            nav_button: cn(
              "inline-flex items-center justify-center rounded-md h-7 w-7",
              "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400",
              "hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            ),
            nav_button_previous: "absolute left-0",
            nav_button_next: "absolute right-0",
            table: "w-full border-collapse space-y-1",
            head_row: "flex gap-0.5",
            head_cell:
              "text-gray-500 dark:text-gray-400 rounded w-7 text-[10px] font-normal",
            row: "flex w-full mt-1 gap-0.5",
            cell: "h-7 w-7 text-center text-xs p-0 relative [&:has([aria-selected])]:rounded-lg focus-within:relative focus-within:z-20",
            day: "h-7 w-7 p-0 font-normal rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 aria-selected:opacity-100",
            day_range_start: "rounded-lg",
            day_range_end: "rounded-lg",
            day_selected:
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground rounded-lg",
            day_today: "bg-gray-100 dark:bg-gray-800 text-foreground",
            day_outside:
              "text-gray-400 dark:text-gray-500 opacity-50 aria-selected:bg-primary/10 aria-selected:text-primary-foreground aria-selected:opacity-100 rounded-lg",
            day_range_middle:
              "bg-primary text-primary-foreground rounded-lg hover:bg-primary hover:text-primary-foreground aria-selected:bg-primary aria-selected:text-primary-foreground",
            day_disabled: "text-gray-400 dark:text-gray-500 opacity-50",
            day_hidden: "invisible",
          }}
        />
      </div>
    </div>
  );
 
  // If hideButton is true, return calendar content with selected date display
  if (hideButton) {
    return (
      <div
        className={cn(
          "w-auto max-w-[calc(100vw-100px)] md:max-w-[calc(100vw-120px)] overflow-hidden rounded-lg shadow-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950",
          className
        )}
      >
        {!hideSelectedRangeText && (
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 ring-1 ring-primary/20">
                <CalendarIcon className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] text-gray-500 dark:text-gray-400 font-normal uppercase tracking-wider mb-0.5">
                  Selected Range
                </p>
                <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                  {date?.from
                    ? date.to
                      ? `${format(date.from, "MMM dd, yyyy")} - ${format(date.to, "MMM dd, yyyy")}`
                      : format(date.from, "MMM dd, yyyy")
                    : "Pick a date range"}
                </p>
              </div>
            </div>
          </div>
        )}
        {calendarContent}
      </div>
    );
  }

  // Full component with button trigger — smaller container
  return (
    <div className={cn("grid gap-2", className)}>
      <Popover
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (isOpen && date?.from) setCalendarSelection(date);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant="ghost"
            className={cn(
              "w-fit max-w-60 h-8 text-sm justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
            {date?.from
              ? date.to
                ? `${format(date.from, "LLL dd, y")} - ${format(date.to, "LLL dd, y")}`
                : format(date.from, "LLL dd, y")
              : "Pick a date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto min-w-[520px] p-0 rounded-lg shadow-xl border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
          align="start"
        >
          {!hideSelectedRangeText && (
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary/10 ring-1 ring-primary/20">
                  <CalendarIcon className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] text-gray-500 dark:text-gray-400 font-normal uppercase tracking-wider mb-0.5">
                    Selected Range
                  </p>
                  <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {date?.from
                      ? date.to
                        ? `${format(date.from, "MMM dd, yyyy")} - ${format(date.to, "MMM dd, yyyy")}`
                        : format(date.from, "MMM dd, yyyy")
                      : "Pick a date range"}
                  </p>
                </div>
              </div>
            </div>
          )}
          {calendarContent}
        </PopoverContent>
      </Popover>
    </div>
  );
}
 