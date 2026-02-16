"use client";
import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  MdEdit,
  MdDelete,
  MdVisibility,
  MdFileDownload,
  MdArrowDropDown,
  MdSearch,
  MdArrowDownward,
  MdArrowUpward,
  MdPause,
  MdPlayArrow,
} from "react-icons/md";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import Pagination from "../ui/pagination";
import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { Button } from "../ui/button";

export type Column<T = void> =
  | { title: string; key: string }
  | { title: string; key: string; render: (data: T) => React.ReactNode };

interface ResizableTableProps<T> {
  columns: Column<T>[];
  data: T[];
  headerColor?: string;
  isEdit?: boolean;
  isDelete?: boolean;
  isView?: boolean;
  isDownload?: boolean;
  isPaginated?: boolean;
  isSearchable?: boolean;
  isSelectable?: boolean;
  isCount?: boolean;
  isLoading?: boolean;
  isFile?: boolean;
  SearchTerm?: string;
  setSearchTerm: (term: string) => void;
  actionButton?: React.ReactNode | React.ReactNode[];
  onEdit?: (item: T) => void;
  onDownloadAll?: (item: T[]) => void;
  onDelete?: (item: T) => void;
  onView?: (item: T) => void;
  onDownload?: (item: T) => void;
  onRefresh?: () => void;
  onSelect?: (selectedItems: T[]) => void;
  itemCount?: (count: number) => void;
  isPause?: boolean;
  isPlay?: boolean;
  onPause?: (item: T) => void;
  onPlay?: (item: T) => void;
  height?: number;
  isSearchDelete?: boolean;
  isSearchDownload?: boolean;
  emptyStateMessage?: string; // Message to display when no data is available

  // Pagination hooks for server-side control
  onLimitChange?: (newLimit: number) => void;
  onPageChangeP?: (newPage: number) => void;
  totalPages?: number; // server-provided total pages
  pageNo?: number; // controlled current page from parent

  // UI toggles
  showToolbar?: boolean;
  showColumnPicker?: boolean;
}

const DropdownMenu: React.FC<{
  columns: Column<Record<string, string | number>>[];
  onToggle: (key: string) => void;
  visibleColumns: Column<Record<string, string | number>>[];
}> = ({ columns, onToggle, visibleColumns }) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex w-56 items-center justify-between rounded border bg-card p-2 text-card-foreground">
          <span>Columns</span>
          <div className="ml-auto flex items-center space-x-2">
            |
            <span className="ml-2 mt-1 text-sm text-primary">
              {columns.length === visibleColumns.length
                ? "All"
                : visibleColumns.length}
            </span>
            <MdArrowDropDown className="ml-2" />
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56">
        {columns.map((column) => (
          <div key={column.key} className="flex items-center px-4 py-2">
            <Checkbox
              checked={visibleColumns.some((col) => col.key === column.key)}
              onCheckedChange={() => onToggle(column.key)}
            />
            <span className="ml-2">{column.title}</span>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
};

const ResizableTable: React.FC<
  ResizableTableProps<Record<string, string | number>>
> = ({
  columns,
  data,
  headerColor = "#ccc",
  isEdit = false,
  isDelete = false,
  isView = false,
  isPaginated = true,
  isDownload = false,
  isSearchable = false,
  isSelectable = false,
  isCount = false,
  isLoading = false,
  actionButton,
  onEdit,
  onDelete,
  onView,
  onDownload,
  SearchTerm = "",
  setSearchTerm,
  onSelect,
  onDownloadAll,
  onRefresh,
  itemCount,
  isPause = false,
  isPlay = false,
  onPause,
  onPlay,
  isSearchDownload,
  height,
  emptyStateMessage = "No data found",
  // pagination hooks:
  onLimitChange,
  onPageChangeP,
  totalPages,
  pageNo,
  // UI
  showToolbar = true,
  showColumnPicker = true,
}) => {
  const [selectedItems, setSelectedItems] = useState<
    Record<string, string | number>[]
  >([]);
  const [isMounted, setIsMounted] = useState(false);
  // Memoize columns to prevent unnecessary re-renders
  const memoizedColumns = useMemo(() => columns, [columns.map(c => c.key).join(',')]);
  const [visibleColumns, setVisibleColumns] =
    useState<Column<Record<string, string | number>>[]>(() => memoizedColumns);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [columnWidths, setColumnWidths] = useState<{ [key: string]: number }>(
    {},
  );
  const tableRef = useRef<HTMLTableElement>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(pageNo ?? 1);
  const [containerHeight, setContainerHeight] = useState<number>(0);

  // sync controlled pageNo -> internal currentPage
  useEffect(() => {
    if (typeof pageNo === "number" && pageNo !== currentPage) {
      setCurrentPage(pageNo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNo]);

  useEffect(() => {
    setIsMounted(true);
    const initialWidths: { [key: string]: number } = {};
    memoizedColumns.forEach((col) => {
      initialWidths[col.key] = 150;
    });
    setColumnWidths(initialWidths);
    // Always sync visibleColumns to match all columns
    setVisibleColumns([...memoizedColumns]);
  }, [memoizedColumns]);

  useEffect(() => {
    const calculateHeight = () => {
      if (!height) {
        const vh = window.innerHeight;
        const otherElementsHeight = 200;
        setContainerHeight(vh - otherElementsHeight);
      } else {
        setContainerHeight(height);
      }
    };

    calculateHeight();
    window.addEventListener("resize", calculateHeight);

    return () => window.removeEventListener("resize", calculateHeight);
  }, [height]);

  const handleColumnToggle = (key: string) => {
    const newVisibleColumns = visibleColumns.some((col) => col.key === key)
      ? visibleColumns.filter((col) => col.key !== key)
      : [...visibleColumns, memoizedColumns.find((col) => col.key === key)!];
    setVisibleColumns(newVisibleColumns);
  };

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === "asc"
    ) {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const sortedData = React.useMemo(() => {
    const sortableData = [...(Array.isArray(data) ? data : [])];
    if (sortConfig !== null) {
      sortableData.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableData;
  }, [data, sortConfig]);

  const filteredData = React.useMemo(() => {
    // Filter only within visible columns (client-side filter)
    if (!SearchTerm) return sortedData;
    const lower = SearchTerm.toLowerCase();
    return sortedData.filter((item) =>
      visibleColumns.some((column) =>
        String(item[column.key]).toLowerCase().includes(lower),
      ),
    );
  }, [sortedData, SearchTerm, visibleColumns]);

  // paginatedData: support both client-side and server-side (when totalPages is provided)
  const paginatedData = React.useMemo(() => {
    // SERVER-SIDE: if totalPages is provided, we assume `data` already contains the current page rows
    if (typeof totalPages === "number") {
      // apply search on the current page rows (optional; keeps SearchTerm functional for visible rows)
      const pageRows = Array.isArray(data) ? data : [];
      if (!SearchTerm) return pageRows;
      const lower = SearchTerm.toLowerCase();
      return pageRows.filter((item) =>
        visibleColumns.some((column) =>
          String(item[column.key]).toLowerCase().includes(lower),
        ),
      );
    }

    // CLIENT-SIDE pagination (slice from filteredData)
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [data, filteredData, currentPage, itemsPerPage, totalPages, SearchTerm, visibleColumns]);

  const handleCheckboxChange = (item: Record<string, string | number>) => {
    if (selectedItems.includes(item)) {
      const items = selectedItems.filter((i) => i !== item);
      setSelectedItems(items);
      if (onSelect) onSelect(items);
    } else {
      const items = [...selectedItems, item];
      setSelectedItems(items);
      if (onSelect) onSelect(items);
    }
  };

  // Column Resize Handlers
  const handleMouseDown = (e: React.MouseEvent, key: string) => {
    const startX = e.clientX;
    const startWidth = columnWidths[key];

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(50, startWidth + moveEvent.clientX - startX);
      setColumnWidths((prevWidths) => ({
        ...prevWidths,
        [key]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  useEffect(() => {
    if (typeof itemCount === "function") itemCount(selectedItems.length);
  }, [selectedItems.length, itemCount]);

  // handlePageChange uses server totalPages (if available) for validation
  const handlePageChange = (newPage: number) => {
    const serverTotal = typeof totalPages === "number" ? Math.max(1, totalPages) : null;
    const localTotalPages = serverTotal ?? Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
    const validPage = Math.max(1, Math.min(newPage, localTotalPages));

    setCurrentPage(validPage);

    if (typeof onPageChangeP === "function") {
      onPageChangeP(validPage);
    }
  };

  // when itemsPerPage changes, call onLimitChange and reset page to 1 (and notify parent)
  const handleLimitChange = (newLimit: number) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);

    if (typeof onLimitChange === "function") {
      onLimitChange(newLimit);
    }

    if (typeof onPageChangeP === "function") {
      onPageChangeP(1);
    }
  };

  if (!isMounted) return null;

  // compute total pages shown in the UI (server-provided preferred)
  const totalPagesLocal =
    typeof totalPages === "number"
      ? Math.max(1, totalPages)
      : Math.max(1, Math.ceil(filteredData.length / itemsPerPage));

  return (
    <div className="w-full bg-white">
      {/* Toolbar */}
      {showToolbar && (
        <div className="flex flex-wrap w-full items-center text-body space-x-2 rounded-lg border bg-card p-1.5">
          {isSearchable && (
            <div className="flex flex-grow items-center space-x-2 sm:w-full md:w-1/2 lg:w-1/2 p-2">
              <MdSearch className="text-xl text-card-foreground transition-colors duration-200 hover:text-primary" />
              <input
                type="text"
                placeholder="Search"
                value={SearchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-card text-card-foreground outline-none "
              />
            </div>
          )}
          <div className="mx-2 h-6 sm:hidden md:block lg:block border-l" />

          {showColumnPicker && (
            <DropdownMenu
              columns={memoizedColumns}
              onToggle={handleColumnToggle}
              visibleColumns={visibleColumns}
            />
          )}

          {actionButton && <div className="mx-2 h-6 sm:hidden md:block lg:block border-l" />}
          {actionButton}
          <div className="mx-2 h-6 sm:hidden md:block lg:block border-l" />
          {isCount && (
            <span
              title="Total Selected Rows"
              onClick={() =>
                typeof onDownloadAll === "function" ? onDownloadAll(data) : null
              }
              className="rounded-lg bg-purple-100 p-2 text-primary"
            >
              <span>{selectedItems.length}</span>
            </span>
          )}
          <div className="mx-2 h-6 sm:hidden md:block lg:block" />
          {isSearchDownload && (
            <MdFileDownload
              title="Table Data Download"
              className="cursor-pointer text-xl text-primary transition-colors duration-200 hover:text-gray-400"
            />
          )}
          <div className="relative"></div>
        </div>
      )}

      {/* Table container */}
      <div
        className="relative bg-white"
        style={{
          height: `${containerHeight}px`,
          overflowY: "auto",
          overflowX: "auto",
          minWidth: "100%",
        }}
      >
        {isLoading && (
          <div 
            className="absolute inset-0 z-[100] flex items-center justify-center bg-white" 
          >
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        <Table ref={tableRef} className="min-w-full border bg-white">
          <TableHeader className="sticky top-0 z-10 bg-white">
            <TableRow className="bg-white">
              {isSelectable && (
                <TableHead
                  className="border-r bg-white"
                  style={{
                    width: "50px",
                    minWidth: "50px",
                    maxWidth: "50px",
                    backgroundColor: isLoading ? "white" : headerColor,
                  }}
                >
                  <Checkbox
                    onCheckedChange={(checked) => {
                      // Select current visible rows when server-side pagination is used (data contains only current page).
                      const allItems = checked ? (typeof totalPages === "number" ? (Array.isArray(data) ? data : []) : filteredData) : [];
                      setSelectedItems(allItems);
                      if (onSelect) {
                        onSelect(allItems);
                      }
                    }}
                  />
                </TableHead>
              )}
              {visibleColumns
                .filter((column) => {
                  // Hide Action and Feedback columns while loading
                  if (isLoading) {
                    return column.key !== "Action" && column.key !== "Feedback";
                  }
                  return true;
                })
                .map((column) => (
                <TableHead
                  key={column.key}
                  className="relative border-r bg-white"
                  style={{
                    backgroundColor: isLoading ? "white" : headerColor,
                    color: "black",
                    width: `${columnWidths[column.key]}px`,
                    whiteSpace: "nowrap",
                  }}
                >
                  <div className="flex items-center justify-center text-center text-subBody font-semibold">
                    <span
                      onClick={() => handleSort(column.key)}
                      className="cursor-pointer text-center"
                      style={{ width: "100%" }}
                    >
                      {column.title}
                      {sortConfig?.key === column.key &&
                        (sortConfig?.direction === "asc" ? (
                          <MdArrowUpward className="inline-block" />
                        ) : sortConfig?.direction === "desc" ? (
                          <MdArrowDownward className="inline-block" />
                        ) : null)}
                    </span>
                    <div
                      onMouseDown={(e) => handleMouseDown(e, column.key)}
                      className="absolute right-0 top-0 h-full w-2 cursor-col-resize hover:bg-gray-400 "
                      style={{ backgroundColor: "transparent" }}
                    />
                  </div>
                </TableHead>
              ))}

              {(isEdit || isDelete || isView || isDownload || isPause || isPlay) && !isLoading && (
                <TableHead
                  className="border-r text-center bg-white"
                  style={{
                    backgroundColor: isLoading ? "white" : headerColor,
                    color: "black",
                    width: `150px`,
                    whiteSpace: "nowrap",
                  }}
                >
                  Action
                </TableHead>
              )}
            </TableRow>
          </TableHeader>

          <TableBody className="bg-white">
            {!isLoading && paginatedData.length === 0 ? (
              <TableRow className="bg-white">
                <TableCell
                  colSpan={
                    visibleColumns.length +
                    (isSelectable ? 1 : 0) +
                    (isEdit || isDelete || isView || isDownload || isPause || isPlay ? 1 : 0)
                  }
                  className="text-center py-12 text-gray-500 bg-white"
                >
                  {emptyStateMessage}
                </TableCell>
              </TableRow>
            ) : paginatedData.length > 0 ? (
              paginatedData.map((item, index) => (
                <TableRow key={index} className="bg-white">
                {isSelectable && (
                  <TableCell
                    className="border-r bg-white"
                    style={{
                      width: "20px",
                      minWidth: "20px",
                      maxWidth: "20px",
                    }}
                  >
                    <Checkbox
                      checked={selectedItems.includes(item)}
                      onCheckedChange={() => handleCheckboxChange(item)}
                    />
                  </TableCell>
                )}
                {visibleColumns
                  .filter((column) => {
                    // Hide Action and Feedback columns while loading
                    if (isLoading) {
                      return column.key !== "Action" && column.key !== "Feedback";
                    }
                    return true;
                  })
                  .map((column) => (
                  <TableCell key={column.key} className="border-r text-center dark:text-white text-subBody bg-white">
                    {"render" in column ? column.render(item) : item[column.key]}
                  </TableCell>
                ))}
                {(isEdit || isDelete || isView || isDownload || isPause || isPlay) && !isLoading && (
                  <TableCell className="border-r dark:text-white bg-white">
                    <div className="flex space-x-2">
                      {isEdit && (
                        <button
                          onClick={() => onEdit?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdEdit size={18} />
                        </button>
                      )}
                      {isDelete && (
                        <button
                          onClick={() => onDelete?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdDelete size={18} />
                        </button>
                      )}
                      {isView && (
                        <button
                          onClick={() => onView?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdVisibility size={18} />
                        </button>
                      )}
                      {isDownload && (
                        <button
                          onClick={() => onDownload?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdFileDownload size={18} />
                        </button>
                      )}
                      {isPause && (
                        <button
                          onClick={() => onPause?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdPause size={18} />
                        </button>
                      )}
                      {isPlay && (
                        <button
                          onClick={() => onPlay?.(item)}
                          className="text-primary hover:text-gray-500"
                        >
                          <MdPlayArrow size={18} />
                        </button>
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
              ))
            ) : null}
          </TableBody>
        </Table>
      </div>

      {/* --- PAGINATION --- */}
      {isPaginated && (
        <div className="mt-1 flex items-center justify-between bg-gray-200 p-2 rounded-lg max-w-full">
          <div className="flex items-center">
            <Select
              value={String(itemsPerPage)}
              onValueChange={(value) => {
                const v = Number(value);
                handleLimitChange(v);
              }}
            >
              <SelectTrigger className="w-[90px] outline-none focus:ring-0 dark:text-white">
                <SelectValue placeholder="Rows" />
              </SelectTrigger>
              <SelectContent className="border-none outline-none focus:ring-0">
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="200">200</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPagesLocal}
            onPageChange={handlePageChange}
            showFirstLast={true}
          />
        </div>
      )}
    </div>
  );
};

export default ResizableTable;
