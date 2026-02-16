// import { apiCall, useAppMutation  } from "../../queries/useAppQuery";
// import Endpoint from "../../common/endpoint";


//  export type BasePayload = {
//     package_name?: string;
//     fromDate?: string;
//     toDate?: string;
//     [key: string]: any;

//   };
//  export type IncTrendResponse<T> = 
//   | { status: string; message: string; data: T[] }
//   | { status: string; message: string; url: string };

//   export type IncTrendPayload = {
//   package_name?: string;
//   fromDate?: string;
//   toDate?: string;
//   frequency?: string;
//   export_type?: string;
// };
//  type CountResponse = {
//   success?: string;
//   message?: string;
//   data?: Array<Record<string, number>>;
// };
// type topWebsite ={
//      success?: string;
//     message?: string;
//     data?: {
//       website?: string;
//       url?: string;
//       occurrence?: number;
//     }[];
// }

// type topupivpa= {
//     success?: string;
//     message?: string;
//     data?: {
//       "UPI/VPA/Bank A/c"?: string;
//       platform?: string;
//       count?: number;
//     }[];
// }

// type topPaymentGateway= {
//     success?: string;
//     message?: string;
//     data?: {
//       gateway: string;
//       url: string;
//       occurrence: number;
//     }[];
// }
//  type IndustryTrendResponse = {
//     success?: string;
//     message?: string;
//     data?: {
//       date: string;
//       industry: number;
//       client: number;
//     }[];
//   };

// //incident count
// export const useCountApiCall = () => {
//   return useAppMutation<CountResponse, Error, BasePayload>(
//     async (payload: BasePayload) =>
//       await apiCall({
//         url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_COUNT,
//         method: "POST",
//         data: payload,
//       }),
//     {
//       onSuccess: (data) => {
        
//       },
//       onError: (error) => {
//         console.error("Add user failed", error);
//       },
//     }
//   );
// };
// // Incident Trend
// export const useIncidentTrendApiCall = () => {
//   return useAppMutation<IncTrendResponse, Error, IncTrendPayload>(
//     async (payload: IncTrendPayload) =>
//       await apiCall({
//         url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_INCIDENT_TREND,
//         method: "POST",
//         data: payload,
//       }),
//     {
//       onSuccess: (data) => {
        
//       },
//       onError: (error) => {
//         console.error("Add user failed", error);
//       },
//     }
//   );
// };

// //industry trend
// export const useIndustryTrendApiCall = () => {
//     return useAppMutation<IncTrendResponse, Error, IncTrendPayload>(
//       async (payload: IncTrendPayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_INDUSTRY_TREND,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };

//   export const useBankIdentifiedApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_BANK_IDENTIFIED,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };
//   export const usePlatformWiseIncidentsApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_PLATFORM_WISE_INCIDENTS,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };
//   export const useTop10ContactNoApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_TOP_10_CONTACT_NO_DETAILS_NEW,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };

//   export const useTop10ContactNoDetailsApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_TOP_10_CONTACT_NO_DETAILS,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };
// export  const useContactTrendApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_CONTACT_NO_TREND,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };
//   export const useUpiVpaTrendApiCall = () => {
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_UPI_VPA_TREND,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };

//   export const useTopupivpaApiCall = () => {
//     return useAppMutation<topupivpa, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_UPI_VPA,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };

//   export const useBankaccountTrendApiCall = () => { 
//     return useAppMutation<IndustryTrendResponse, Error, BasePayload>(
//       async (payload: BasePayload) =>
//         await apiCall({
//           url: process.env.NEXT_PUBLIC_TL_BASEURL + Endpoint.SUMMARY_IS_BANK_ACCOUNT_TREND,
//           method: "POST",
//           data: payload,
//         }),
//       {
//         onSuccess: (data) => {
          
//         },
//         onError: (error) => {
//           console.error("Add user failed", error);
//         },
//       }
//     );
//   };
 

  
