// "use client";
// import { Button } from "@/components/ui/button";
// import { Checkbox } from "@/components/ui/checkbox";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import EllipsisTooltip from "../EllipsisTooltip";
// import {
//   Popover,
//   PopoverClose,
//   PopoverContent,
//   PopoverTrigger,
// } from "@/components/ui/popover";
// import { Check, Search, CircleX, CircleCheck } from "lucide-react";
// import React, { useEffect, useMemo, useReducer, useState, useRef, useCallback } from "react";
// import MFSpinner from "../MFSpinner";

// // #################### Types ####################
// interface Filter {
//   label: string;
//   checked: boolean;
// }

// interface FilterPillProps {
//   id?: string;
//   title?: string;
//   filters?: Array<Filter>;
//   onSubmit?: (id: string, data: FilterState) => void;
//   onSearch?: (id: string, query: string) => void;
//   loading?: boolean;
//   isSearchable?: boolean;
//   multiSelectDisabled?: boolean;
// }

// export type FilterState = {
//   is_select_all: boolean;
//   selected_count: number;
//   filters: Filter[];
// };

// enum ActionType {
//   TOGGLE = "TOGGLE",
//   SELECT_ALL = "SELECT_ALL",
//   UN_SELECT_ALL = "UN_SELECT_ALL",
//   SET_FILTERS = "SET_FILTERS",
// }

// type Action =
//   | { type: ActionType.TOGGLE; payload: number }
//   | { type: ActionType.SELECT_ALL }
//   | { type: ActionType.UN_SELECT_ALL }
//   | { type: ActionType.SET_FILTERS; payload: Filter[] };

// // #################### Reducer ####################
// function Reducer(state: FilterState, action: Action): FilterState {
//   switch (action.type) {
//     case ActionType.TOGGLE: {
//       const f = state.filters.at(action.payload);
//       let count = state.selected_count;
//       if (!f) return state;
//       if (f.checked) {
//         f.checked = false;
//         count--;
//       } else {
//         f.checked = true;
//         count++;
//       }
//       const filters = [
//         ...state.filters.slice(0, action.payload),
//         f,
//         ...state.filters.slice(action.payload + 1),
//       ];
//       return {
//         ...state,
//         is_select_all: count === filters.length,
//         filters,
//         selected_count: count,
//       };
//     }
//     case ActionType.SELECT_ALL: {
//       return {
//         ...state,
//         is_select_all: true,
//         selected_count: state.filters.length,
//         filters: state.filters.map((v) => ({ label: v.label, checked: true })),
//       };
//     }
//     case ActionType.UN_SELECT_ALL: {
//       return {
//         ...state,
//         is_select_all: false,
//         selected_count: 0,
//         filters: state.filters.map((v) => ({ label: v.label, checked: false })),
//       };
//     }
//     case ActionType.SET_FILTERS: {
//       const newFilters = action.payload;
//       const selectedCount = newFilters.filter((v) => v.checked).length;
//       return {
//         ...state,
//         filters: newFilters,
//         selected_count: selectedCount,
//         is_select_all: newFilters.length === selectedCount,
//       };
//     }
//     default:
//       return state;
//   }
// }


// function toggle(index: number): { type: ActionType.TOGGLE; payload: number } {
//   return { type: ActionType.TOGGLE, payload: index };
// }

// function selectAll(): { type: ActionType.SELECT_ALL } {
//   return { type: ActionType.SELECT_ALL };
// }

// function unSelectAll(): { type: ActionType.UN_SELECT_ALL } {
//   return { type: ActionType.UN_SELECT_ALL };
// }

// function setFilters(filters: Filter[]): { type: ActionType.SET_FILTERS; payload: Filter[] } {
//   return { type: ActionType.SET_FILTERS, payload: filters };
// }


// function useFilterReducer(filters: Filter[]) {
//   const F = useMemo(() => filters, [filters]);
//   const count = F.filter((v) => v.checked).length;
//   const init: FilterState = {
//     filters: F,
//     selected_count: count,
//     is_select_all: F.length === count,
//   };
//   return useReducer(Reducer, init);
// }

// // #################### Component ####################
// export function FilterPill({ id, title, filters, onSubmit, onSearch = () => { }, loading, isSearchable = false, multiSelectDisabled = false, }: FilterPillProps) {
//   const [state, Dispatch] = useFilterReducer(filters ?? []);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [visibleItems, setVisibleItems] = useState(500);
//   const [isLoadingMore, setIsLoadingMore] = useState(false);
//   const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
//   const scrollContainerRef = useRef<HTMLDivElement>(null);
//   const [isOpen, setIsOpen] = useState(false);


//   // Reset search when popover closes
//   useEffect(() => {
//     if (!isOpen) {
//       setSearchQuery("");
//       Dispatch(setFilters(filters));
//     }
//   }, [isOpen, filters, Dispatch]);
//   // Group filters by first letter
//   const groupedFilters = useMemo(() => {
//     const groups: { [key: string]: Filter[] } = {};
//     state.filters.forEach(filter => {
//       const firstLetter = filter?.label?.charAt(0).toUpperCase();
//       if (!groups[firstLetter]) {
//         groups[firstLetter] = [];
//       }
//       groups[firstLetter].push(filter);
//     });
//     return groups;
//   }, [state.filters]);

//   // Alphabet index
//   const alphabet = useMemo(() => {
//     return Object.keys(groupedFilters).sort();
//   }, [groupedFilters]);

//   // Calculate total number of items
//   const totalItems = useMemo(() => {
//     return Object.values(groupedFilters).reduce((sum, items) => sum + items.length, 0);
//   }, [groupedFilters]);

//   // Check if there are more items to load
//   const hasMoreItems = useMemo(() => {
//     return visibleItems < totalItems;
//   }, [visibleItems, totalItems]);

//   // Handle scroll to detect when user reaches bottom
//   const handleScroll = useCallback(() => {
//     if (scrollContainerRef.current && !isLoadingMore && hasMoreItems) {
//       const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
//       // If scrolled to bottom (with a small threshold)
//       if (scrollHeight - scrollTop - clientHeight < 50) {
//         setIsLoadingMore(true);
//         // Simulate loading delay
//         setTimeout(() => {
//           setVisibleItems(prev => prev + 500);
//           setIsLoadingMore(false);
//         }, 500);
//       }
//     }
//   }, [isLoadingMore, hasMoreItems]);

//   // Handle letter selection
//   const handleLetterClick = (letter: string) => {
//     setSelectedLetter(letter);
//     const element = document.getElementById(`letter-${letter}`);
//     if (element) {
//       element.scrollIntoView({ behavior: 'smooth' });
//     }
//   };

//   useEffect(() => {
//     Dispatch(setFilters(filters));
//   }, [filters, Dispatch]);

//   const handleSubmit = () => {
//     onSubmit(id, state);
//   };

//   const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault();
//     if (isSearchable) {
//       const filteredFilters = searchQuery
//         ? state.filters.filter((filter) => filter.label?.toLowerCase().includes(searchQuery.toLowerCase()))
//         : filters;
//       Dispatch(setFilters(filteredFilters));
//       onSearch(id, searchQuery);
//     }
//   };

//   useEffect(() => {
//     if (searchQuery === "") {
//       Dispatch(setFilters(filters));
//     }
//   }, [searchQuery, filters]);

//   return (
//     <Popover open={isOpen} onOpenChange={setIsOpen}>
//       <PopoverTrigger>
//         <div className="flex items-center gap-1 h-7 p-2 rounded-3xl border bg-card px-2 text-body text-card-foreground shadow-sm hover:opacity-75">
//           <span>{title}</span>|{" "}
//           <span className="text-body text-orange-500">{state.is_select_all ? "All" : state.selected_count}</span>
//         </div>
//       </PopoverTrigger>
//       <PopoverContent className="z-[200] w-[300px] max-h-[70vh] overflow-y-hidden">
//         <span className="flex items-center">
//           <Checkbox
//             title="Select All"
//             onClick={() => {
//               if (state.is_select_all) Dispatch(unSelectAll());
//               else Dispatch(selectAll());
//             }}
//             checked={state.is_select_all}
//           />
//           <p className="ml-2 font-thin text-body">{title}</p>
//           <p className="ml-auto text-xs text-destructive text-smallFont">{state.selected_count}</p>
//         </span>

//         {isSearchable && (
//           <form className="flex mt-2" onSubmit={handleSearch}>
//             {/* <Input
//               className="rounded-br-none rounded-tr-none text-smallFont" 
//             //  sx="sm"
//               type="text"
//               name="search"
//               placeholder="Search..."
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)} */}
//             {/* /> */}
//             <Input
//               className="rounded-br-none rounded-tr-none text-smallFont"
//               type="text"
//               name="search"
//               placeholder="Search..."
//               value={searchQuery}
//               onChange={(e) => {
//                 const value = e.target.value;
//                 setSearchQuery(value);

//                 // Live filter as you type
//                 const filteredFilters = value
//                   ? filters.filter(f =>
//                     f.label.toLowerCase().includes(value.toLowerCase())
//                   )
//                   : filters;

//                 Dispatch(setFilters(filteredFilters));

//                 // Call onSearch to notify parent
//                 onSearch(id, value);
//               }}
//             />

//             <Button variant="default" size="icon-xs" className=" w-10 h-10 rounded-bl-none rounded-tl-none" type="submit">
//               <Search size={15} />
//             </Button>
//           </form>
//         )}

//         <hr className="my-2" />

//         {!loading && (
//           <div className="relative flex max-h-[200px]">
//             <div
//               ref={scrollContainerRef}
//               className="flex-1 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
//               onScroll={handleScroll}
//             >
//               {alphabet.map(letter => {
//                 // Calculate how many items to show for this letter
//                 const letterItems = groupedFilters[letter] || [];
//                 const totalItemsBeforeThisLetter = alphabet
//                   .slice(0, alphabet.indexOf(letter))
//                   .reduce((sum, l) => sum + (groupedFilters[l]?.length || 0), 0);

//                 const itemsToShow = Math.max(
//                   0,
//                   Math.min(
//                     letterItems.length,
//                     visibleItems - totalItemsBeforeThisLetter
//                   )
//                 );

//                 if (itemsToShow <= 0) return null;

//                 return (

//                   <div key={letter} id={`letter-${letter}`}>

//                     <div className="sticky top-0 bg-background py-1  font-semibold">
//                       {letter}
//                     </div>

//                     {letterItems.slice(0, itemsToShow).map((filter, index) => {
//                       // find filter index in the full state.filters array (needed for reducer toggles)
//                       const filterIndex = state.filters.findIndex(f => f.label === filter.label);
//                       const isChecked = !!state.filters[filterIndex]?.checked;

//                       const handleItemClick = () => {
//                         if (multiSelectDisabled) {
//                           // single-select behavior: mark this one checked, others unchecked
//                           const newFilters = state.filters.map((f, i) => ({
//                             label: f.label,
//                             checked: i === filterIndex,
//                           }));
//                           Dispatch(setFilters(newFilters));
//                         } else {
//                           // normal toggle using reducer action
//                           if (filterIndex !== -1) Dispatch(toggle(filterIndex));
//                         }
//                       };

//                       return (
//                         <span key={`${letter}-${index}`} className="flex items-center py-1">
//                           {!multiSelectDisabled ? (
//                             <Checkbox
//                               id={filter.label + index}
//                               checked={isChecked}
//                               onClick={() => {
//                                 if (filterIndex !== -1) Dispatch(toggle(filterIndex));
//                               }}
//                             />
//                           ) : (
//                             // show a simple clickable marker instead of checkbox
//                             <button
//                               type="button"
//                               onClick={handleItemClick}
//                               className={`w-4 h-4 rounded-full border mr-2 flex items-center justify-center ${isChecked ? "bg-primary text-primary-foreground" : "bg-transparent"
//                                 }`}
//                               aria-pressed={isChecked}
//                             >
//                               {isChecked ? <Check size={12} /> : null}
//                             </button>
//                           )}

//                           <EllipsisTooltip content={filter.label} className="ml-2 text-smallFont max-w-[180px]">
//                             <Label
//                               htmlFor={filter.label + index}
//                               className="truncate block w-full cursor-pointer"
//                               onClick={(e) => {
//                                 e.preventDefault();
//                                 handleItemClick();
//                               }}
//                             >
//                               {filter.label}
//                             </Label>
//                           </EllipsisTooltip>
//                         </span>
//                       );
//                     })}


//                   </div>

//                 );
//               })}

//               {isLoadingMore && hasMoreItems && (
//                 <div className="flex justify-center py-4">
//                   <MFSpinner />
//                 </div>
//               )}
//             </div>

//             <div className="w-8 flex flex-col items-center py-2 border-l overflow-y-auto scrollbar">
//               {alphabet.map(letter => (
//                 <button
//                   key={letter}
//                   className={`text-xs px-1 py-0.5 rounded ${selectedLetter === letter ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
//                     }`}
//                   onClick={() => handleLetterClick(letter)}
//                 >
//                   {letter}
//                 </button>
//               ))}
//             </div>
//           </div>
//         )}

//         {loading && (
//           <div className="grid h-32 place-items-center">
//             <MFSpinner />
//           </div>
//         )}

//         <hr className="my-2" />

//         <div className="flex justify-between">
//           <Button title="Clear" size="icon-xs" className="w-7 h-7" onClick={() => Dispatch(unSelectAll())}>
//             {/* Clear All */}
//             <CircleX size={30} />
//           </Button>
//           <PopoverClose>
//             <Button className="w-7 h-7" size="icon-xs" title="Apply" onClick={() => handleSubmit()}>
//               {/* <Check size={18} /> */}
//               <CircleCheck size={30} />
//             </Button>
//           </PopoverClose>
//         </div>
//       </PopoverContent>
//     </Popover>
//   );
// }






 
"use client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import EllipsisTooltip from "../EllipsisTooltip";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, Search, X} from "lucide-react";
import React, { useEffect, useMemo, useReducer, useState, useRef, useCallback } from "react";
import MFSpinner from "../MFSpinner";
 
// #################### Types ####################
interface Filter {
  label: string;
  checked: boolean;
}
 
interface FilterPillProps {
  id: string;
  title: string;
  filters: Array<Filter>;
  onSubmit: (id: string, data: FilterState) => void;
  onSearch?: (id: string, query: string) => void;
  loading: boolean;
  isSearchable?: boolean;
}
 
export type FilterState = {
  is_select_all: boolean;
  selected_count: number;
  filters: Filter[];
};
 
enum ActionType {
  TOGGLE = "TOGGLE",
  SELECT_ALL = "SELECT_ALL",
  UN_SELECT_ALL = "UN_SELECT_ALL",
  SET_FILTERS = "SET_FILTERS",
}
 
type Action =
  | { type: ActionType.TOGGLE; payload: number }
  | { type: ActionType.SELECT_ALL }
  | { type: ActionType.UN_SELECT_ALL }
  | { type: ActionType.SET_FILTERS; payload: Filter[] };
 
// #################### Reducer ####################
function Reducer(state: FilterState, action: Action): FilterState {
  switch (action.type) {
    case ActionType.TOGGLE: {
      const f = state.filters.at(action.payload);
      let count = state.selected_count;
      if (!f) return state;
      if (f.checked) {
        f.checked = false;
        count--;
      } else {
        f.checked = true;
        count++;
      }
      const filters = [
        ...state.filters.slice(0, action.payload),
        f,
        ...state.filters.slice(action.payload + 1),
      ];
      return {
        ...state,
        is_select_all: count === filters.length,
        filters,
        selected_count: count,
      };
    }
    case ActionType.SELECT_ALL: {
      return {
        ...state,
        is_select_all: true,
        selected_count: state.filters.length,
        filters: state.filters.map((v) => ({ label: v.label, checked: true })),
      };
    }
    case ActionType.UN_SELECT_ALL: {
      return {
        ...state,
        is_select_all: false,
        selected_count: 0,
        filters: state.filters.map((v) => ({ label: v.label, checked: false })),
      };
    }
    case ActionType.SET_FILTERS: {
      const newFilters = action.payload;
      const selectedCount = newFilters.filter((v) => v.checked).length;
      return {
        ...state,
        filters: newFilters,
        selected_count: selectedCount,
        is_select_all: newFilters.length === selectedCount,
      };
    }
    default:
      return state;
  }
}
 
// #################### Actions ####################
function toggle(index: number): { type: ActionType.TOGGLE; payload: number } {
  return { type: ActionType.TOGGLE, payload: index };
}
 
function selectAll(): { type: ActionType.SELECT_ALL } {
  return { type: ActionType.SELECT_ALL };
}
 
function unSelectAll(): { type: ActionType.UN_SELECT_ALL } {
  return { type: ActionType.UN_SELECT_ALL };
}
 
function setFilters(filters: Filter[]): { type: ActionType.SET_FILTERS; payload: Filter[] } {
  return { type: ActionType.SET_FILTERS, payload: filters };
}
 
// #################### Custom Hook ####################
function useFilterReducer(filters: Filter[]) {
  const F = useMemo(() => filters, [filters]);
  const count = F.filter((v) => v.checked).length;
  const init: FilterState = {
    filters: F,
    selected_count: count,
    is_select_all: F.length === count,
  };
  return useReducer(Reducer, init);
}
 
// #################### Component ####################
export function FilterPill({ id, title, filters, onSubmit, onSearch = () => {}, loading, isSearchable = false }: FilterPillProps) {
  const [state, Dispatch] = useFilterReducer(filters ?? []);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleItems, setVisibleItems] = useState(500);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
 
  // Store original filters reference
  const originalFilters = useRef<Filter[]>(filters);
 
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
 
    if (!open) {
      // Reset search when popover closes
      setSearchQuery("");
      
      // Reset to original filters
      const resetFilters = originalFilters.current.map(f => ({ ...f }));
      Dispatch(setFilters(resetFilters));
    }
  };
 
  useEffect(() => {
    if (isOpen) {
      // Update original filters reference when popover opens with new props
      originalFilters.current = filters;
      
      // Reset to the current filters
      const resetFilters = filters.map(f => ({ ...f }));
      Dispatch(setFilters(resetFilters));
      setSearchQuery("");
    }
  }, [isOpen, filters]);
 
  // Get filtered list for display only (doesn't modify state)
  const displayFilters = useMemo(() => {
    if (!searchQuery.trim()) {
      return state.filters;
    }
    
    const query = searchQuery.toLowerCase();
    return state.filters.filter(filter =>
      filter.label.toLowerCase().includes(query)
    );
  }, [state.filters, searchQuery]);
 
  // Group DISPLAY filters by first letter (not original state)
  const groupedFilters = useMemo(() => {
    const groups: { [key: string]: Filter[] } = {};
    displayFilters.forEach(filter => {
      const labelStr = String(filter?.label ?? "");
      const firstLetter = labelStr.charAt(0).toUpperCase() || "#";
      if (!groups[firstLetter]) {
        groups[firstLetter] = [];
      }
      groups[firstLetter].push(filter);
    });
    return groups;
  }, [displayFilters]); // Use displayFilters instead of state.filters
 
  // Alphabet index based on displayed filters
  const alphabet = useMemo(() => {
    return Object.keys(groupedFilters).sort();
  }, [groupedFilters]);
 
  // Calculate total number of items to display
  const totalItems = useMemo(() => {
    return Object.values(groupedFilters).reduce((sum, items) => sum + items.length, 0);
  }, [groupedFilters]);
 
  // Check if there are more items to load
  const hasMoreItems = useMemo(() => {
    return visibleItems < totalItems;
  }, [visibleItems, totalItems]);
 
  // Handle scroll to detect when user reaches bottom
  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current && !isLoadingMore && hasMoreItems) {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      // If scrolled to bottom (with a small threshold)
      if (scrollHeight - scrollTop - clientHeight < 50) {
        setIsLoadingMore(true);
        // Simulate loading delay
        setTimeout(() => {
          setVisibleItems(prev => prev + 500);
          setIsLoadingMore(false);
        }, 500);
      }
    }
  }, [isLoadingMore, hasMoreItems]);
 
  // Handle letter selection
  const handleLetterClick = (letter: string) => {
    setSelectedLetter(letter);
    const element = document.getElementById(`letter-${letter}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };
 
  useEffect(() => {
    // Always sync with original filters when they change
    originalFilters.current = filters;
    Dispatch(setFilters(filters.map(f => ({ ...f }))));
  }, [filters, Dispatch]);
 
  const handleSubmit = () => {
    onSubmit(id, state);
  };
 
  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSearchable) {
      onSearch(id, searchQuery); // Notify parent (if needed)
      // No need to dispatch - we're using displayFilters for rendering
    }
  };
 
  // Find the index in the original state for toggling
  const findFilterIndex = (filterLabel: string): number => {
    return state.filters.findIndex(f => f.label === filterLabel);
  };
 
  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger>
        <div className="flex items-center gap-1 h-7 p-2 rounded-3xl border bg-card px-2 text-body text-card-foreground shadow-sm hover:opacity-75">
          <span>{title}</span>|{" "}
          <span className="text-body text-orange-500">{state.is_select_all ? "All" : state.selected_count}</span>
        </div>
      </PopoverTrigger>
      <PopoverContent className="z-[200] w-[300px] max-h-[70vh] overflow-y-hidden">
        <span className="flex items-center">
          <Checkbox
            title="Select All"
            onClick={() => {
              if (state.is_select_all) Dispatch(unSelectAll());
              else Dispatch(selectAll());
            }}
            checked={state.is_select_all}
          />
          <p className="ml-2 font-thin text-body">{title}</p>
          <p className="ml-auto text-xs text-destructive text-small-font">{state.selected_count}</p>
        </span>
        
        {isSearchable && (
          <form className="flex mt-2" onSubmit={handleSearch}>
            <Input
              className="rounded-br-none rounded-tr-none text-small-font"
              type="text"
              name="search"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Button variant="default" size="icon-xs" className="w-10 h-10 rounded-bl-none rounded-tl-none" type="submit">
              <Search size={15} />
            </Button>
          </form>
        )}
        
        <hr className="my-2" />
        
        {!loading && (
          <div className="relative flex max-h-[200px]">
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
              onScroll={handleScroll}
            >
              {alphabet.map(letter => {
                // Calculate how many items to show for this letter from DISPLAY filters
                const letterItems = groupedFilters[letter] || [];
                const totalItemsBeforeThisLetter = alphabet
                  .slice(0, alphabet.indexOf(letter))
                  .reduce((sum, l) => sum + (groupedFilters[l]?.length || 0), 0);
                
                const itemsToShow = Math.max(
                  0,
                  Math.min(
                    letterItems.length,
                    visibleItems - totalItemsBeforeThisLetter
                  )
                );
                
                if (itemsToShow <= 0) return null;
                
                return (
                  <div key={letter} id={`letter-${letter}`}>
                    <div className="sticky top-0 bg-background py-1 font-semibold">
                      {letter}
                    </div>
                    {letterItems.slice(0, itemsToShow).map((filter, index) => (
                      <span key={`${letter}-${index}`} className="flex items-center py-1">
                        <Checkbox
                          id={filter.label + index}
                          checked={filter.checked}
                          onClick={() => {
                            // Find the index in the original state, not the displayed list
                            const filterIndex = findFilterIndex(filter.label);
                            if (filterIndex !== -1) {
                              Dispatch(toggle(filterIndex));
                            }
                          }}
                        />
                        <EllipsisTooltip content={filter.label} className="ml-2 text-small-font max-w-[180px]">
                          <Label htmlFor={filter.label + index} className="truncate block w-full">
                            {filter.label}
                          </Label>
                        </EllipsisTooltip>
                      </span>
                    ))}
                  </div>
                );
              })}
              
              {isLoadingMore && hasMoreItems && (
                <div className="flex justify-center py-4">
                  <MFSpinner />
                </div>
              )}
            </div>
            
            <div className="w-8 flex flex-col items-center py-2 border-l overflow-y-auto scrollbar">
              {alphabet.map(letter => (
                <button
                  key={letter}
                  className={`text-xs px-1 py-0.5 rounded ${
                    selectedLetter === letter ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                  onClick={() => handleLetterClick(letter)}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {loading && (
          <div className="grid h-32 place-items-center">
            <MFSpinner />
          </div>
        )}
        
        <hr className="my-2" />
        
        <div className="flex justify-between">
          <Button title="Clear" size="icon-xs" className="w-7 h-7" onClick={() => Dispatch(unSelectAll())}>
            <X size={18} />
          </Button>
          <PopoverClose>
            <Button className="w-7 h-7" size="icon-xs" title="Apply" onClick={() => handleSubmit()}>
              <Check size={18}/>
            </Button>
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}
 
 
