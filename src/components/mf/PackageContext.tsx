'use client'
 
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
 
interface PackageType {
  PackageName: string;
  PackageTitle: string;
}
 
interface PackageContextType {
  selectedPackage: string;
  setSelectedPackage: (pkg: string) => void;
  loading: boolean;
  packages: PackageType[];
}
 
const PackageContext = createContext<PackageContextType | undefined>(undefined);
 
export function PackageProvider({ children }: { children: React.ReactNode }) {
  const [selectedPackage, setSelectedPackage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [packages, setPackages] = useState<PackageType[]>([]);
  const pathname = usePathname();
 
  // Fetch packages and set default
  useEffect(() => {
    const fetchPackages = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("IDToken");
        
        // Get product name from pathname
        let productName = "Tickr"; // fallback
       if (pathname.startsWith("/tickr") || pathname.startsWith("/")) {
          productName = "Tickr";
        }
        
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_USER_MANAGEMENT}access_control/user_packages?product_name=${encodeURIComponent(productName)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: token || "",
            },
            body: JSON.stringify({
              "product_name": productName
            }),
          }
        );
        
        const data = await response.json();
        if (Array.isArray(data)) {
          // Filter out packages with empty PackageName values
          const validPackages = data.filter((pkg: PackageType) => pkg.PackageName && pkg.PackageName.trim() !== "");
          setPackages(validPackages);
 
          // Determine which package to select
          const savedPackage = localStorage.getItem("selectedPackage");
          
          // Validate saved package exists in current product's packages
          const isValidSavedPackage = savedPackage && validPackages.some(pkg => pkg.PackageName === savedPackage);
          
          // Select package: saved (if valid) > first available > empty
          const packageToSelect = isValidSavedPackage 
            ? savedPackage 
            : validPackages[0]?.PackageName || "";
          
          if (packageToSelect) {
            setSelectedPackage(packageToSelect);
            // Update localStorage to ensure consistency
            localStorage.setItem('selectedPackage', packageToSelect);
          } else if (savedPackage && !isValidSavedPackage) {
            // Clear invalid saved package (from different project)
            localStorage.removeItem('selectedPackage');
          }
        }
      } catch (error) {
        console.error("Error fetching packages:", error);
        // On error, try to use saved package if available
        const savedPackage = localStorage.getItem('selectedPackage');
        if (savedPackage) {
          setSelectedPackage(savedPackage);
        }
      } finally {
        setLoading(false);
      }
    };
 
    fetchPackages();
  }, [pathname]);
 
  const updateSelectedPackage = useCallback((pkg: string) => {
    setSelectedPackage(pkg);
    localStorage.setItem('selectedPackage', pkg);
  }, []);
 
  return (
    <PackageContext.Provider value={{ selectedPackage, setSelectedPackage: updateSelectedPackage, loading, packages }}>
      {children}
    </PackageContext.Provider>
  );
}
 
export function usePackage() {
  const context = useContext(PackageContext);
  if (context === undefined) {
    throw new Error('usePackage must be used within a PackageProvider');
  }
  return context;
}