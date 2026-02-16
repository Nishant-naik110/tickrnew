import Endpoint from "../common/endpoint";
import { useApi } from "../../api-base";


const API_BASE_URL = process.env.NEXT_PUBLIC_TICKR;

//file type api
export const useFileTypeApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/file_type`,
      "POST",
      payload,
      {
        queryKey: [
          "fileApi",
          payload.package_name,
        ],
        enabled,
      }
    );
  };


  // placements (scan type)
  export const useTabNamesApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/tab_names`,
      "POST",
      payload,
      {
        queryKey: [
          "tabnamesApi",
          payload.package_name,
          payload.file_type, 
        ],
        enabled,
      }
    );
  };


  //brands filter 
    export const useBrandsApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/brands`,
      "POST",
      payload,
      {
        queryKey: [
          "brandsApi",
          payload.package_name,
        ],
        enabled,
      }
    );
  };


  //analysis filter
      export const useAnalysissApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/analysis`,
      "POST",
      payload,
      {
        queryKey: [
          "analysisApi",
          payload.package_name,
          payload.brand,
        ],
        enabled,
      }
    );
  };


  //platforms
      export const usePlatformsApi = (payload: any, enabled: boolean ) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/platforms`,
      "POST",
      payload,
      {
        queryKey: [
          "platformsApi",
          payload.file_type,
        ],
        enabled,
      }
    );
  };



  //placements
        export const usePlacementApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/dropdown/placements`,
      "POST",
      payload,
      {
        queryKey: [
          "placementApi",
          payload.platform,
        ],
        enabled,
      }
    );
  };


  //file upload 

        export const useFileUploadApi = (payload: any, enabled: boolean = true) => {
    const cleanPayload = payload ? {
      package_name: payload.package_name,
      file_data: payload.file_data?.map((item: any) => {
        const { _uploadId, ...cleanItem } = item;
        return cleanItem;
      }),
    } : payload;
    
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/get_s3_url`,
      "POST",
      cleanPayload,
      {
        queryKey: [
          "fileApi",
           payload?.package_name,
           payload?.file_data,
           payload?._uploadId, 
        ],
        enabled,
        headers: {
          "Accept": "application/json, text/plain, */*",
        },
      }
    );
  };


  //for submit
          export const useSubmitApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/validate_creative`,
      "POST",
      payload,
      {
        queryKey: [
          "submitApi",
           payload?.package_name,
           payload?.batch_id,
        ],
        enabled,
      }
    );
  };


  //recent creatives
            export const useRecentCreativesApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/validate_creative/recent_creatives`,
      "POST",
      payload,
      {
        queryKey: [
          "recentcreativesApi",
           payload?.package_name,
           //payload?.start_date,
           //payload.end_date,
           //payload.kwargs,
        ],
        enabled,
      }
    );
  };

//2nd page
  //creatives list table

              export const useCreativeListTableApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/summary/list`,
      "POST",
      payload,
      {
        queryKey: [
          "creativeListTableApi",
        payload.package_name,
        payload.start_date,
        payload.end_date,
        payload.record_limit,
        payload.page_number,
        payload.brand,
        payload.platform,
        payload.placement,
        payload.status,
        payload.file_type,
        payload.analysis,
        payload.search_term,
        ],
        enabled,
      }
    );
  };

  //case details
                export const useCaseDetailsApi = (payload: any, enabled: boolean = true) => {

    return useApi<any>(
      `${API_BASE_URL}/summary/detail`,
      "POST",
      payload,
      {
        queryKey: [
          "casedetailsApi",
          payload?.job_id
        ],
        enabled,
        staleTime: 0, 
        cacheTime: 0,
      }
    );
  };

//feedback 
      export const useFeedbackApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
          `${API_BASE_URL}/summary/feedback_history`,
      "POST",
      payload,
      {
        queryKey: [
          "feedbackApi",
          payload.creative_id,
        ],
        enabled,
      }
    );
  };


  //edit(pencil)
        export const useEditApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/summary/user_assigned_actions`,
      "POST",
      payload,
      {
        queryKey: [
          "editApi",
          payload.current_status,
        ],
        enabled,
      }
    );
  };


  //reviewers name
          export const useReviewersApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/summary/reviewers`,
      "POST",
      payload,
      {
        queryKey: [
          "reviewersApi",
          payload.package_name,
        ],
        enabled,
      }
    );
  };

  //approvers
            export const useApproversApi = (payload: any, enabled: boolean = true) => {
    return useApi<any>(
      `${API_BASE_URL}/summary/approvers`,
      "POST",
      payload,
      {
        queryKey: [
          "approversApi",
          payload.package_name,
        ],
        enabled,
      }
    );
  };


  //submit api
  export const useTakeActionApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/update_status`,
    "POST",
    payload,
    {
      queryKey: [
        "takeActionApi",
        payload?.creative_id,
        payload?.action,
        payload?.package_name,
      ],
      enabled,
    }
  );
};


  // re-validate (job details for validate-creative prefill)
export const useReValidateApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/job_details`,
    "POST",
    payload,
    {
      queryKey: [
        "revalidateApi",
        payload?.job_id,
        payload?.package_name,
      ],
      enabled,
      staleTime: 0,
      cacheTime: 0,
      refetchOnMount: "always",
    }
  );
};

//dashboard page stacked bar with line
  export const useStackedBarApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/status_graph_list`, 
    "POST",
    payload,
    {
      queryKey: [
        "stackedBarApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.graph_type,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//donut chart file types
  export const useDonutApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/file_types_graph_list`, 
    "POST",
    payload,
    {
      queryKey: [
        "donutApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//progress bar 
  export const useProgressApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/platform_graph`, 
    "POST",
    payload,
    {
      queryKey: [
        "progressApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

// count cards
  export const useCountApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/count`, 
    "POST",
    payload,
    {
      queryKey: [
        "countApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.analysis,
        payload?.brand,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//placement dynamic bar
  export const useHVbarApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/placement_graph`, 
    "POST",
    payload,
    {
      queryKey: [
        "hvbarApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.platform,
        payload?.brand,
        payload?.analysis,
      ],
      enabled,
    }
  );
};


//area chart analysis graph
  export const usePPSgraphApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/analysis_graph_list`, 
    "POST",
    payload,
    {
      queryKey: [
        "PPSgraphApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};


//creative scorecard bar graph
  export const useCreativeBarApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
        `${API_BASE_URL}/dashboard/brand_wise_score_graph_monthly`, 
    "POST",
    payload,
    {
      queryKey: [
        "creativeBarApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//brand wise score
  export const useBrandWiseApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/brand_wise_score_graph_list`, 
    "POST",
    payload,
    {
      queryKey: [
        "brandwiseApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//quality score 
  export const useQualityApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/quality_score_graph`, 
    "POST",
    payload,
    {
      queryKey: [
        "qualityApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.file_type,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};

//month wise trend
  export const useMonthWiseApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/dashboard/total_creatives_validated_monthly`, 
    "POST",
    payload,
    {
      queryKey: [
        "monthwiseApi",
        payload?.package_name,
        payload?.start_date,
        payload?.end_date,
        payload?.brand,
        payload?.analysis,
        payload?.platform,
      ],
      enabled,
    }
  );
};


//save changes ticks
export const useSaveChangesApi = (payload: any, enabled: boolean) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/update_checks`,
    "POST",
    payload,
    {
      queryKey: [
        "saveChecksApi",
        payload?.job_id,
        JSON.stringify(payload?.update_data), // 🔴 KEY FIX
      ],
      enabled,
      staleTime: 0,
      cacheTime: 0,
    }
  );
};

//filters for summary page
export const useSPfiltersApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/distinct_columns`, 
    "POST",
    payload,
    {
      queryKey: [
        "summaryApi",
        payload?.package_name,
        payload?.column_name,
        payload?.start_date,
        payload?.end_date,

      ],
      enabled,
    }
  );
};


//analysis dropdown
export const useAnalysisApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/validate_creative/dropdown/analysis`, 
    "POST",
    payload,
    {
      queryKey: [
        "analysisApi",
        payload?.package_name,
        payload?.brand,


      ],
      enabled,
    }
  );
};

//creative type
export const useCreativeTypeApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/validate_creative/dropdown/creative_types`, 
    "POST",
    payload,
    {
      queryKey: [
        "creativeApi",
        payload?.package_name,
        payload?.file_type,


      ],
      enabled,
    }
  );
};

//for disablind dropdowns
export const usePermissionApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/validate_creative/file_type_permission`, 
    "POST",
    payload,
    {
      queryKey: [
        "permissionApi",
        payload?.package_name,
        payload?.file_type,
      ],
      enabled,
    }
  );
};


// Version API for case details page - fetches creative versions
export const useVersionApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/creative_versions_meta`, 
    "POST",
    payload,
    {
      queryKey: [
        "versionApi",
        payload?.package_name,
        payload?.parent_job_id,
      ],
      enabled,
    }
  );
};

//delete api summary
export const useDeleteApi = (payload: any, enabled: boolean = true) => {
  return useApi<any>(
    `${API_BASE_URL}/summary/delete_creatives`, 
    "POST",
    payload,
    {
      queryKey: [
        "deleteApi",
        payload?.package_name,
        payload?.job_id,
      ],
      enabled,
    }
  );
};



